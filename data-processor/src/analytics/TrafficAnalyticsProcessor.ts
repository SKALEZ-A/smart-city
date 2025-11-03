import { TrafficData } from '../../../shared/interfaces/TrafficData';
import { AnalyticsResult, AnalyticsQuery } from '../../../shared/types/analytics.types';
import { Matrix } from 'ml-matrix';
import logger from '../../../backend/src/utils/logger';

export interface TrafficAnalyticsConfig {
  enableRealTimeProcessing: boolean;
  batchSize: number;
  processingInterval: number;
  enableHistoricalAnalysis: boolean;
  enablePredictiveAnalytics: boolean;
  enableAnomalyDetection: boolean;
  enableTrendAnalysis: boolean;
  enableCorrelationAnalysis: boolean;
  enablePatternRecognition: boolean;
}

export interface TrafficMetrics {
  volume: {
    current: number;
    average: number;
    peak: number;
    trend: number;
    prediction: number;
  };
  speed: {
    current: number;
    average: number;
    min: number;
    max: number;
    trend: number;
  };
  congestion: {
    level: string;
    index: number;
    duration: number;
    frequency: number;
    prediction: string;
  };
  flow: {
    current: number;
    capacity: number;
    efficiency: number;
    bottlenecks: string[];
  };
  incidents: {
    count: number;
    types: Record<string, number>;
    responseTime: number;
    resolutionRate: number;
  };
  environmental: {
    emissions: number;
    airQuality: number;
    noise: number;
  };
}

export interface TrafficPatterns {
  daily: {
    peakHours: number[];
    lowHours: number[];
    patterns: Record<string, number>;
  };
  weekly: {
    weekdayPatterns: Record<string, number>;
    weekendPatterns: Record<string, number>;
  };
  seasonal: {
    monthlyTrends: Record<string, number>;
    seasonalFactors: Record<string, number>;
  };
  special: {
    events: Record<string, number>;
    holidays: Record<string, number>;
    weather: Record<string, number>;
  };
}

export interface CongestionAnalysis {
  hotspots: Array<{
    location: {
      latitude: number;
      longitude: number;
    };
    severity: string;
    duration: number;
    frequency: number;
    impact: {
      delay: number;
      emissions: number;
      cost: number;
    };
    recommendations: string[];
  }>;
  trends: {
    increasing: boolean;
    rate: number;
    predictions: Record<string, number>;
  };
  correlations: {
    weather: number;
    events: number;
    construction: number;
    timeOfDay: number;
    dayOfWeek: number;
  };
}

export class TrafficAnalyticsProcessor {
  private config: TrafficAnalyticsConfig;
  private dataBuffer: TrafficData[] = [];
  private processedMetrics: Map<string, TrafficMetrics> = new Map();
  private patternsCache: Map<string, TrafficPatterns> = new Map();
  private congestionCache: Map<string, CongestionAnalysis> = new Map();

  constructor(config: Partial<TrafficAnalyticsConfig> = {}) {
    this.config = {
      enableRealTimeProcessing: true,
      batchSize: 1000,
      processingInterval: 60000, // 1 minute
      enableHistoricalAnalysis: true,
      enablePredictiveAnalytics: true,
      enableAnomalyDetection: true,
      enableTrendAnalysis: true,
      enableCorrelationAnalysis: true,
      enablePatternRecognition: true,
      ...config
    };
  }

  /**
   * Process traffic data and generate analytics
   */
  async processData(data: TrafficData[]): Promise<AnalyticsResult> {
    try {
      logger.info(`Processing ${data.length} traffic data points...`);

      // Buffer data for batch processing
      this.dataBuffer.push(...data);

      if (this.dataBuffer.length >= this.config.batchSize) {
        await this.processBatch();
      }

      // Generate comprehensive analytics
      const result = await this.generateAnalytics(data);

      logger.info('Traffic analytics processing completed');
      return result;
    } catch (error) {
      logger.error('Error in traffic analytics processing:', error);
      throw error;
    }
  }

