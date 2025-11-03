import { TrafficData } from '../../../shared/interfaces/TrafficData';
import { WeatherData } from '../../../shared/interfaces/WeatherData';
import { Matrix } from 'ml-matrix';
import logger from '../../../backend/src/utils/logger';

export interface PreprocessingConfig {
  normalize: boolean;
  standardize: boolean;
  handleOutliers: boolean;
  fillMissing: boolean;
  encodeCategorical: boolean;
  featureSelection: boolean;
  removeCorrelations: boolean;
}

export interface ProcessedData {
  original: TrafficData[];
  processed: Matrix;
  featureNames: string[];
  statistics: {
    means: number[];
    stds: number[];
    mins: number[];
    maxs: number[];
    correlations: Matrix;
  };
  outliers: number[];
  missingValues: Record<string, number>;
}

export class DataPreprocessor {
  private config: PreprocessingConfig;

  constructor(config: Partial<PreprocessingConfig> = {}) {
    this.config = {
      normalize: true,
      standardize: false,
      handleOutliers: true,
      fillMissing: true,
      encodeCategorical: true,
      featureSelection: true,
      removeCorrelations: false,
      ...config
    };
  }

  /**
   * Main preprocessing pipeline
   */
  async process(data: TrafficData[], weatherData?: WeatherData[]): Promise<ProcessedData> {
    try {
      logger.info('Starting data preprocessing...');

      let processedData = [...data];

      // Handle missing values
      if (this.config.fillMissing) {
        processedData = this.fillMissingValues(processedData);
      }

      // Handle outliers
      if (this.config.handleOutliers) {
        processedData = this.handleOutliers(processedData);
      }

      // Convert to feature matrix
      const { features, featureNames } = this.extractFeatures(processedData, weatherData);

      // Encode categorical variables
      let processedFeatures = features;
      if (this.config.encodeCategorical) {
        processedFeatures = this.encodeCategoricalFeatures(processedFeatures, processedData);
      }

      // Feature selection
      if (this.config.featureSelection) {
        processedFeatures = this.selectFeatures(processedFeatures, featureNames);
      }

      // Normalization/Standardization
      let finalFeatures = processedFeatures;
      let means: number[] = [];
      let stds: number[] = [];
      let mins: number[] = [];
      let maxs: number[] = [];

      if (this.config.normalize) {
        const normalized = this.normalizeFeatures(processedFeatures);
        finalFeatures = normalized.features;
        mins = normalized.mins;
        maxs = normalized.maxs;
      } else if (this.config.standardize) {
        const standardized = this.standardizeFeatures(processedFeatures);
        finalFeatures = standardized.features;
        means = standardized.means;
        stds = standardized.stds;
      }

      // Calculate correlations
      const correlations = this.calculateCorrelations(finalFeatures);

      // Remove highly correlated features if configured
      if (this.config.removeCorrelations) {
        finalFeatures = this.removeCorrelatedFeatures(finalFeatures, correlations, 0.95);
      }

      const result: ProcessedData = {
        original: processedData,
        processed: finalFeatures,
        featureNames,
        statistics: {
          means,
          stds,
          mins,
          maxs,
          correlations
        },
        outliers: this.detectOutliers(processedData),
        missingValues: this.countMissingValues(data)
      };

      logger.info(`Data preprocessing completed. Processed ${processedData.length} samples with ${finalFeatures.columns} features.`);

      return result;
    } catch (error) {
      logger.error('Error in data preprocessing:', error);
      throw error;
    }
  }

