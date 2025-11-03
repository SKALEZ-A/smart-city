import { TrafficData } from '../../../shared/interfaces/TrafficData';
import { WeatherData } from '../../../shared/interfaces/WeatherData';
import { Matrix } from 'ml-matrix';
import logger from '../../../backend/src/utils/logger';

export interface FeatureEngineeringConfig {
  temporalFeatures: boolean;
  spatialFeatures: boolean;
  interactionFeatures: boolean;
  statisticalFeatures: boolean;
  weatherFeatures: boolean;
  lagFeatures: boolean;
  rollingFeatures: boolean;
  polynomialFeatures: boolean;
}

export interface EngineeredFeatures {
  features: Matrix;
  featureNames: string[];
  importance: Record<string, number>;
  transformations: FeatureTransformation[];
}

export interface FeatureTransformation {
  type: string;
  inputFeatures: string[];
  outputFeatures: string[];
  parameters: Record<string, any>;
}

export class FeatureEngineer {
  private config: FeatureEngineeringConfig;

  constructor(config: Partial<FeatureEngineeringConfig> = {}) {
    this.config = {
      temporalFeatures: true,
      spatialFeatures: true,
      interactionFeatures: true,
      statisticalFeatures: true,
      weatherFeatures: true,
      lagFeatures: true,
      rollingFeatures: true,
      polynomialFeatures: false,
      ...config
    };
  }

  /**
   * Main feature engineering pipeline
   */
  async engineer(data: TrafficData[], weatherData?: WeatherData[]): Promise<EngineeredFeatures> {
    try {
      logger.info('Starting feature engineering...');

      let features: number[][] = [];
      let featureNames: string[] = [];
      const transformations: FeatureTransformation[] = [];

      // Basic features
      const { basicFeatures, basicNames } = this.createBasicFeatures(data);
      features = basicFeatures;
      featureNames = basicNames;

      // Temporal features
      if (this.config.temporalFeatures) {
        const temporal = this.createTemporalFeatures(data);
        features = this.concatenateFeatures(features, temporal.features);
        featureNames = featureNames.concat(temporal.names);
        transformations.push(...temporal.transformations);
      }

      // Lag features
      if (this.config.lagFeatures) {
        const lag = this.createLagFeatures(data);
        features = this.concatenateFeatures(features, lag.features);
        featureNames = featureNames.concat(lag.names);
        transformations.push(...lag.transformations);
      }

      // Rolling statistics
      if (this.config.rollingFeatures) {
        const rolling = this.createRollingFeatures(data);
        features = this.concatenateFeatures(features, rolling.features);
        featureNames = featureNames.concat(rolling.names);
        transformations.push(...rolling.transformations);
      }

      // Weather features
      if (this.config.weatherFeatures && weatherData) {
        const weather = this.createWeatherFeatures(weatherData);
        features = this.concatenateFeatures(features, weather.features);
        featureNames = featureNames.concat(weather.names);
        transformations.push(...weather.transformations);
      }

      // Interaction features
      if (this.config.interactionFeatures) {
        const interactions = this.createInteractionFeatures(features, featureNames.slice(0, 10)); // Use first 10 features
        features = this.concatenateFeatures(features, interactions.features);
        featureNames = featureNames.concat(interactions.names);
        transformations.push(interactions.transformation);
      }

      // Statistical features
      if (this.config.statisticalFeatures) {
        const stats = this.createStatisticalFeatures(data);
        features = this.concatenateFeatures(features, stats.features);
        featureNames = featureNames.concat(stats.names);
        transformations.push(...stats.transformations);
      }

      // Polynomial features
      if (this.config.polynomialFeatures) {
        const polynomial = this.createPolynomialFeatures(features.slice(0, 5), featureNames.slice(0, 5));
        features = this.concatenateFeatures(features, polynomial.features);
        featureNames = featureNames.concat(polynomial.names);
        transformations.push(polynomial.transformation);
      }

      // Calculate feature importance (simplified)
      const importance = this.calculateFeatureImportance(features, data);

      const result: EngineeredFeatures = {
        features: new Matrix(features),
        featureNames,
        importance,
        transformations
      };

      logger.info(`Feature engineering completed. Created ${featureNames.length} features from ${data.length} samples.`);

      return result;
    } catch (error) {
      logger.error('Error in feature engineering:', error);
      throw error;
    }
  }

