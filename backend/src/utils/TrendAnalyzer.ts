import { TrafficData } from '../models/TrafficData';
import { StatisticalAnalyzer } from './StatisticalAnalyzer';
import logger from './logger';

export interface TrendData {
  metric: string;
  timeframe: string;
  direction: 'up' | 'down' | 'stable';
  magnitude: number;
  confidence: number;
  seasonalPattern?: {
    amplitude: number;
    period: string;
    phase: number;
  };
  influencingFactors: string[];
}

export interface SeasonalPattern {
  detected: boolean;
  period: number;
  amplitude: number;
  phase: number;
  strength: number;
  peakTimes: Array<{ time: number; value: number }>;
  troughTimes: Array<{ time: number; value: number }>;
}

export interface TrendAnalysisResult {
  overall: {
    direction: 'improving' | 'worsening' | 'stable';
    confidence: number;
    keyDrivers: string[];
  };
  metrics: TrendData[];
  seasonality: SeasonalPattern[];
  anomalies: Array<{
    timestamp: Date;
    metric: string;
    deviation: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }>;
  forecasts: Array<{
    metric: string;
    predictions: Array<{ timestamp: Date; value: number; confidence: number }>;
    accuracy: number;
  }>;
  recommendations: string[];
}

export class TrendAnalyzer {
  private statisticalAnalyzer: StatisticalAnalyzer;

  constructor() {
    this.statisticalAnalyzer = new StatisticalAnalyzer();
  }

  /**
   * Analyze trends in traffic data
   */
  async analyzeTrends(
    trafficData: TrafficData[],
    query: {
      dateRange: { start: Date; end: Date };
      metrics?: string[];
      granularity?: 'hour' | 'day' | 'week' | 'month';
    }
  ): Promise<TrendData[]> {
    try {
      if (trafficData.length === 0) {
        return [];
      }

      const trends: TrendData[] = [];
      const metrics = query.metrics || ['vehicleCount', 'averageSpeed', 'travelTime', 'congestionLevel'];

      for (const metric of metrics) {
        const metricData = this.extractMetricData(trafficData, metric);
        if (metricData.length < 5) continue; // Need minimum data points

        const trend = await this.analyzeMetricTrend(
          metricData,
          metric,
          query.dateRange,
          query.granularity || 'day'
        );

        trends.push(trend);
      }

      return trends;

    } catch (error) {
      logger.error('Error analyzing trends:', error);
      return [];
    }
  }

  /**
   * Perform comprehensive trend analysis
   */
  async performComprehensiveAnalysis(
    trafficData: TrafficData[],
    options: {
      includeSeasonality?: boolean;
      includeForecasting?: boolean;
      includeAnomalyDetection?: boolean;
      forecastPeriods?: number;
    } = {}
  ): Promise<TrendAnalysisResult> {
    try {
      logger.info('Starting comprehensive trend analysis', {
        dataPoints: trafficData.length,
        options
      });

      // Analyze individual metric trends
      const metrics = ['vehicleCount', 'averageSpeed', 'travelTime', 'congestionLevel'];
      const trends = await this.analyzeTrends(trafficData, {
        dateRange: {
          start: new Date(Math.min(...trafficData.map(d => d.timestamp.getTime()))),
          end: new Date(Math.max(...trafficData.map(d => d.timestamp.getTime())))
        },
        metrics
      });

      // Detect seasonality
      const seasonality = options.includeSeasonality
        ? await this.analyzeSeasonality(trafficData)
        : [];

      // Detect anomalies
      const anomalies = options.includeAnomalyDetection
        ? await this.detectTrendAnomalies(trafficData)
        : [];

      // Generate forecasts
      const forecasts = options.includeForecasting
        ? await this.generateTrendForecasts(trafficData, options.forecastPeriods || 24)
        : [];

      // Determine overall trend
      const overall = this.determineOverallTrend(trends);

      // Generate recommendations
      const recommendations = this.generateTrendRecommendations(trends, seasonality, anomalies);

      return {
        overall,
        metrics: trends,
        seasonality,
        anomalies,
        forecasts,
        recommendations
      };

    } catch (error) {
      logger.error('Error performing comprehensive trend analysis:', error);
      throw new Error('Comprehensive trend analysis failed');
    }
  }

