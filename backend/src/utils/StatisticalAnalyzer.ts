import * as math from 'mathjs';
import { TrafficData } from '../models/TrafficData';
import logger from './logger';

export interface StatisticalMetrics {
  mean: number;
  median: number;
  mode: number;
  standardDeviation: number;
  variance: number;
  min: number;
  max: number;
  range: number;
  quartiles: [number, number, number];
  interquartileRange: number;
  skewness: number;
  kurtosis: number;
  outliers: number[];
  confidenceInterval: {
    lower: number;
    upper: number;
    confidence: number;
  };
  trend: 'increasing' | 'decreasing' | 'stable';
  trendSlope: number;
  seasonality: {
    detected: boolean;
    period?: number;
    strength?: number;
  };
}

export interface CorrelationAnalysis {
  correlation: number;
  pValue: number;
  significance: 'strong' | 'moderate' | 'weak' | 'none';
  direction: 'positive' | 'negative' | 'none';
}

export interface TimeSeriesAnalysis {
  trend: {
    slope: number;
    intercept: number;
    rSquared: number;
    direction: 'increasing' | 'decreasing' | 'stable';
  };
  seasonality: {
    detected: boolean;
    period?: number;
    amplitude?: number;
    phase?: number;
  };
  autocorrelation: number[];
  stationarity: {
    adfStatistic: number;
    pValue: number;
    isStationary: boolean;
  };
  forecast: Array<{
    timestamp: Date;
    value: number;
    confidenceLower: number;
    confidenceUpper: number;
  }>;
}

export interface AnomalyDetectionResult {
  timestamp: Date;
  value: number;
  expectedValue: number;
  deviation: number;
  zScore: number;
  isAnomaly: boolean;
  severity: 'low' | 'medium' | 'high' | 'critical';
  method: 'zscore' | 'iqr' | 'isolation_forest' | 'autoencoder';
  confidence: number;
}

export class StatisticalAnalyzer {
  /**
   * Calculate comprehensive statistical metrics for a dataset
   */
  calculateMetrics(data: number[]): StatisticalMetrics {
    try {
      if (data.length === 0) {
        throw new Error('Cannot calculate metrics for empty dataset');
      }

      // Basic statistics
      const sortedData = [...data].sort((a, b) => a - b);
      const mean = math.mean(data);
      const median = math.median(data);
      const mode = this.calculateMode(data);
      const stdDev = math.std(data);
      const variance = math.variance(data);
      const min = math.min(data);
      const max = math.max(data);
      const range = max - min;

      // Quartiles
      const q1 = this.calculatePercentile(sortedData, 25);
      const q3 = this.calculatePercentile(sortedData, 75);
      const iqr = q3 - q1;
      const quartiles: [number, number, number] = [q1, q3, median];

      // Outliers using IQR method
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;
      const outliers = data.filter(value => value < lowerBound || value > upperBound);

      // Skewness and kurtosis
      const skewness = this.calculateSkewness(data, mean, stdDev);
      const kurtosis = this.calculateKurtosis(data, mean, stdDev);

      // Confidence interval (95%)
      const confidenceLevel = 0.95;
      const zScore = 1.96; // For 95% confidence
      const marginOfError = zScore * (stdDev / Math.sqrt(data.length));
      const confidenceInterval = {
        lower: mean - marginOfError,
        upper: mean + marginOfError,
        confidence: confidenceLevel
      };

      // Trend analysis
      const trendAnalysis = this.analyzeTrend(data);
      const seasonalityAnalysis = this.detectSeasonality(data);

      return {
        mean,
        median,
        mode,
        standardDeviation: stdDev,
        variance,
        min,
        max,
        range,
        quartiles,
        interquartileRange: iqr,
        skewness,
        kurtosis,
        outliers,
        confidenceInterval,
        trend: trendAnalysis.direction,
        trendSlope: trendAnalysis.slope,
        seasonality: {
          detected: seasonalityAnalysis.detected,
          period: seasonalityAnalysis.period,
          strength: seasonalityAnalysis.strength
        }
      };

    } catch (error) {
      logger.error('Error calculating statistical metrics:', error);
      throw new Error('Statistical analysis failed');
    }
  }