  /**
   * Process data in batches
   */
  private async processBatch(): Promise<void> {
    const batch = this.dataBuffer.splice(0, this.config.batchSize);

    // Process metrics for each intersection
    const intersections = [...new Set(batch.map(d => d.intersectionId))];

    for (const intersectionId of intersections) {
      const intersectionData = batch.filter(d => d.intersectionId === intersectionId);
      const metrics = await this.calculateMetrics(intersectionId, intersectionData);
      this.processedMetrics.set(intersectionId, metrics);

      if (this.config.enablePatternRecognition) {
        const patterns = await this.analyzePatterns(intersectionId, intersectionData);
        this.patternsCache.set(intersectionId, patterns);
      }

      if (this.config.enableCorrelationAnalysis) {
        const congestion = await this.analyzeCongestion(intersectionId, intersectionData);
        this.congestionCache.set(intersectionId, congestion);
      }
    }
  }

  /**
   * Calculate comprehensive traffic metrics
   */
  private async calculateMetrics(intersectionId: string, data: TrafficData[]): Promise<TrafficMetrics> {
    const sortedData = data.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const current = sortedData[sortedData.length - 1];
    const historical = sortedData.slice(0, -1);

    // Volume metrics
    const volumes = historical.map(d => d.vehicleCount);
    const volumeMetrics = {
      current: current.vehicleCount,
      average: this.calculateAverage(volumes),
      peak: Math.max(...volumes),
      trend: this.calculateTrend(volumes),
      prediction: await this.predictVolume(intersectionId, historical)
    };

    // Speed metrics
    const speeds = historical.map(d => d.averageSpeed);
    const speedMetrics = {
      current: current.averageSpeed,
      average: this.calculateAverage(speeds),
      min: Math.min(...speeds),
      max: Math.max(...speeds),
      trend: this.calculateTrend(speeds)
    };

    // Congestion metrics
    const congestionLevels = historical.map(d => this.encodeCongestionLevel(d.congestionLevel));
    const congestionMetrics = {
      level: current.congestionLevel,
      index: this.calculateCongestionIndex(current),
      duration: this.calculateCongestionDuration(sortedData),
      frequency: this.calculateCongestionFrequency(sortedData),
      prediction: await this.predictCongestion(intersectionId, historical)
    };

    // Flow metrics
    const flowMetrics = {
      current: current.flow,
      capacity: this.calculateCapacity(current),
      efficiency: this.calculateEfficiency(current),
      bottlenecks: await this.identifyBottlenecks(intersectionId, sortedData)
    };

    // Incident metrics (placeholder - would integrate with incident data)
    const incidentMetrics = {
      count: 0, // Would be calculated from incident data
      types: {},
      responseTime: 0,
      resolutionRate: 0
    };

    // Environmental metrics
    const environmentalMetrics = {
      emissions: this.calculateEmissions(current),
      airQuality: current.weatherImpact, // Simplified
      noise: this.calculateNoise(current)
    };

    return {
      volume: volumeMetrics,
      speed: speedMetrics,
      congestion: congestionMetrics,
      flow: flowMetrics,
      incidents: incidentMetrics,
      environmental: environmentalMetrics
    };
  }

  /**
   * Analyze traffic patterns
   */
  private async analyzePatterns(intersectionId: string, data: TrafficData[]): Promise<TrafficPatterns> {
    const dailyPatterns = this.analyzeDailyPatterns(data);
    const weeklyPatterns = this.analyzeWeeklyPatterns(data);
    const seasonalPatterns = this.analyzeSeasonalPatterns(data);
    const specialPatterns = this.analyzeSpecialEventPatterns(data);

    return {
      daily: dailyPatterns,
      weekly: weeklyPatterns,
      seasonal: seasonalPatterns,
      special: specialPatterns
    };
  }