  /**
   * Analyze seasonality patterns
   */
  async analyzeSeasonality(trafficData: TrafficData[]): Promise<SeasonalPattern[]> {
    try {
      const patterns: SeasonalPattern[] = [];

      // Group data by different time periods
      const hourlyPatterns = this.analyzeHourlySeasonality(trafficData);
      const dailyPatterns = this.analyzeDailySeasonality(trafficData);
      const weeklyPatterns = this.analyzeWeeklySeasonality(trafficData);

      patterns.push(hourlyPatterns, dailyPatterns, weeklyPatterns);

      return patterns.filter(p => p.detected);

    } catch (error) {
      logger.error('Error analyzing seasonality:', error);
      return [];
    }
  }

  /**
   * Detect anomalies in trend patterns
   */
  async detectTrendAnomalies(trafficData: TrafficData[]): Promise<Array<{
    timestamp: Date;
    metric: string;
    deviation: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }>> {
    try {
      const anomalies: Array<{
        timestamp: Date;
        metric: string;
        deviation: number;
        severity: 'low' | 'medium' | 'high' | 'critical';
      }> = [];

      const metrics = ['vehicleCount', 'averageSpeed', 'travelTime'];

      for (const metric of metrics) {
        const timeSeriesData = trafficData.map(d => ({
          timestamp: d.timestamp,
          value: d[metric as keyof TrafficData] as number
        }));

        const metricAnomalies = await this.statisticalAnalyzer.detectOutliers(
          timeSeriesData,
          metric,
          'trend_analysis'
        );

        anomalies.push(...metricAnomalies.map(a => ({
          timestamp: a.timestamp,
          metric,
          deviation: a.deviation,
          severity: a.severity
        })));
      }

      return anomalies.sort((a, b) => b.deviation - a.deviation);

    } catch (error) {
      logger.error('Error detecting trend anomalies:', error);
      return [];
    }
  }

  /**
   * Generate trend-based forecasts
   */
  async generateTrendForecasts(
    trafficData: TrafficData[],
    periods: number
  ): Promise<Array<{
    metric: string;
    predictions: Array<{ timestamp: Date; value: number; confidence: number }>;
    accuracy: number;
  }>> {
    try {
      const forecasts: Array<{
        metric: string;
        predictions: Array<{ timestamp: Date; value: number; confidence: number }>;
        accuracy: number;
      }> = [];

      const metrics = ['vehicleCount', 'averageSpeed', 'travelTime'];

      for (const metric of metrics) {
        const data = trafficData.map(d => d[metric as keyof TrafficData] as number);
        const timestamps = trafficData.map(d => d.timestamp);

        const timeSeriesAnalysis = await this.statisticalAnalyzer.analyzeTimeSeries(data, timestamps);

        forecasts.push({
          metric,
          predictions: timeSeriesAnalysis.forecast.map(f => ({
            timestamp: f.timestamp,
            value: f.value,
            confidence: (f.confidenceUpper - f.confidenceLower) / (2 * f.value) // Confidence as percentage
          })),
          accuracy: timeSeriesAnalysis.trend.rSquared
        });
      }

      return forecasts;

    } catch (error) {
      logger.error('Error generating trend forecasts:', error);
      return [];
    }
  }

  /**
   * Compare trends between different time periods
   */
  compareTrends(
    currentData: TrafficData[],
    previousData: TrafficData[],
    metric: string
  ): {
    current: TrendData;
    previous: TrendData;
    change: {
      directionChange: boolean;
      magnitudeChange: number;
      significance: 'significant' | 'moderate' | 'minor';
    };
  } {
    try {
      const currentRange = {
        start: new Date(Math.min(...currentData.map(d => d.timestamp.getTime()))),
        end: new Date(Math.max(...currentData.map(d => d.timestamp.getTime())))
      };

      const previousRange = {
        start: new Date(Math.min(...previousData.map(d => d.timestamp.getTime()))),
        end: new Date(Math.max(...previousData.map(d => d.timestamp.getTime())))
      };

      const currentTrend = this.analyzeMetricTrend(
        this.extractMetricData(currentData, metric),
        metric,
        currentRange,
        'day'
      );

      const previousTrend = this.analyzeMetricTrend(
        this.extractMetricData(previousData, metric),
        metric,
        previousRange,
        'day'
      );

      const directionChange = currentTrend.direction !== previousTrend.direction;
      const magnitudeChange = Math.abs(currentTrend.magnitude - previousTrend.magnitude);

      let significance: 'significant' | 'moderate' | 'minor' = 'minor';
      if (directionChange || magnitudeChange > 50) significance = 'significant';
      else if (magnitudeChange > 20) significance = 'moderate';

      return {
        current: currentTrend,
        previous: previousTrend,
        change: {
          directionChange,
          magnitudeChange,
          significance
        }
      };

    } catch (error) {
      logger.error('Error comparing trends:', error);
      throw new Error('Trend comparison failed');
    }
  }