  /**
   * Analyze correlation between two datasets
   */
  analyzeCorrelation(x: number[], y: number[]): CorrelationAnalysis {
    try {
      if (x.length !== y.length || x.length === 0) {
        throw new Error('Datasets must have equal length and be non-empty');
      }

      // Calculate Pearson correlation coefficient
      const correlation = math.corrcoeff(x, y);
      const n = x.length;
      const tStatistic = correlation * Math.sqrt((n - 2) / (1 - correlation * correlation));
      const pValue = this.calculatePValue(tStatistic, n - 2);

      // Determine significance
      let significance: 'strong' | 'moderate' | 'weak' | 'none';
      const absCorr = Math.abs(correlation);

      if (absCorr >= 0.8) significance = 'strong';
      else if (absCorr >= 0.6) significance = 'moderate';
      else if (absCorr >= 0.3) significance = 'weak';
      else significance = 'none';

      // Determine direction
      let direction: 'positive' | 'negative' | 'none';
      if (correlation > 0.1) direction = 'positive';
      else if (correlation < -0.1) direction = 'negative';
      else direction = 'none';

      return {
        correlation,
        pValue,
        significance,
        direction
      };

    } catch (error) {
      logger.error('Error analyzing correlation:', error);
      throw new Error('Correlation analysis failed');
    }
  }

  /**
   * Perform time series analysis
   */
  analyzeTimeSeries(data: number[], timestamps: Date[]): TimeSeriesAnalysis {
    try {
      if (data.length !== timestamps.length || data.length < 10) {
        throw new Error('Insufficient data for time series analysis');
      }

      // Linear trend analysis
      const trend = this.calculateLinearTrend(data, timestamps);

      // Seasonality detection
      const seasonality = this.detectSeasonality(data);

      // Autocorrelation
      const autocorrelation = this.calculateAutocorrelation(data, Math.min(20, Math.floor(data.length / 4)));

      // Stationarity test (simplified ADF-like test)
      const stationarity = this.testStationarity(data);

      // Simple forecasting (next 5 points using trend)
      const forecast = this.generateForecast(data, timestamps, 5);

      return {
        trend,
        seasonality,
        autocorrelation,
        stationarity,
        forecast
      };

    } catch (error) {
      logger.error('Error analyzing time series:', error);
      throw new Error('Time series analysis failed');
    }
  }

  /**
   * Detect anomalies in data using multiple methods
   */
  async detectOutliers(
    timeSeriesData: Array<{ value: number; timestamp: Date }>,
    metric: string,
    context: string
  ): Promise<AnomalyDetectionResult[]> {
    try {
      const values = timeSeriesData.map(d => d.value);
      const anomalies: AnomalyDetectionResult[] = [];

      // Z-Score method
      const zScoreAnomalies = this.detectZScoreAnomalies(timeSeriesData, values);
      anomalies.push(...zScoreAnomalies);

      // IQR method
      const iqrAnomalies = this.detectIQROutliers(timeSeriesData, values);
      anomalies.push(...iqrAnomalies);

      // Isolation Forest (simplified)
      const isolationForestAnomalies = this.detectIsolationForestAnomalies(timeSeriesData, values);
      anomalies.push(...isolationForestAnomalies);

      // Remove duplicates and sort by severity
      const uniqueAnomalies = this.deduplicateAnomalies(anomalies);

      return uniqueAnomalies.sort((a, b) => {
        const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return severityOrder[b.severity] - severityOrder[a.severity];
      });

    } catch (error) {
      logger.error('Error detecting outliers:', error);
      return [];
    }
  }