  /**
   * Extract features from traffic data
   */
  private extractFeatures(data: TrafficData[], weatherData?: WeatherData[]): { features: Matrix, featureNames: string[] } {
    const featureNames = [
      'vehicle_count',
      'average_speed',
      'congestion_level',
      'queue_length',
      'occupancy',
      'density',
      'flow',
      'weather_impact',
      'event_impact',
      'day_of_week',
      'hour_of_day',
      'is_weekend',
      'is_peak_hour',
      'speed_deviation',
      'flow_efficiency',
      'temporal_trend'
    ];

    // Add weather features if available
    if (weatherData && weatherData.length > 0) {
      featureNames.push(
        'temperature',
        'humidity',
        'precipitation',
        'wind_speed',
        'visibility',
        'air_quality'
      );
    }

    const features: number[][] = [];

    data.forEach((trafficItem, index) => {
      const baseFeatures = [
        trafficItem.vehicleCount,
        trafficItem.averageSpeed,
        this.encodeCongestionLevel(trafficItem.congestionLevel),
        trafficItem.queueLength,
        trafficItem.occupancy,
        trafficItem.density,
        trafficItem.flow,
        trafficItem.weatherImpact,
        trafficItem.eventImpact,
        trafficItem.dayOfWeek,
        trafficItem.hourOfDay,
        trafficItem.dayOfWeek >= 5 ? 1 : 0, // is_weekend
        this.isPeakHour(trafficItem.hourOfDay) ? 1 : 0, // is_peak_hour
        this.calculateSpeedDeviation(trafficItem),
        this.calculateFlowEfficiency(trafficItem),
        this.calculateTemporalTrend(data, index)
      ];

      // Add weather features
      if (weatherData && weatherData[index]) {
        const weather = weatherData[index];
        baseFeatures.push(
          weather.temperature?.current || 20,
          weather.humidity?.current || 50,
          weather.precipitation?.amount || 0,
          weather.wind?.speed || 0,
          weather.visibility?.distance || 10000,
          weather.airQuality?.aqi || 50
        );
      }

      features.push(baseFeatures);
    });

    return {
      features: new Matrix(features),
      featureNames
    };
  }

  /**
   * Encode congestion level to numeric value
   */
  private encodeCongestionLevel(level: string): number {
    const levels = { none: 0, low: 1, medium: 2, high: 3, severe: 4, critical: 5 };
    return levels[level as keyof typeof levels] || 0;
  }

  /**
   * Check if hour is peak hour
   */
  private isPeakHour(hour: number): boolean {
    return (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19);
  }

  /**
   * Calculate speed deviation from typical values
   */
  private calculateSpeedDeviation(data: TrafficData): number {
    const typicalSpeeds = { low: 30, medium: 20, high: 10, severe: 5, critical: 2 };
    const typical = typicalSpeeds[data.congestionLevel as keyof typeof typicalSpeeds] || 25;
    return Math.abs(data.averageSpeed - typical) / typical;
  }

  /**
   * Calculate flow efficiency
   */
  private calculateFlowEfficiency(data: TrafficData): number {
    if (data.averageSpeed === 0) return 0;
    const maxFlow = data.density * data.averageSpeed;
    return data.flow / maxFlow;
  }

  /**
   * Calculate temporal trend
   */
  private calculateTemporalTrend(data: TrafficData[], index: number): number {
    if (index < 5) return 0;

    const recent = data.slice(index - 5, index);
    const trend = recent.reduce((sum, item, i) => {
      return sum + (item.vehicleCount - recent[0].vehicleCount) / (i + 1);
    }, 0) / recent.length;

    return trend;
  }

  /**
   * Fill missing values
   */
  private fillMissingValues(data: TrafficData[]): TrafficData[] {
    const filled = data.map(item => ({ ...item }));

    // Fill numeric fields with median
    const numericFields = [
      'vehicleCount', 'averageSpeed', 'queueLength',
      'occupancy', 'density', 'flow'
    ];

    numericFields.forEach(field => {
      const values = filled
        .map(item => (item as any)[field])
        .filter(val => val !== null && val !== undefined && !isNaN(val));

      if (values.length > 0) {
        const median = this.calculateMedian(values);
        filled.forEach(item => {
          if ((item as any)[field] === null || (item as any)[field] === undefined || isNaN((item as any)[field])) {
            (item as any)[field] = median;
          }
        });
      }
    });

    return filled;
  }