  /**
   * Analyze congestion patterns
   */
  private async analyzeCongestion(intersectionId: string, data: TrafficData[]): Promise<CongestionAnalysis> {
    const hotspots = await this.identifyCongestionHotspots(data);
    const trends = this.analyzeCongestionTrends(data);
    const correlations = this.calculateCongestionCorrelations(data);

    return {
      hotspots,
      trends,
      correlations
    };
  }

  /**
   * Generate comprehensive analytics result
   */
  private async generateAnalytics(data: TrafficData[]): Promise<AnalyticsResult> {
    const intersections = [...new Set(data.map(d => d.intersectionId))];
    const analyticsData: any[] = [];

    for (const intersectionId of intersections) {
      const metrics = this.processedMetrics.get(intersectionId);
      const patterns = this.patternsCache.get(intersectionId);
      const congestion = this.congestionCache.get(intersectionId);

      if (metrics) {
        analyticsData.push({
          intersectionId,
          timestamp: new Date(),
          metrics,
          patterns,
          congestion,
          summary: this.generateSummary(metrics, patterns, congestion)
        });
      }
    }

    return {
      id: `traffic_analytics_${Date.now()}`,
      queryId: 'traffic_overview',
      timestamp: new Date(),
      data: analyticsData,
      metadata: {
        totalRecords: analyticsData.length,
        dataSize: JSON.stringify(analyticsData).length,
        cacheHit: false,
        executionTime: Date.now()
      },
      aggregations: this.calculateAggregations(analyticsData)
    };
  }