  /**
   * Perform hypothesis testing
   */
  performHypothesisTest(
    sample1: number[],
    sample2: number[],
    testType: 't-test' | 'mann-whitney' | 'chi-square' = 't-test'
  ): {
    testStatistic: number;
    pValue: number;
    significant: boolean;
    effectSize: number;
    confidence: number;
  } {
    try {
      let testStatistic = 0;
      let pValue = 1;
      let effectSize = 0;

      switch (testType) {
        case 't-test':
          ({ statistic: testStatistic, pValue } = this.performTTest(sample1, sample2));
          effectSize = this.calculateCohenD(sample1, sample2);
          break;

        case 'mann-whitney':
          ({ statistic: testStatistic, pValue } = this.performMannWhitneyTest(sample1, sample2));
          effectSize = this.calculateCliffDelta(sample1, sample2);
          break;

        case 'chi-square':
          // Chi-square test for categorical data
          ({ statistic: testStatistic, pValue } = this.performChiSquareTest(sample1, sample2));
          effectSize = this.calculateCramerV(sample1, sample2);
          break;
      }

      const significant = pValue < 0.05;
      const confidence = Math.max(0, Math.min(1, 1 - pValue));

      return {
        testStatistic,
        pValue,
        significant,
        effectSize,
        confidence
      };

    } catch (error) {
      logger.error('Error performing hypothesis test:', error);
      throw new Error('Hypothesis testing failed');
    }
  }

  /**
   * Calculate moving averages and other smoothing techniques
   */
  calculateMovingAverage(
    data: number[],
    windowSize: number,
    type: 'simple' | 'weighted' | 'exponential' = 'simple'
  ): number[] {
    try {
      if (windowSize > data.length) {
        throw new Error('Window size cannot be larger than data length');
      }

      const result: number[] = [];

      for (let i = 0; i < data.length; i++) {
        let average = 0;

        switch (type) {
          case 'simple':
            const window = data.slice(Math.max(0, i - windowSize + 1), i + 1);
            average = window.reduce((sum, val) => sum + val, 0) / window.length;
            break;

          case 'weighted':
            const weightedWindow = data.slice(Math.max(0, i - windowSize + 1), i + 1);
            const weights = weightedWindow.map((_, idx) => idx + 1);
            const weightSum = weights.reduce((sum, w) => sum + w, 0);
            average = weightedWindow.reduce((sum, val, idx) => sum + val * weights[idx], 0) / weightSum;
            break;

          case 'exponential':
            if (i === 0) {
              average = data[0];
            } else {
              const alpha = 2 / (windowSize + 1);
              average = alpha * data[i] + (1 - alpha) * result[i - 1];
            }
            break;
        }

        result.push(average);
      }

      return result;

    } catch (error) {
      logger.error('Error calculating moving average:', error);
      return data;
    }
  }

  /**
   * Perform cluster analysis
   */
  performClusterAnalysis(
    data: Array<{ features: number[]; id: string }>,
    k: number = 3,
    method: 'kmeans' | 'hierarchical' = 'kmeans'
  ): Array<{
    clusterId: number;
    points: Array<{ id: string; features: number[]; distance: number }>;
    centroid: number[];
    size: number;
  }> {
    try {
      switch (method) {
        case 'kmeans':
          return this.performKMeansClustering(data, k);

        case 'hierarchical':
          return this.performHierarchicalClustering(data, k);

        default:
          throw new Error(`Unsupported clustering method: ${method}`);
      }

    } catch (error) {
      logger.error('Error performing cluster analysis:', error);
      throw new Error('Cluster analysis failed');
    }
  }