  /**
   * Create basic features from traffic data
   */
  private createBasicFeatures(data: TrafficData[]): { basicFeatures: number[][], basicNames: string[] } {
    const features: number[][] = [];
    const names = [
      'vehicle_count',
      'average_speed',
      'congestion_level',
      'queue_length',
      'occupancy',
      'density',
      'flow',
      'weather_impact',
      'event_impact'
    ];

    data.forEach(item => {
      features.push([
        item.vehicleCount,
        item.averageSpeed,
        this.encodeCongestionLevel(item.congestionLevel),
        item.queueLength,
        item.occupancy,
        item.density,
        item.flow,
        item.weatherImpact,
        item.eventImpact
      ]);
    });

    return { basicFeatures: features, basicNames: names };
  }

  /**
   * Create temporal features
   */
  private createTemporalFeatures(data: TrafficData[]): {
    features: number[][],
    names: string[],
    transformations: FeatureTransformation[]
  } {
    const features: number[][] = [];
    const names = [
      'hour_sin', 'hour_cos',
      'day_sin', 'day_cos',
      'month_sin', 'month_cos',
      'is_weekend', 'is_peak_hour',
      'time_of_day', 'day_of_month'
    ];

    data.forEach(item => {
      const hour = item.hourOfDay;
      const day = item.dayOfWeek;
      const date = new Date(item.timestamp);
      const month = date.getMonth();

      features.push([
        Math.sin(2 * Math.PI * hour / 24),  // hour_sin
        Math.cos(2 * Math.PI * hour / 24),  // hour_cos
        Math.sin(2 * Math.PI * day / 7),    // day_sin
        Math.cos(2 * Math.PI * day / 7),    // day_cos
        Math.sin(2 * Math.PI * month / 12), // month_sin
        Math.cos(2 * Math.PI * month / 12), // month_cos
        day >= 5 ? 1 : 0,                   // is_weekend
        this.isPeakHour(hour) ? 1 : 0,      // is_peak_hour
        hour / 24,                          // time_of_day (normalized)
        date.getDate() / 31                 // day_of_month (normalized)
      ]);
    });

    const transformation: FeatureTransformation = {
      type: 'temporal_encoding',
      inputFeatures: ['hourOfDay', 'dayOfWeek', 'timestamp'],
      outputFeatures: names,
      parameters: { method: 'cyclical_encoding' }
    };

    return { features, names, transformations: [transformation] };
  }

  /**
   * Create lag features
   */
  private createLagFeatures(data: TrafficData[]): {
    features: number[][],
    names: string[],
    transformations: FeatureTransformation[]
  } {
    const features: number[][] = [];
    const names: string[] = [];
    const transformations: FeatureTransformation[] = [];

    const lagPeriods = [1, 2, 3, 6, 12, 24]; // hours
    const lagFeatures = ['vehicleCount', 'averageSpeed', 'congestionLevel'];

    lagPeriods.forEach(lag => {
      lagFeatures.forEach(feature => {
        names.push(`${feature}_lag_${lag}h`);
      });
    });

    data.forEach((item, index) => {
      const row: number[] = [];

      lagPeriods.forEach(lag => {
        lagFeatures.forEach(feature => {
          if (index >= lag) {
            const lagValue = data[index - lag];
            if (feature === 'congestionLevel') {
              row.push(this.encodeCongestionLevel(lagValue.congestionLevel));
            } else {
              row.push((lagValue as any)[feature]);
            }
          } else {
            row.push(0); // Padding for early data points
          }
        });
      });

      features.push(row);
    });

    transformations.push({
      type: 'lag_features',
      inputFeatures: lagFeatures,
      outputFeatures: names,
      parameters: { lag_periods: lagPeriods }
    });

    return { features, names, transformations };
  }

  /**
   * Create rolling statistical features
   */
  private createRollingFeatures(data: TrafficData[]): {
    features: number[][],
    names: string[],
    transformations: FeatureTransformation[]
  } {
    const features: number[][] = [];
    const names: string[] = [];
    const transformations: FeatureTransformation[] = [];

    const windows = [3, 6, 12, 24]; // hours
    const stats = ['mean', 'std', 'min', 'max', 'trend'];
    const targetFeatures = ['vehicleCount', 'averageSpeed'];

    windows.forEach(window => {
      stats.forEach(stat => {
        targetFeatures.forEach(feature => {
          names.push(`${feature}_${window}h_${stat}`);
        });
      });
    });

    data.forEach((item, index) => {
      const row: number[] = [];

      windows.forEach(window => {
        targetFeatures.forEach(feature => {
          const windowData = data.slice(Math.max(0, index - window + 1), index + 1)
            .map(d => (d as any)[feature]);

          if (windowData.length > 0) {
            const mean = windowData.reduce((a, b) => a + b, 0) / windowData.length;
            const std = Math.sqrt(windowData.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / windowData.length);
            const min = Math.min(...windowData);
            const max = Math.max(...windowData);
            const trend = windowData.length > 1 ?
              (windowData[windowData.length - 1] - windowData[0]) / windowData.length : 0;

            row.push(mean, std, min, max, trend);
          } else {
            row.push(0, 0, 0, 0, 0);
          }
        });
      });

      features.push(row);
    });

    transformations.push({
      type: 'rolling_statistics',
      inputFeatures: targetFeatures,
      outputFeatures: names,
      parameters: { windows, statistics: stats }
    });

    return { features, names, transformations };
  }