  /**
   * Handle outliers using IQR method
   */
  private handleOutliers(data: TrafficData[]): TrafficData[] {
    const processed = data.map(item => ({ ...item }));

    const numericFields = ['vehicleCount', 'averageSpeed', 'queueLength'];

    numericFields.forEach(field => {
      const values = processed.map(item => (item as any)[field]).filter(val => !isNaN(val));
      const q1 = this.calculatePercentile(values, 25);
      const q3 = this.calculatePercentile(values, 75);
      const iqr = q3 - q1;
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;

      processed.forEach(item => {
        const value = (item as any)[field];
        if (value < lowerBound) (item as any)[field] = lowerBound;
        if (value > upperBound) (item as any)[field] = upperBound;
      });
    });

    return processed;
  }

  /**
   * Encode categorical features
   */
  private encodeCategoricalFeatures(features: Matrix, data: TrafficData[]): Matrix {
    // For now, categorical features are already encoded
    // This could be extended for more complex encoding
    return features;
  }

  /**
   * Select important features
   */
  private selectFeatures(features: Matrix, featureNames: string[]): Matrix {
    // Simple feature selection based on variance
    const variances = this.calculateVariances(features);
    const threshold = this.calculateMedian(variances) * 0.1;

    const selectedIndices: number[] = [];
    variances.forEach((variance, index) => {
      if (variance > threshold) {
        selectedIndices.push(index);
      }
    });

    if (selectedIndices.length === 0) {
      selectedIndices.push(0); // Keep at least one feature
    }

    const selectedFeatures = new Matrix(features.rows, selectedIndices.length);
    selectedIndices.forEach((colIndex, newIndex) => {
      for (let row = 0; row < features.rows; row++) {
        selectedFeatures.set(row, newIndex, features.get(row, colIndex));
      }
    });

    return selectedFeatures;
  }

  /**
   * Normalize features to [0, 1] range
   */
  private normalizeFeatures(features: Matrix): { features: Matrix, mins: number[], maxs: number[] } {
    const mins: number[] = [];
    const maxs: number[] = [];
    const normalized = new Matrix(features.rows, features.columns);

    for (let col = 0; col < features.columns; col++) {
      let min = Infinity;
      let max = -Infinity;

      for (let row = 0; row < features.rows; row++) {
        const value = features.get(row, col);
        min = Math.min(min, value);
        max = Math.max(max, value);
      }

      mins.push(min);
      maxs.push(max);

      const range = max - min;
      for (let row = 0; row < features.rows; row++) {
        const value = features.get(row, col);
        const normalizedValue = range === 0 ? 0 : (value - min) / range;
        normalized.set(row, col, normalizedValue);
      }
    }

    return { features: normalized, mins, maxs };
  }

  /**
   * Standardize features (z-score normalization)
   */
  private standardizeFeatures(features: Matrix): { features: Matrix, means: number[], stds: number[] } {
    const means: number[] = [];
    const stds: number[] = [];
    const standardized = new Matrix(features.rows, features.columns);

    for (let col = 0; col < features.columns; col++) {
      let sum = 0;
      for (let row = 0; row < features.rows; row++) {
        sum += features.get(row, col);
      }
      const mean = sum / features.rows;
      means.push(mean);

      let sumSquaredDiffs = 0;
      for (let row = 0; row < features.rows; row++) {
        const diff = features.get(row, col) - mean;
        sumSquaredDiffs += diff * diff;
      }
      const std = Math.sqrt(sumSquaredDiffs / (features.rows - 1));
      stds.push(std);

      for (let row = 0; row < features.rows; row++) {
        const value = features.get(row, col);
        const standardizedValue = std === 0 ? 0 : (value - mean) / std;
        standardized.set(row, col, standardizedValue);
      }
    }

    return { features: standardized, means, stds };
  }