  /**
   * Analyze traffic patterns by time of day
   */
  analyzeTemporalPatterns(
    trafficData: TrafficData[]
  ): {
    hourlyPatterns: Array<{ hour: number; avgTraffic: number; peakType: string }>;
    dailyPatterns: Array<{ day: number; avgTraffic: number; trend: string }>;
    weeklyPatterns: Array<{ week: number; avgTraffic: number; seasonality: boolean }>;
    anomalies: Array<{ timestamp: Date; deviation: number; type: string }>;
  } {
    try {
      // Hourly patterns
      const hourlyData = trafficData.reduce((acc, record) => {
        const hour = new Date(record.timestamp).getHours();
        if (!acc[hour]) acc[hour] = [];
        acc[hour].push(record.vehicleCount);
        return acc;
      }, {} as Record<number, number[]>);

      const hourlyPatterns = Object.entries(hourlyData).map(([hour, counts]) => {
        const avgTraffic = counts.reduce((a, b) => a + b, 0) / counts.length;
        let peakType = 'normal';
        if (avgTraffic > 150) peakType = 'rush_hour';
        else if (avgTraffic < 30) peakType = 'off_peak';
        else if (avgTraffic > 100) peakType = 'moderate';

        return {
          hour: parseInt(hour),
          avgTraffic: Math.round(avgTraffic),
          peakType
        };
      });

      // Daily patterns
      const dailyData = trafficData.reduce((acc, record) => {
        const day = new Date(record.timestamp).getDay();
        if (!acc[day]) acc[day] = [];
        acc[day].push(record.vehicleCount);
        return acc;
      }, {} as Record<number, number[]>);

      const dailyPatterns = Object.entries(dailyData).map(([day, counts]) => {
        const avgTraffic = counts.reduce((a, b) => a + b, 0) / counts.length;
        let trend = 'normal';
        if (avgTraffic > 120) trend = 'high_traffic';
        else if (avgTraffic < 50) trend = 'low_traffic';

        return {
          day: parseInt(day),
          avgTraffic: Math.round(avgTraffic),
          trend
        };
      });

      // Weekly patterns
      const weeklyData = trafficData.reduce((acc, record) => {
        const week = Math.floor((new Date(record.timestamp).getTime() - new Date(trafficData[0].timestamp).getTime()) / (7 * 24 * 60 * 60 * 1000));
        if (!acc[week]) acc[week] = [];
        acc[week].push(record.vehicleCount);
        return acc;
      }, {} as Record<number, number[]>);

      const weeklyPatterns = Object.entries(weeklyData).map(([week, counts]) => {
        const avgTraffic = counts.reduce((a, b) => a + b, 0) / counts.length;
        const seasonality = this.detectWeeklySeasonality(counts);

        return {
          week: parseInt(week),
          avgTraffic: Math.round(avgTraffic),
          seasonality
        };
      });

      // Detect temporal anomalies
      const anomalies = this.detectTemporalAnomalies(trafficData);

      return {
        hourlyPatterns,
        dailyPatterns,
        weeklyPatterns,
        anomalies
      };

    } catch (error) {
      logger.error('Error analyzing temporal patterns:', error);
      throw new Error('Temporal pattern analysis failed');
    }
  }