  /**
   * Create weather-related features
   */
  private createWeatherFeatures(weatherData: WeatherData[]): {
    features: number[][],
    names: string[],
    transformations: FeatureTransformation[]
  } {
    const features: number[][] = [];
    const names = [
      'temperature', 'humidity', 'precipitation_amount',
      'wind_speed', 'visibility', 'aqi',
      'weather_condition', 'is_raining', 'is_snowing',
      'temperature_trend', 'humidity_trend'
    ];

    weatherData.forEach((weather, index) => {
      const prevWeather = index > 0 ? weatherData[index - 1] : weather;

      features.push([
        weather.temperature?.current || 20,
        weather.humidity?.current || 50,
        weather.precipitation?.amount || 0,
        weather.wind?.speed || 0,
        weather.visibility?.distance || 10000,
        weather.airQuality?.aqi || 50,
        this.encodeWeatherCondition(weather.condition),
        weather.precipitation?.type === 'rain' ? 1 : 0,
        weather.precipitation?.type === 'snow' ? 1 : 0,
        (weather.temperature?.current || 20) - (prevWeather.temperature?.current || 20),
        (weather.humidity?.current || 50) - (prevWeather.humidity?.current || 50)
      ]);
    });

    const transformation: FeatureTransformation = {
      type: 'weather_features',
      inputFeatures: ['temperature', 'humidity', 'precipitation', 'wind', 'visibility', 'airQuality', 'condition'],
      outputFeatures: names,
      parameters: { encoding: 'numerical' }
    };

    return { features, names, transformations: [transformation] };
  }

  /**
   * Create interaction features
   */
  private createInteractionFeatures(features: number[][], featureNames: string[]): {
    features: number[][],
    names: string[],
    transformation: FeatureTransformation
  } {
    const interactionFeatures: number[][] = [];
    const interactionNames: string[] = [];

    // Create pairwise interactions for first few features
    for (let i = 0; i < Math.min(5, features[0].length); i++) {
      for (let j = i + 1; j < Math.min(5, features[0].length); j++) {
        interactionNames.push(`${featureNames[i]}_${featureNames[j]}_interaction`);
      }
    }

    features.forEach(row => {
      const interactions: number[] = [];
      for (let i = 0; i < Math.min(5, row.length); i++) {
        for (let j = i + 1; j < Math.min(5, row.length); j++) {
          interactions.push(row[i] * row[j]);
        }
      }
      interactionFeatures.push(interactions);
    });

    const transformation: FeatureTransformation = {
      type: 'interaction_features',
      inputFeatures: featureNames.slice(0, 5),
      outputFeatures: interactionNames,
      parameters: { method: 'multiplication' }
    };

    return { features: interactionFeatures, names: interactionNames, transformation };
  }

  /**
   * Create statistical features
   */
  private createStatisticalFeatures(data: TrafficData[]): {
    features: number[][],
    names: string[],
    transformations: FeatureTransformation[]
  } {
    const features: number[][] = [];
    const names = [
      'vehicle_count_zscore',
      'speed_zscore',
      'congestion_frequency',
      'unusual_pattern_score'
    ];

    // Calculate global statistics
    const vehicleCounts = data.map(d => d.vehicleCount);
    const speeds = data.map(d => d.averageSpeed);

    const vehicleMean = vehicleCounts.reduce((a, b) => a + b, 0) / vehicleCounts.length;
    const vehicleStd = Math.sqrt(vehicleCounts.reduce((sum, val) => sum + Math.pow(val - vehicleMean, 2), 0) / vehicleCounts.length);
    const speedMean = speeds.reduce((a, b) => a + b, 0) / speeds.length;
    const speedStd = Math.sqrt(speeds.reduce((sum, val) => sum + Math.pow(val - speedMean, 2), 0) / speeds.length);

    data.forEach((item, index) => {
      const vehicleZScore = (item.vehicleCount - vehicleMean) / vehicleStd;
      const speedZScore = (item.averageSpeed - speedMean) / speedStd;
      const congestionFreq = this.calculateCongestionFrequency(data, index, 24);
      const patternScore = this.calculatePatternScore(data, index);

      features.push([
        vehicleZScore,
        speedZScore,
        congestionFreq,
        patternScore
      ]);
    });

    const transformation: FeatureTransformation = {
      type: 'statistical_features',
      inputFeatures: ['vehicleCount', 'averageSpeed', 'congestionLevel'],
      outputFeatures: names,
      parameters: { method: 'zscore_normalization' }
    };

    return { features, names, transformations: [transformation] };
  }