  /**
   * Analyze trend correlations between metrics
   */
  analyzeTrendCorrelations(
    trafficData: TrafficData[],
    metric1: string,
    metric2: string
  ): {
    correlation: number;
    lag: number; // Hours of lag
    significance: 'strong' | 'moderate' | 'weak' | 'none';
    direction: 'positive' | 'negative' | 'none';
    insights: string[];
  } {
    try {
      const data1 = trafficData.map(d => d[metric1 as keyof TrafficData] as number);
      const data2 = trafficData.map(d => d[metric2 as keyof TrafficData] as number);

      // Find optimal lag using cross-correlation
      let maxCorrelation = 0;
      let optimalLag = 0;

      for (let lag = -24; lag <= 24; lag++) { // Test lags from -24 to +24 hours
        const shiftedData2 = this.shiftArray(data2, lag);
        const correlation = this.statisticalAnalyzer.analyzeCorrelation(data1, shiftedData2).correlation;

        if (Math.abs(correlation) > Math.abs(maxCorrelation)) {
          maxCorrelation = correlation;
          optimalLag = lag;
        }
      }

      const analysis = this.statisticalAnalyzer.analyzeCorrelation(
        data1,
        this.shiftArray(data2, optimalLag)
      );

      // Generate insights
      const insights: string[] = [];

      if (analysis.significance === 'strong') {
        insights.push(`${metric1} and ${metric2} show a strong ${analysis.direction} correlation`);
        if (optimalLag !== 0) {
          insights.push(`${metric2} ${optimalLag > 0 ? 'lags' : 'leads'} ${metric1} by ${Math.abs(optimalLag)} hours`);
        }
      }

      if (metric1 === 'vehicleCount' && metric2 === 'averageSpeed' && analysis.direction === 'negative') {
        insights.push('Higher traffic volume correlates with lower speeds, indicating congestion');
      }

      if (metric1 === 'weatherCondition' && metric2 === 'averageSpeed') {
        insights.push('Weather conditions significantly impact traffic speeds');
      }

      return {
        correlation: maxCorrelation,
        lag: optimalLag,
        significance: analysis.significance,
        direction: analysis.direction,
        insights
      };

    } catch (error) {
      logger.error('Error analyzing trend correlations:', error);
      return {
        correlation: 0,
        lag: 0,
        significance: 'none',
        direction: 'none',
        insights: []
      };
    }
  }

  // Private helper methods
  private extractMetricData(trafficData: TrafficData[], metric: string): Array<{ timestamp: Date; value: number }> {
    return trafficData.map(d => ({
      timestamp: d.timestamp,
      value: d[metric as keyof TrafficData] as number
    }));
  }