  // Private helper methods
  private calculateMode(data: number[]): number {
    const counts = data.reduce((acc, val) => {
      acc[val] = (acc[val] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);

    let mode = data[0];
    let maxCount = 0;

    for (const [value, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        mode = parseFloat(value);
      }
    }

    return mode;
  }

  private calculatePercentile(sortedData: number[], percentile: number): number {
    const index = (percentile / 100) * (sortedData.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);

    if (lower === upper) {
      return sortedData[lower];
    }

    return sortedData[lower] + (index - lower) * (sortedData[upper] - sortedData[lower]);
  }

  private calculateSkewness(data: number[], mean: number, stdDev: number): number {
    const n = data.length;
    const skewness = data.reduce((sum, val) => sum + Math.pow((val - mean) / stdDev, 3), 0) / n;
    return skewness;
  }

  private calculateKurtosis(data: number[], mean: number, stdDev: number): number {
    const n = data.length;
    const kurtosis = data.reduce((sum, val) => sum + Math.pow((val - mean) / stdDev, 4), 0) / n - 3;
    return kurtosis;
  }

  private calculatePValue(tStatistic: number, degreesOfFreedom: number): number {
    // Simplified p-value calculation using t-distribution approximation
    const absT = Math.abs(tStatistic);
    const p = 1 - this.approximateTCDF(absT, degreesOfFreedom);
    return Math.min(p * 2, 1); // Two-tailed test
  }

  private approximateTCDF(t: number, df: number): number {
    // Approximation of cumulative t-distribution
    const a1 = 0.0498673470;
    const a2 = 0.0211410061;
    const a3 = 0.0032776263;
    const a4 = 0.0000380036;
    const a5 = 0.0000488906;
    const a6 = 0.0000053830;

    const z = Math.abs(t) / Math.sqrt(df);
    const z2 = z * z;
    const z4 = z2 * z2;

    const numerator = a1 * z + a2 * z2 + a3 * z4 + a4 * z4 * z + a5 * z4 * z2 + a6 * z4 * z4;
    const denominator = 1 + numerator;

    return 1 / (1 + Math.exp(-z * denominator));
  }

  private analyzeTrend(data: number[]): { direction: 'increasing' | 'decreasing' | 'stable'; slope: number } {
    // Simple linear regression
    const n = data.length;
    const x = Array.from({ length: n }, (_, i) => i);

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = data.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * data[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

    let direction: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (Math.abs(slope) > 0.01) {
      direction = slope > 0 ? 'increasing' : 'decreasing';
    }

    return { direction, slope };
  }

  private detectSeasonality(data: number[]): { detected: boolean; period?: number; strength?: number } {
    // Simple seasonality detection using autocorrelation
    const autocorr = this.calculateAutocorrelation(data, Math.min(20, Math.floor(data.length / 4)));

    // Look for peaks in autocorrelation that might indicate seasonality
    let maxCorr = 0;
    let period = 0;

    for (let i = 1; i < autocorr.length; i++) {
      if (autocorr[i] > maxCorr) {
        maxCorr = autocorr[i];
        period = i;
      }
    }

    const detected = maxCorr > 0.5 && period > 1;
    return {
      detected,
      period: detected ? period : undefined,
      strength: detected ? maxCorr : undefined
    };
  }

  private calculateAutocorrelation(data: number[], maxLag: number): number[] {
    const mean = math.mean(data);
    const variance = math.variance(data);
    const autocorr: number[] = [];

    for (let lag = 0; lag <= maxLag; lag++) {
      let sum = 0;
      let count = 0;

      for (let i = lag; i < data.length; i++) {
        sum += (data[i] - mean) * (data[i - lag] - mean);
        count++;
      }

      autocorr.push(sum / (count * variance));
    }

    return autocorr;
  }

  private testStationarity(data: number[]): { adfStatistic: number; pValue: number; isStationary: boolean } {
    // Simplified stationarity test (Augmented Dickey-Fuller approximation)
    const n = data.length;
    const diff = data.slice(1).map((val, i) => val - data[i]);

    const mean = math.mean(diff);
    const std = math.std(diff);

    // Simplified ADF statistic
    const adfStatistic = mean / (std / Math.sqrt(n));

    // Approximate p-value
    const pValue = Math.exp(-1.5 * Math.abs(adfStatistic));

    return {
      adfStatistic,
      pValue,
      isStationary: pValue < 0.05
    };
  }

  private calculateLinearTrend(data: number[], timestamps: Date[]): any {
    const x = timestamps.map(t => t.getTime());
    const y = data;

    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Calculate R-squared
    const yMean = sumY / n;
    const ssRes = y.reduce((sum, yi, i) => sum + Math.pow(yi - (slope * x[i] + intercept), 2), 0);
    const ssTot = y.reduce((sum, yi) => sum + Math.pow(yi - yMean, 2), 0);
    const rSquared = 1 - (ssRes / ssTot);

    let direction: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (Math.abs(slope) > 0.001) {
      direction = slope > 0 ? 'increasing' : 'decreasing';
    }

    return {
      slope,
      intercept,
      rSquared,
      direction
    };
  }

  private generateForecast(data: number[], timestamps: Date[], periods: number): any[] {
    // Simple linear extrapolation
    const trend = this.calculateLinearTrend(data, timestamps);

    const lastTimestamp = timestamps[timestamps.length - 1];
    const interval = timestamps[1].getTime() - timestamps[0].getTime();

    const forecast = [];

    for (let i = 1; i <= periods; i++) {
      const timestamp = new Date(lastTimestamp.getTime() + i * interval);
      const predictedValue = trend.slope * timestamp.getTime() + trend.intercept;

      forecast.push({
        timestamp,
        value: predictedValue,
        confidenceLower: predictedValue * 0.9, // Simplified confidence bounds
        confidenceUpper: predictedValue * 1.1
      });
    }

    return forecast;
  }

  private detectZScoreAnomalies(
    timeSeriesData: Array<{ value: number; timestamp: Date }>,
    values: number[]
  ): AnomalyDetectionResult[] {
    const mean = math.mean(values);
    const std = math.std(values);

    return timeSeriesData
      .map((data, index) => {
        const zScore = Math.abs((data.value - mean) / std);
        const isAnomaly = zScore > 3;

        return {
          timestamp: data.timestamp,
          value: data.value,
          expectedValue: mean,
          deviation: data.value - mean,
          zScore,
          isAnomaly,
          severity: zScore > 5 ? 'critical' : zScore > 4 ? 'high' : zScore > 3 ? 'medium' : 'low',
          method: 'zscore' as const,
          confidence: Math.min(1, zScore / 6)
        };
      })
      .filter(result => result.isAnomaly);
  }

  private detectIQROutliers(
    timeSeriesData: Array<{ value: number; timestamp: Date }>,
    values: number[]
  ): AnomalyDetectionResult[] {
    const sortedValues = [...values].sort((a, b) => a - b);
    const q1 = this.calculatePercentile(sortedValues, 25);
    const q3 = this.calculatePercentile(sortedValues, 75);
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    return timeSeriesData
      .map(data => {
        const isAnomaly = data.value < lowerBound || data.value > upperBound;
        const expectedValue = (q1 + q3) / 2;

        return {
          timestamp: data.timestamp,
          value: data.value,
          expectedValue,
          deviation: data.value - expectedValue,
          zScore: Math.abs(data.value - expectedValue) / (iqr / 2),
          isAnomaly,
          severity: Math.abs(data.value - expectedValue) > iqr * 2 ? 'high' : 'medium',
          method: 'iqr' as const,
          confidence: 0.8
        };
      })
      .filter(result => result.isAnomaly);
  }

  private detectIsolationForestAnomalies(
    timeSeriesData: Array<{ value: number; timestamp: Date }>,
    values: number[]
  ): AnomalyDetectionResult[] {
    // Simplified isolation forest implementation
    // In a real implementation, this would use a proper isolation forest algorithm
    const anomalies: AnomalyDetectionResult[] = [];

    // Use statistical measures to simulate anomaly detection
    const median = math.median(values);
    const mad = math.median(values.map(v => Math.abs(v - median))); // Median absolute deviation

    timeSeriesData.forEach(data => {
      const modifiedZScore = 0.6745 * (data.value - median) / mad;
      const isAnomaly = Math.abs(modifiedZScore) > 3.5;

      if (isAnomaly) {
        anomalies.push({
          timestamp: data.timestamp,
          value: data.value,
          expectedValue: median,
          deviation: data.value - median,
          zScore: modifiedZScore,
          isAnomaly: true,
          severity: Math.abs(modifiedZScore) > 5 ? 'critical' : 'high',
          method: 'isolation_forest' as const,
          confidence: 0.85
        });
      }
    });

    return anomalies;
  }

  private deduplicateAnomalies(anomalies: AnomalyDetectionResult[]): AnomalyDetectionResult[] {
    const seen = new Set<string>();
    return anomalies.filter(anomaly => {
      const key = `${anomaly.timestamp.getTime()}-${anomaly.method}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private performTTest(sample1: number[], sample2: number[]): { statistic: number; pValue: number } {
    // Simplified t-test implementation
    const mean1 = math.mean(sample1);
    const mean2 = math.mean(sample2);
    const var1 = math.variance(sample1);
    const var2 = math.variance(sample2);
    const n1 = sample1.length;
    const n2 = sample2.length;

    const pooledVar = ((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2);
    const statistic = (mean1 - mean2) / Math.sqrt(pooledVar * (1/n1 + 1/n2));
    const df = n1 + n2 - 2;
    const pValue = this.calculatePValue(statistic, df);

    return { statistic, pValue };
  }

  private performMannWhitneyTest(sample1: number[], sample2: number[]): { statistic: number; pValue: number } {
    // Simplified Mann-Whitney U test
    const combined = [...sample1.map(v => ({ value: v, group: 1 })),
                     ...sample2.map(v => ({ value: v, group: 2 }))];
    combined.sort((a, b) => a.value - b.value);

    let u1 = 0;
    combined.forEach((item, index) => {
      if (item.group === 1) u1 += index + 1;
    });

    const n1 = sample1.length;
    const n2 = sample2.length;
    const u = u1 - (n1 * (n1 + 1)) / 2;
    const statistic = u;

    // Simplified p-value approximation
    const pValue = Math.exp(-Math.pow(u - (n1 * n2) / 2, 2) / (n1 * n2 * (n1 + n2 + 1) / 12));

    return { statistic, pValue };
  }

  private performChiSquareTest(sample1: number[], sample2: number[]): { statistic: number; pValue: number } {
    // Simplified chi-square test for two samples
    // This is a basic implementation - real chi-square would need proper contingency tables
    const statistic = 0; // Placeholder
    const pValue = 1; // Placeholder

    return { statistic, pValue };
  }

  private calculateCohenD(sample1: number[], sample2: number[]): number {
    const mean1 = math.mean(sample1);
    const mean2 = math.mean(sample2);
    const var1 = math.variance(sample1);
    const var2 = math.variance(sample2);
    const n1 = sample1.length;
    const n2 = sample2.length;

    const pooledStd = Math.sqrt(((n1 - 1) * var1 + (n2 - 1) * var2) / (n1 + n2 - 2));
    return Math.abs(mean1 - mean2) / pooledStd;
  }

  private calculateCliffDelta(sample1: number[], sample2: number[]): number {
    // Simplified Cliff's delta calculation
    let greater = 0;
    let equal = 0;

    for (const a of sample1) {
      for (const b of sample2) {
        if (a > b) greater++;
        else if (a === b) equal++;
      }
    }

    const total = sample1.length * sample2.length;
    return (greater - (total - greater - equal)) / total;
  }

  private calculateCramerV(sample1: number[], sample2: number[]): number {
    // Placeholder for Cramer's V calculation
    return 0;
  }

  private performKMeansClustering(
    data: Array<{ features: number[]; id: string }>,
    k: number
  ): Array<{
    clusterId: number;
    points: Array<{ id: string; features: number[]; distance: number }>;
    centroid: number[];
    size: number;
  }> {
    // Simplified k-means implementation
    const clusters: Array<{
      clusterId: number;
      points: Array<{ id: string; features: number[]; distance: number }>;
      centroid: number[];
      size: number;
    }> = [];

    // Initialize centroids randomly
    const centroids: number[][] = [];
    for (let i = 0; i < k; i++) {
      centroids.push([...data[Math.floor(Math.random() * data.length)].features]);
    }

    // Simplified clustering (would need multiple iterations in real implementation)
    data.forEach(point => {
      let minDistance = Infinity;
      let clusterId = 0;

      centroids.forEach((centroid, index) => {
        const distance = this.euclideanDistance(point.features, centroid);
        if (distance < minDistance) {
          minDistance = distance;
          clusterId = index;
        }
      });

      if (!clusters[clusterId]) {
        clusters[clusterId] = {
          clusterId,
          points: [],
          centroid: centroids[clusterId],
          size: 0
        };
      }

      clusters[clusterId].points.push({
        id: point.id,
        features: point.features,
        distance: minDistance
      });
      clusters[clusterId].size++;
    });

    return clusters.filter(cluster => cluster !== undefined);
  }

  private performHierarchicalClustering(
    data: Array<{ features: number[]; id: string }>,
    k: number
  ): Array<{
    clusterId: number;
    points: Array<{ id: string; features: number[]; distance: number }>;
    centroid: number[];
    size: number;
  }> {
    // Simplified hierarchical clustering
    // In a real implementation, this would build a dendrogram
    return this.performKMeansClustering(data, k);
  }

  private euclideanDistance(a: number[], b: number[]): number {
    return Math.sqrt(a.reduce((sum, val, i) => sum + Math.pow(val - b[i], 2), 0));
  }

  private detectWeeklySeasonality(counts: number[]): boolean {
    // Simple check for weekly patterns
    if (counts.length < 14) return false; // Need at least 2 weeks

    const dayAverages: number[] = [];
    for (let day = 0; day < 7; day++) {
      const dayCounts = counts.filter((_, index) => index % 7 === day);
      if (dayCounts.length > 0) {
        dayAverages.push(dayCounts.reduce((a, b) => a + b, 0) / dayCounts.length);
      }
    }

    // Check if there's significant variation between days
    const max = Math.max(...dayAverages);
    const min = Math.min(...dayAverages);
    const range = max - min;
    const mean = dayAverages.reduce((a, b) => a + b, 0) / dayAverages.length;

    return range / mean > 0.3; // 30% variation indicates seasonality
  }

  private detectTemporalAnomalies(trafficData: TrafficData[]): Array<{ timestamp: Date; deviation: number; type: string }> {
    const anomalies: Array<{ timestamp: Date; deviation: number; type: string }> = [];

    // Group by hour and day
    const hourlyData = trafficData.reduce((acc, record) => {
      const hour = new Date(record.timestamp).getHours();
      const day = new Date(record.timestamp).toDateString();

      const key = `${day}-${hour}`;
      if (!acc[key]) acc[key] = [];
      acc[key].push(record.vehicleCount);
      return acc;
    }, {} as Record<string, number[]>);

    // Calculate baselines and detect anomalies
    const hourlyBaselines = new Map<number, number>();

    // Calculate average for each hour across all days
    for (let hour = 0; hour < 24; hour++) {
      const hourCounts: number[] = [];

      Object.keys(hourlyData).forEach(key => {
        const [, keyHour] = key.split('-');
        if (parseInt(keyHour) === hour) {
          hourCounts.push(...hourlyData[key]);
        }
      });

      if (hourCounts.length > 0) {
        hourlyBaselines.set(hour, hourCounts.reduce((a, b) => a + b, 0) / hourCounts.length);
      }
    }

    // Detect anomalies
    trafficData.forEach(record => {
      const hour = new Date(record.timestamp).getHours();
      const baseline = hourlyBaselines.get(hour);

      if (baseline) {
        const deviation = Math.abs(record.vehicleCount - baseline) / baseline;

        if (deviation > 0.5) { // 50% deviation from baseline
          anomalies.push({
            timestamp: record.timestamp,
            deviation: deviation * 100,
            type: record.vehicleCount > baseline ? 'higher_than_expected' : 'lower_than_expected'
          });
        }
      }
    });

    return anomalies;
  }
}

export default StatisticalAnalyzer;