  /**
   * Create polynomial features
   */
  private createPolynomialFeatures(features: number[][], featureNames: string[]): {
    features: number[][],
    names: string[],
    transformation: FeatureTransformation
  } {
    const polyFeatures: number[][] = [];
    const polyNames: string[] = [];

    const degree = 2;
    features.forEach(row => {
      const polyRow: number[] = [];
      row.forEach((value, index) => {
        for (let d = 2; d <= degree; d++) {
          polyRow.push(Math.pow(value, d));
          polyNames.push(`${featureNames[index]}_pow_${d}`);
        }
      });
      polyFeatures.push(polyRow);
    });

    const transformation: FeatureTransformation = {
      type: 'polynomial_features',
      inputFeatures: featureNames,
      outputFeatures: polyNames,
      parameters: { degree }
    };

    return { features: polyFeatures, names: polyNames, transformation };
  }

  /**
   * Helper methods
   */
  private encodeCongestionLevel(level: string): number {
    const levels = { none: 0, low: 1, medium: 2, high: 3, severe: 4, critical: 5 };
    return levels[level as keyof typeof levels] || 0;
  }

  private encodeWeatherCondition(condition: string): number {
    const conditions: Record<string, number> = {
      clear: 0, partly_cloudy: 1, cloudy: 2, overcast: 3,
      fog: 4, mist: 5, drizzle: 6, rain: 7, heavy_rain: 8,
      snow: 9, heavy_snow: 10, sleet: 11, hail: 12,
      thunderstorm: 13, tornado: 14, hurricane: 15,
      windy: 16, dust_storm: 17, sand_storm: 18
    };
    return conditions[condition] || 0;
  }

  private isPeakHour(hour: number): boolean {
    return (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19);
  }

  private calculateCongestionFrequency(data: TrafficData[], currentIndex: number, window: number): number {
    const start = Math.max(0, currentIndex - window);
    const windowData = data.slice(start, currentIndex + 1);
    const congestionCount = windowData.filter(d =>
      ['high', 'severe', 'critical'].includes(d.congestionLevel)
    ).length;
    return congestionCount / windowData.length;
  }

  private calculatePatternScore(data: TrafficData[], index: number): number {
    // Simplified pattern anomaly score
    if (index < 5) return 0;

    const recent = data.slice(index - 5, index + 1);
    const current = recent[recent.length - 1];
    const historical = recent.slice(0, -1);

    const avgVehicleCount = historical.reduce((sum, d) => sum + d.vehicleCount, 0) / historical.length;
    const avgSpeed = historical.reduce((sum, d) => sum + d.averageSpeed, 0) / historical.length;

    const vehicleDeviation = Math.abs(current.vehicleCount - avgVehicleCount) / avgVehicleCount;
    const speedDeviation = Math.abs(current.averageSpeed - avgSpeed) / avgSpeed;

    return (vehicleDeviation + speedDeviation) / 2;
  }

  private concatenateFeatures(existing: number[][], additional: number[][]): number[][] {
    return existing.map((row, index) => [...row, ...(additional[index] || [])]);
  }

  private calculateFeatureImportance(features: number[][], data: TrafficData[]): Record<string, number> {
    // Simplified feature importance calculation
    const importance: Record<string, number> = {};
    const target = data.map(d => d.vehicleCount);

    features[0].forEach((_, index) => {
      const featureValues = features.map(row => row[index]);
      const correlation = this.calculateCorrelation(featureValues, target);
      importance[`feature_${index}`] = Math.abs(correlation);
    });

    return importance;
  }

  private calculateCorrelation(x: number[], y: number[]): number {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  }
}