  /**
   * Calculate correlation matrix
   */
  private calculateCorrelations(features: Matrix): Matrix {
    const correlations = new Matrix(features.columns, features.columns);

    for (let i = 0; i < features.columns; i++) {
      for (let j = 0; j < features.columns; j++) {
        if (i === j) {
          correlations.set(i, j, 1);
        } else {
          const correlation = this.calculateCorrelation(
            features.getColumn(i),
            features.getColumn(j)
          );
          correlations.set(i, j, correlation);
          correlations.set(j, i, correlation);
        }
      }
    }

    return correlations;
  }

  /**
   * Calculate correlation between two arrays
   */
  private calculateCorrelation(arr1: number[], arr2: number[]): number {
    const n = arr1.length;
    let sum1 = 0, sum2 = 0, sum1Sq = 0, sum2Sq = 0, sum12 = 0;

    for (let i = 0; i < n; i++) {
      sum1 += arr1[i];
      sum2 += arr2[i];
      sum1Sq += arr1[i] * arr1[i];
      sum2Sq += arr2[i] * arr2[i];
      sum12 += arr1[i] * arr2[i];
    }

    const numerator = n * sum12 - sum1 * sum2;
    const denominator = Math.sqrt((n * sum1Sq - sum1 * sum1) * (n * sum2Sq - sum2 * sum2));

    return denominator === 0 ? 0 : numerator / denominator;
  }

  /**
   * Remove highly correlated features
   */
  private removeCorrelatedFeatures(features: Matrix, correlations: Matrix, threshold: number): Matrix {
    const toRemove = new Set<number>();

    for (let i = 0; i < correlations.rows; i++) {
      if (toRemove.has(i)) continue;

      for (let j = i + 1; j < correlations.columns; j++) {
        if (Math.abs(correlations.get(i, j)) > threshold) {
          toRemove.add(j); // Remove the second correlated feature
        }
      }
    }

    const keepIndices = Array.from({ length: features.columns }, (_, i) => i)
      .filter(i => !toRemove.has(i));

    if (keepIndices.length === 0) {
      keepIndices.push(0); // Keep at least one feature
    }

    const filtered = new Matrix(features.rows, keepIndices.length);
    keepIndices.forEach((colIndex, newIndex) => {
      for (let row = 0; row < features.rows; row++) {
        filtered.set(row, newIndex, features.get(row, colIndex));
      }
    });

    return filtered;
  }

  /**
   * Detect outliers
   */
  private detectOutliers(data: TrafficData[]): number[] {
    const outlierIndices: number[] = [];

    data.forEach((item, index) => {
      // Simple outlier detection based on extreme values
      if (item.vehicleCount > 1000 || item.averageSpeed < 1 || item.queueLength > 1000) {
        outlierIndices.push(index);
      }
    });

    return outlierIndices;
  }

  /**
   * Count missing values
   */
  private countMissingValues(data: TrafficData[]): Record<string, number> {
    const missing: Record<string, number> = {};

    const fields = [
      'vehicleCount', 'averageSpeed', 'queueLength',
      'occupancy', 'density', 'flow'
    ];

    fields.forEach(field => {
      missing[field] = data.filter(item =>
        (item as any)[field] === null ||
        (item as any)[field] === undefined ||
        isNaN((item as any)[field])
      ).length;
    });

    return missing;
  }

  /**
   * Calculate median
   */
  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  /**
   * Calculate percentile
   */
  private calculatePercentile(values: number[], percentile: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const index = (percentile / 100) * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) {
      return sorted[lower];
    }

    return sorted[lower] + (index - lower) * (sorted[upper] - sorted[lower]);
  }

  /**
   * Calculate variances for feature selection
   */
  private calculateVariances(features: Matrix): number[] {
    const variances: number[] = [];

    for (let col = 0; col < features.columns; col++) {
      const column = features.getColumn(col);
      const mean = column.reduce((sum, val) => sum + val, 0) / column.length;
      const variance = column.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / column.length;
      variances.push(variance);
    }

    return variances;
  }

  /**
   * Get preprocessing statistics
   */
  getStatistics(): any {
    return {
      config: this.config,
      // Additional statistics could be tracked here
    };
  }
}