  /**
   * Helper methods for calculations
   */
  private calculateAverage(values: number[]): number {
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  private calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.reduce((sum, xi) => sum + xi * xi, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    return slope;
  }

  private encodeCongestionLevel(level: string): number {
    const levels = { none: 0, low: 1, medium: 2, high: 3, severe: 4, critical: 5 };
    return levels[level as keyof typeof levels] || 0;
  }

  private calculateCongestionIndex(data: TrafficData): number {
    // Simplified congestion index calculation
    const speedFactor = Math.max(0, 1 - data.averageSpeed / 60); // Assuming 60 km/h is free flow
    const volumeFactor = Math.min(1, data.vehicleCount / 2000); // Assuming 2000 is max capacity
    return (speedFactor + volumeFactor) / 2;
  }

  private calculateCongestionDuration(data: TrafficData[]): number {
    let totalDuration = 0;
    let inCongestion = false;
    let startTime: Date | null = null;

    data.forEach(d => {
      const isCongested = ['high', 'severe', 'critical'].includes(d.congestionLevel);

      if (isCongested && !inCongestion) {
        inCongestion = true;
        startTime = d.timestamp;
      } else if (!isCongested && inCongestion) {
        inCongestion = false;
        if (startTime) {
          totalDuration += d.timestamp.getTime() - startTime.getTime();
        }
        startTime = null;
      }
    });

    return totalDuration / (1000 * 60); // Convert to minutes
  }

  private calculateCongestionFrequency(data: TrafficData[]): number {
    const congestedPeriods = data.filter(d => ['high', 'severe', 'critical'].includes(d.congestionLevel)).length;
    return congestedPeriods / data.length;
  }

  private calculateCapacity(data: TrafficData): number {
    // Simplified capacity calculation based on intersection type and lanes
    const baseCapacity = 1800; // vehicles per hour per lane
    return baseCapacity * (data.laneData?.length || 4);
  }

  private calculateEfficiency(data: TrafficData): number {
    const capacity = this.calculateCapacity(data);
    return Math.min(1, data.flow / capacity);
  }

  private async identifyBottlenecks(intersectionId: string, data: TrafficData[]): Promise<string[]> {
    // Simplified bottleneck identification
    const bottlenecks: string[] = [];

    if (data.some(d => d.congestionLevel === 'severe')) {
      bottlenecks.push('Severe congestion detected');
    }

    if (data.some(d => d.queueLength > 100)) {
      bottlenecks.push('Long queues at intersection');
    }

    if (data.some(d => d.averageSpeed < 10)) {
      bottlenecks.push('Very low traffic speeds');
    }

    return bottlenecks;
  }

  private calculateEmissions(data: TrafficData): number {
    // Simplified emission calculation
    const dieselFactor = 2.68; // kg CO2 per liter
    const fuelConsumption = data.vehicleCount * 0.05; // liters per vehicle (rough estimate)
    return fuelConsumption * dieselFactor;
  }

  private calculateNoise(data: TrafficData): number {
    // Simplified noise calculation in dB
    const baseNoise = 50; // dB for light traffic
    const volumeFactor = Math.log10(data.vehicleCount + 1) * 10;
    return baseNoise + volumeFactor;
  }

  private async predictVolume(intersectionId: string, historical: TrafficData[]): Promise<number> {
    // Simplified prediction - would use ML model
    if (historical.length < 5) return historical[historical.length - 1]?.vehicleCount || 0;

    const recent = historical.slice(-5);
    const avgVolume = recent.reduce((sum, d) => sum + d.vehicleCount, 0) / recent.length;
    const trend = this.calculateTrend(recent.map(d => d.vehicleCount));

    return Math.max(0, avgVolume + trend * 5); // 5-step ahead prediction
  }

  private async predictCongestion(intersectionId: string, historical: TrafficData[]): Promise<string> {
    // Simplified congestion prediction
    const recentCongestion = historical.slice(-10).map(d => d.congestionLevel);
    const severeCount = recentCongestion.filter(level => ['high', 'severe', 'critical'].includes(level)).length;

    if (severeCount > 7) return 'severe';
    if (severeCount > 4) return 'high';
    if (severeCount > 2) return 'medium';
    return 'low';
  }

  private analyzeDailyPatterns(data: TrafficData[]): TrafficPatterns['daily'] {
    const hourlyData: Record<number, number[]> = {};

    data.forEach(d => {
      const hour = d.hourOfDay;
      if (!hourlyData[hour]) hourlyData[hour] = [];
      hourlyData[hour].push(d.vehicleCount);
    });

    const patterns: Record<string, number> = {};
    const peakHours: number[] = [];
    const lowHours: number[] = [];

    Object.entries(hourlyData).forEach(([hour, volumes]) => {
      const avgVolume = volumes.reduce((a, b) => a + b, 0) / volumes.length;
      patterns[`hour_${hour}`] = avgVolume;

      if (avgVolume > 1000) peakHours.push(parseInt(hour));
      if (avgVolume < 200) lowHours.push(parseInt(hour));
    });

    return {
      peakHours,
      lowHours,
      patterns
    };
  }

  private analyzeWeeklyPatterns(data: TrafficData[]): TrafficPatterns['weekly'] {
    const weekdayData: Record<number, number[]> = {};
    const weekendData: Record<number, number[]> = {};

    data.forEach(d => {
      const day = d.dayOfWeek;
      const volumes = d.vehicleCount;

      if (day >= 1 && day <= 5) { // Monday to Friday
        if (!weekdayData[day]) weekdayData[day] = [];
        weekdayData[day].push(volumes);
      } else { // Saturday and Sunday
        if (!weekendData[day]) weekendData[day] = [];
        weekendData[day].push(volumes);
      }
    });

    const weekdayPatterns: Record<string, number> = {};
    const weekendPatterns: Record<string, number> = {};

    Object.entries(weekdayData).forEach(([day, volumes]) => {
      weekdayPatterns[`day_${day}`] = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    });

    Object.entries(weekendData).forEach(([day, volumes]) => {
      weekendPatterns[`day_${day}`] = volumes.reduce((a, b) => a + b, 0) / volumes.length;
    });

    return {
      weekdayPatterns,
      weekendPatterns
    };
  }

  private analyzeSeasonalPatterns(data: TrafficData[]): TrafficPatterns['seasonal'] {
    // Simplified seasonal analysis
    const monthlyTrends: Record<string, number> = {};
    const seasonalFactors: Record<string, number> = {};

    // Group by month (simplified - would need proper date handling)
    for (let month = 0; month < 12; month++) {
      const monthData = data.filter(d => d.timestamp.getMonth() === month);
      if (monthData.length > 0) {
        const avgVolume = monthData.reduce((sum, d) => sum + d.vehicleCount, 0) / monthData.length;
        monthlyTrends[`month_${month}`] = avgVolume;
        seasonalFactors[`month_${month}`] = avgVolume / 500; // Normalize to baseline
      }
    }

    return {
      monthlyTrends,
      seasonalFactors
    };
  }

  private analyzeSpecialEventPatterns(data: TrafficData[]): TrafficPatterns['special'] {
    // Simplified special event analysis
    const events: Record<string, number> = {};
    const holidays: Record<string, number> = {};
    const weather: Record<string, number> = {};

    // This would be enhanced with actual event data
    data.forEach(d => {
      if (d.eventType) {
        if (!events[d.eventType]) events[d.eventType] = 0;
        events[d.eventType] += d.vehicleCount;
      }

      // Weather impact patterns
      const weatherKey = d.weatherCondition || 'normal';
      if (!weather[weatherKey]) weather[weatherKey] = 0;
      weather[weatherKey] += d.vehicleCount;
    });

    return {
      events,
      holidays,
      weather
    };
  }

  private async identifyCongestionHotspots(data: TrafficData[]): Promise<CongestionAnalysis['hotspots']> {
    // Simplified hotspot identification
    const hotspots: CongestionAnalysis['hotspots'] = [];

    // Group by location (simplified)
    const locationGroups: Record<string, TrafficData[]> = {};
    data.forEach(d => {
      const key = `${d.intersectionId}`;
      if (!locationGroups[key]) locationGroups[key] = [];
      locationGroups[key].push(d);
    });

    Object.entries(locationGroups).forEach(([location, locationData]) => {
      const severeCongestion = locationData.filter(d => ['severe', 'critical'].includes(d.congestionLevel));
      if (severeCongestion.length > locationData.length * 0.1) { // 10% threshold
        hotspots.push({
          location: {
            latitude: locationData[0].location?.latitude || 0,
            longitude: locationData[0].location?.longitude || 0
          },
          severity: 'high',
          duration: this.calculateCongestionDuration(locationData),
          frequency: severeCongestion.length / locationData.length,
          impact: {
            delay: severeCongestion.reduce((sum, d) => sum + (60 - d.averageSpeed), 0), // Rough delay calculation
            emissions: severeCongestion.reduce((sum, d) => sum + this.calculateEmissions(d), 0),
            cost: severeCongestion.length * 100 // Rough cost estimate
          },
          recommendations: [
            'Consider signal timing optimization',
            'Evaluate lane configuration',
            'Monitor during peak hours'
          ]
        });
      }
    });

    return hotspots;
  }

  private analyzeCongestionTrends(data: TrafficData[]): CongestionAnalysis['trends'] {
    const congestionLevels = data.map(d => this.encodeCongestionLevel(d.congestionLevel));
    const trend = this.calculateTrend(congestionLevels);

    return {
      increasing: trend > 0.01,
      rate: trend,
      predictions: {
        '1hour': congestionLevels[congestionLevels.length - 1] + trend,
        '6hours': congestionLevels[congestionLevels.length - 1] + trend * 6,
        '24hours': congestionLevels[congestionLevels.length - 1] + trend * 24
      }
    };
  }

  private calculateCongestionCorrelations(data: TrafficData[]): CongestionAnalysis['correlations'] {
    const congestionLevels = data.map(d => this.encodeCongestionLevel(d.congestionLevel));

    return {
      weather: this.calculateCorrelation(congestionLevels, data.map(d => d.weatherImpact)),
      events: this.calculateCorrelation(congestionLevels, data.map(d => d.eventImpact)),
      construction: 0.3, // Placeholder
      timeOfDay: this.calculateCorrelation(congestionLevels, data.map(d => d.hourOfDay / 24)),
      dayOfWeek: this.calculateCorrelation(congestionLevels, data.map(d => d.dayOfWeek / 7))
    };
  }

  private calculateCorrelation(x: number[], y: number[]): number {
    const n = Math.min(x.length, y.length);
    const sumX = x.slice(0, n).reduce((a, b) => a + b, 0);
    const sumY = y.slice(0, n).reduce((a, b) => a + b, 0);
    const sumXY = x.slice(0, n).reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumXX = x.slice(0, n).reduce((sum, xi) => sum + xi * xi, 0);
    const sumYY = y.slice(0, n).reduce((sum, yi) => sum + yi * yi, 0);

    const numerator = n * sumXY - sumX * sumY;
    const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));