  private async analyzeMetricTrend(
    data: Array<{ timestamp: Date; value: number }>,
    metric: string,
    dateRange: { start: Date; end: Date },
    granularity: string
  ): Promise<TrendData> {
    try {
      if (data.length < 3) {
        return {
          metric,
          timeframe: `${dateRange.start.toISOString().split('T')[0]} to ${dateRange.end.toISOString().split('T')[0]}`,
          direction: 'stable',
          magnitude: 0,
          confidence: 0,
          influencingFactors: []
        };
      }

      // Calculate linear trend
      const values = data.map(d => d.value);
      const timestamps = data.map(d => d.timestamp.getTime());

      const n = values.length;
      const sumX = timestamps.reduce((a, b) => a + b, 0);
      const sumY = values.reduce((a, b) => a + b, 0);
      const sumXY = timestamps.reduce((sum, x, i) => sum + x * values[i], 0);
      const sumXX = timestamps.reduce((sum, x) => sum + x * x, 0);

      const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
      const intercept = (sumY - slope * sumX) / n;

      // Calculate R-squared for confidence
      const yMean = sumY / n;
      const ssRes = values.reduce((sum, y, i) => sum + Math.pow(y - (slope * timestamps[i] + intercept), 2), 0);
      const ssTot = values.reduce((sum, y) => sum + Math.pow(y - yMean, 2), 0);
      const rSquared = ssTot !== 0 ? 1 - (ssRes / ssTot) : 0;

      // Determine direction and magnitude
      const magnitude = Math.abs(slope) * (24 * 60 * 60 * 1000); // Convert to change per day
      let direction: 'up' | 'down' | 'stable' = 'stable';

      if (Math.abs(magnitude) > 1) { // Minimum threshold for trend detection
        direction = slope > 0 ? 'up' : 'down';
      }

      // Detect seasonality
      const seasonality = await this.detectMetricSeasonality(data, metric);

      // Identify influencing factors
      const influencingFactors = await this.identifyInfluencingFactors(data, metric, slope);

      return {
        metric,
        timeframe: granularity,
        direction,
        magnitude: Math.round(magnitude * 100) / 100,
        confidence: Math.round(rSquared * 100),
        seasonalPattern: seasonality.detected ? {
          amplitude: seasonality.amplitude,
          period: seasonality.period.toString(),
          phase: seasonality.phase
        } : undefined,
        influencingFactors
      };

    } catch (error) {
      logger.error(`Error analyzing metric trend for ${metric}:`, error);
      return {
        metric,
        timeframe: granularity,
        direction: 'stable',
        magnitude: 0,
        confidence: 0,
        influencingFactors: []
      };
    }
  }

  private async detectMetricSeasonality(
    data: Array<{ timestamp: Date; value: number }>,
    metric: string
  ): Promise<SeasonalPattern> {
    try {
      const values = data.map(d => d.value);

      // Test for daily seasonality (24-hour period)
      const dailyCorr = this.calculateAutocorrelation(values, 24);
      const dailyPeak = Math.max(...dailyCorr.slice(20, 28)); // Look around 24-hour mark

      // Test for weekly seasonality (168-hour period, approximated)
      const weeklyCorr = this.calculateAutocorrelation(values, Math.min(168, values.length - 1));
      const weeklyPeak = weeklyCorr.length > 168 ? weeklyCorr[168] : 0;

      let detected = false;
      let period = 24;
      let strength = dailyPeak;

      if (weeklyPeak > dailyPeak && weeklyPeak > 0.3) {
        detected = true;
        period = 168;
        strength = weeklyPeak;
      } else if (dailyPeak > 0.3) {
        detected = true;
        period = 24;
        strength = dailyPeak;
      }

      if (!detected) {
        return {
          detected: false,
          period: 0,
          amplitude: 0,
          phase: 0,
          strength: 0,
          peakTimes: [],
          troughTimes: []
        };
      }

      // Calculate amplitude and phase
      const amplitude = this.calculateSeasonalAmplitude(values, period);
      const phase = this.calculateSeasonalPhase(values, period);

      // Find peak and trough times
      const peakTimes = this.findSeasonalExtrema(values, data, period, 'max');
      const troughTimes = this.findSeasonalExtrema(values, data, period, 'min');

      return {
        detected: true,
        period,
        amplitude,
        phase,
        strength,
        peakTimes,
        troughTimes
      };

    } catch (error) {
      logger.error(`Error detecting seasonality for ${metric}:`, error);
      return {
        detected: false,
        period: 0,
        amplitude: 0,
        phase: 0,
        strength: 0,
        peakTimes: [],
        troughTimes: []
      };
    }
  }