    return denominator === 0 ? 0 : numerator / denominator;
  }

  private generateSummary(metrics: TrafficMetrics, patterns?: TrafficPatterns, congestion?: CongestionAnalysis): any {
    return {
      status: metrics.congestion.level,
      efficiency: metrics.flow.efficiency,
      bottlenecks: metrics.flow.bottlenecks.length,
      recommendations: this.generateRecommendations(metrics, patterns, congestion)
    };
  }

  private generateRecommendations(metrics: TrafficMetrics, patterns?: TrafficPatterns, congestion?: CongestionAnalysis): string[] {
    const recommendations: string[] = [];

    if (metrics.congestion.index > 0.7) {
      recommendations.push('Implement congestion pricing during peak hours');
    }

    if (metrics.flow.efficiency < 0.6) {
      recommendations.push('Optimize signal timing patterns');
    }

    if (metrics.volume.trend > 10) {
      recommendations.push('Plan for increased traffic capacity');
    }

    if (congestion?.hotspots && congestion.hotspots.length > 0) {
      recommendations.push('Address congestion hotspots with infrastructure improvements');
    }

    return recommendations;
  }

  private calculateAggregations(data: any[]): any {
    if (data.length === 0) return {};

    const totals = {
      totalVolume: data.reduce((sum, d) => sum + d.metrics.volume.current, 0),
      avgEfficiency: data.reduce((sum, d) => sum + d.metrics.flow.efficiency, 0) / data.length,
      totalEmissions: data.reduce((sum, d) => sum + d.metrics.environmental.emissions, 0),
      congestionCount: data.filter(d => ['high', 'severe', 'critical'].includes(d.metrics.congestion.level)).length
    };

    return {
      ...totals,
      avgVolume: totals.totalVolume / data.length,
      congestionRate: totals.congestionCount / data.length
    };
  }

  /**
   * Get cached metrics for an intersection
   */
  getMetrics(intersectionId: string): TrafficMetrics | null {
    return this.processedMetrics.get(intersectionId) || null;
  }

  /**
   * Get cached patterns for an intersection
   */
  getPatterns(intersectionId: string): TrafficPatterns | null {
    return this.patternsCache.get(intersectionId) || null;
  }

  /**
   * Get cached congestion analysis for an intersection
   */
  getCongestionAnalysis(intersectionId: string): CongestionAnalysis | null {
    return this.congestionCache.get(intersectionId) || null;
  }

  /**
   * Clear all caches
   */
  clearCache(): void {
    this.processedMetrics.clear();
    this.patternsCache.clear();
    this.congestionCache.clear();
    this.dataBuffer = [];
  }

  /**
   * Get processor configuration
   */
  getConfig(): TrafficAnalyticsConfig {
    return { ...this.config };
  }

  /**
   * Update processor configuration
   */
  updateConfig(newConfig: Partial<TrafficAnalyticsConfig>): void {
    this.config = { ...this.config, ...newConfig };
    logger.info('Traffic analytics processor configuration updated');
  }
}