  private calculateAutocorrelation(data: number[], maxLag: number): number[] {
    const mean = data.reduce((a, b) => a + b, 0) / data.length;
    const variance = data.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / data.length;

    const autocorr: number[] = [];

    for (let lag = 0; lag <= Math.min(maxLag, data.length - 1); lag++) {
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

  private calculateSeasonalAmplitude(data: number[], period: number): number {
    // Simplified amplitude calculation using moving averages
    const smoothed = this.statisticalAnalyzer.calculateMovingAverage(data, Math.floor(period / 4), 'simple');
    const max = Math.max(...smoothed);
    const min = Math.min(...smoothed);

    return (max - min) / 2;
  }

  private calculateSeasonalPhase(data: number[], period: number): number {
    // Find the phase by locating the first peak
    const autocorr = this.calculateAutocorrelation(data, period * 2);

    let maxIndex = 0;
    let maxValue = 0;

    for (let i = 1; i < autocorr.length; i++) {
      if (autocorr[i] > maxValue) {
        maxValue = autocorr[i];
        maxIndex = i;
      }
    }

    return maxIndex % period;
  }

  private findSeasonalExtrema(
    values: number[],
    data: Array<{ timestamp: Date; value: number }>,
    period: number,
    type: 'max' | 'min'
  ): Array<{ time: number; value: number }> {
    const extrema: Array<{ time: number; value: number }> = [];

    // Divide data into periods and find extrema in each
    const periods = Math.floor(values.length / period);

    for (let p = 0; p < periods; p++) {
      const start = p * period;
      const end = Math.min((p + 1) * period, values.length);
      const periodValues = values.slice(start, end);

      let extremeValue = periodValues[0];
      let extremeIndex = 0;

      for (let i = 1; i < periodValues.length; i++) {
        const compare = type === 'max'
          ? periodValues[i] > extremeValue
          : periodValues[i] < extremeValue;

        if (compare) {
          extremeValue = periodValues[i];
          extremeIndex = i;
        }
      }

      const timeInPeriod = (extremeIndex / periodValues.length) * (period === 24 ? 24 : 7);
      extrema.push({
        time: timeInPeriod,
        value: extremeValue
      });
    }

    return extrema;
  }

  private async identifyInfluencingFactors(
    data: Array<{ timestamp: Date; value: number }>,
    metric: string,
    slope: number
  ): Promise<string[]> {
    const factors: string[] = [];

    try {
      // Analyze correlation with time of day
      const hourCorrelation = this.analyzeTimeOfDayCorrelation(data);
      if (Math.abs(hourCorrelation) > 0.3) {
        factors.push('time_of_day');
      }

      // Analyze correlation with day of week
      const dayCorrelation = this.analyzeDayOfWeekCorrelation(data);
      if (Math.abs(dayCorrelation) > 0.2) {
        factors.push('day_of_week');
      }

      // Analyze trend magnitude
      if (Math.abs(slope) > 0.5) {
        factors.push('long_term_trend');
      }

      // Add metric-specific factors
      switch (metric) {
        case 'vehicleCount':
          factors.push('traffic_demand');
          if (slope > 0) factors.push('population_growth');
          break;
        case 'averageSpeed':
          factors.push('road_capacity');
          if (slope < 0) factors.push('increased_congestion');
          break;
        case 'travelTime':
          factors.push('route_efficiency');
          if (slope > 0) factors.push('worsening_traffic');
          break;
      }

    } catch (error) {
      logger.error('Error identifying influencing factors:', error);
    }

    return factors;
  }

  private analyzeTimeOfDayCorrelation(data: Array<{ timestamp: Date; value: number }>): number {
    const hourAverages: number[] = [];

    // Calculate average value for each hour
    for (let hour = 0; hour < 24; hour++) {
      const hourData = data.filter(d => d.timestamp.getHours() === hour);
      if (hourData.length > 0) {
        const average = hourData.reduce((sum, d) => sum + d.value, 0) / hourData.length;
        hourAverages.push(average);
      }
    }

    if (hourAverages.length < 12) return 0;

    // Calculate correlation between hour and average value
    const hours = Array.from({ length: hourAverages.length }, (_, i) => i);
    const correlation = this.statisticalAnalyzer.analyzeCorrelation(hours, hourAverages);

    return correlation.correlation;
  }

  private analyzeDayOfWeekCorrelation(data: Array<{ timestamp: Date; value: number }>): number {
    const dayAverages: number[] = [];

    // Calculate average value for each day of week
    for (let day = 0; day < 7; day++) {
      const dayData = data.filter(d => d.timestamp.getDay() === day);
      if (dayData.length > 0) {
        const average = dayData.reduce((sum, d) => sum + d.value, 0) / dayData.length;
        dayAverages.push(average);
      }
    }

    if (dayAverages.length < 7) return 0;

    // Calculate correlation between day and average value
    const days = Array.from({ length: dayAverages.length }, (_, i) => i);
    const correlation = this.statisticalAnalyzer.analyzeCorrelation(days, dayAverages);

    return correlation.correlation;
  }

  private analyzeHourlySeasonality(trafficData: TrafficData[]): SeasonalPattern {
    // Implementation for hourly seasonality analysis
    return {
      detected: false,
      period: 24,
      amplitude: 0,
      phase: 0,
      strength: 0,
      peakTimes: [],
      troughTimes: []
    };
  }

  private analyzeDailySeasonality(trafficData: TrafficData[]): SeasonalPattern {
    // Implementation for daily seasonality analysis
    return {
      detected: false,
      period: 7,
      amplitude: 0,
      phase: 0,
      strength: 0,
      peakTimes: [],
      troughTimes: []
    };
  }

  private analyzeWeeklySeasonality(trafficData: TrafficData[]): SeasonalPattern {
    // Implementation for weekly seasonality analysis
    return {
      detected: false,
      period: 52,
      amplitude: 0,
      phase: 0,
      strength: 0,
      peakTimes: [],
      troughTimes: []
    };
  }

  private determineOverallTrend(trends: TrendData[]): {
    direction: 'improving' | 'worsening' | 'stable';
    confidence: number;
    keyDrivers: string[];
  } {
    if (trends.length === 0) {
      return {
        direction: 'stable',
        confidence: 0,
        keyDrivers: []
      };
    }

    // Calculate weighted average direction
    let improvingScore = 0;
    let worseningScore = 0;
    let totalWeight = 0;

    const keyDrivers: string[] = [];

    trends.forEach(trend => {
      const weight = trend.confidence / 100;
      totalWeight += weight;

      // Define "improving" based on metric
      const isImproving = this.isTrendImproving(trend);
      if (isImproving) {
        improvingScore += weight;
      } else if (trend.direction !== 'stable') {
        worseningScore += weight;
      }

      // Collect key drivers
      keyDrivers.push(...trend.influencingFactors);
    });

    const improvingRatio = totalWeight > 0 ? improvingScore / totalWeight : 0;
    const worseningRatio = totalWeight > 0 ? worseningScore / totalWeight : 0;

    let direction: 'improving' | 'worsening' | 'stable' = 'stable';
    let confidence = 0;

    if (improvingRatio > worseningRatio && improvingRatio > 0.6) {
      direction = 'improving';
      confidence = improvingRatio;
    } else if (worseningRatio > improvingRatio && worseningRatio > 0.6) {
      direction = 'worsening';
      confidence = worseningRatio;
    }

    return {
      direction,
      confidence: Math.round(confidence * 100),
      keyDrivers: [...new Set(keyDrivers)].slice(0, 5) // Top 5 unique drivers
    };
  }

  private isTrendImproving(trend: TrendData): boolean {
    switch (trend.metric) {
      case 'vehicleCount':
        return trend.direction === 'down'; // Lower vehicle count is better
      case 'averageSpeed':
        return trend.direction === 'up'; // Higher speeds are better
      case 'travelTime':
        return trend.direction === 'down'; // Lower travel times are better
      case 'congestionLevel':
        return trend.direction === 'down'; // Lower congestion is better
      default:
        return false;
    }
  }

  private generateTrendRecommendations(
    trends: TrendData[],
    seasonality: SeasonalPattern[],
    anomalies: Array<any>
  ): string[] {
    const recommendations: string[] = [];

    // Analyze trends for recommendations
    const congestionTrend = trends.find(t => t.metric === 'congestionLevel');
    if (congestionTrend && congestionTrend.direction === 'up') {
      recommendations.push('Implement congestion pricing during peak hours');
      recommendations.push('Expand public transportation capacity');
    }

    const speedTrend = trends.find(t => t.metric === 'averageSpeed');
    if (speedTrend && speedTrend.direction === 'down') {
      recommendations.push('Invest in road infrastructure improvements');
      recommendations.push('Implement smart traffic signal coordination');
    }

    // Analyze seasonality
    seasonality.forEach(pattern => {
      if (pattern.detected && pattern.strength > 0.5) {
        if (pattern.period === 24) {
          recommendations.push('Implement time-of-day traffic management strategies');
        } else if (pattern.period === 168) {
          recommendations.push('Develop weekend-specific traffic policies');
        }
      }
    });

    // Analyze anomalies
    if (anomalies.length > 5) {
      recommendations.push('Investigate frequent traffic anomalies for root causes');
      recommendations.push('Implement real-time anomaly detection and response');
    }

    return recommendations;
  }

  private shiftArray<T>(array: T[], shift: number): T[] {
    if (shift === 0) return array;

    const result = [...array];
    if (shift > 0) {
      return result.slice(shift);
    } else {
      return new Array(Math.abs(shift)).fill(result[0]).concat(result);
    }
  }
}

export default TrendAnalyzer;
