import { TrafficData, TrafficDataPostgres, TrafficDataInflux } from '../models/TrafficData';
import { Incident } from '../models/Incident';
import { AnalyticsReport } from '../models/AnalyticsReport';
import { User } from '../models/User';
import logger from '../utils/logger';
import { redisClient } from '../config/redis';
import { kafkaClient } from '../config/kafka';
import { ReportGenerator } from '../utils/ReportGenerator';
import { DataAggregator } from '../utils/DataAggregator';
import { StatisticalAnalyzer } from '../utils/StatisticalAnalyzer';
import { TrendAnalyzer } from '../utils/TrendAnalyzer';
import { EnvironmentalAnalyzer } from '../utils/EnvironmentalAnalyzer';

export interface AnalyticsQuery {
  intersectionIds?: string[];
  dateRange: {
    start: Date;
    end: Date;
  };
  metrics: string[];
  granularity?: 'hour' | 'day' | 'week' | 'month';
  filters?: {
    congestionLevel?: string[];
    weatherCondition?: string[];
    incidentType?: string[];
    timeOfDay?: { start: number; end: number }; // hours 0-23
    dayOfWeek?: number[]; // 0-6
  };
}

export interface AnalyticsResult {
  summary: {
    totalRecords: number;
    dateRange: { start: Date; end: Date };
    intersectionsAnalyzed: number;
    dataQuality: number;
  };
  metrics: {
    vehicleCount: StatisticalMetrics;
    averageSpeed: StatisticalMetrics;
    congestionLevel: CongestionMetrics;
    travelTime: StatisticalMetrics;
    incidents: IncidentMetrics;
    environmental: EnvironmentalMetrics;
  };
  trends: TrendData[];
  anomalies: AnomalyData[];
  predictions: PredictionInsights[];
  recommendations: string[];
}

export interface StatisticalMetrics {
  mean: number;
  median: number;
  mode: number;
  standardDeviation: number;
  min: number;
  max: number;
  quartiles: [number, number, number];
  outliers: number[];
  trend: 'increasing' | 'decreasing' | 'stable';
  trendSlope: number;
}

export interface CongestionMetrics {
  distribution: Record<string, number>;
  averageLevel: number;
  peakHours: Array<{ hour: number; level: number }>;
  congestionDuration: {
    totalHours: number;
    averageEpisodeLength: number;
    longestEpisode: number;
  };
  congestionHotspots: Array<{
    intersectionId: string;
    congestionScore: number;
    frequency: number;
  }>;
}

export interface IncidentMetrics {
  totalIncidents: number;
  byType: Record<string, number>;
  bySeverity: Record<string, number>;
  responseTimes: {
    average: number;
    median: number;
    fastest: number;
    slowest: number;
  };
  resolutionRates: {
    resolved: number;
    pending: number;
    closed: number;
  };
  temporalPatterns: Array<{
    hour: number;
    incidentCount: number;
    averageSeverity: number;
  }>;
}

export interface EnvironmentalMetrics {
  airQuality: {
    averageAQI: number;
    pm25Trend: 'improving' | 'worsening' | 'stable';
    pollutionHotspots: Array<{ intersectionId: string; aqi: number }>;
  };
  energyConsumption: {
    totalKWh: number;
    averagePerVehicle: number;
    efficiencyTrend: number;
  };
  carbonEmissions: {
    totalKgCO2: number;
    averagePerKm: number;
    emissionTrend: number;
  };
  noiseLevels: {
    averageDb: number;
    peakNoiseHours: number[];
    noisePollutionIndex: number;
  };
}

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

export interface AnomalyData {
  timestamp: Date;
  intersectionId: string;
  metric: string;
  value: number;
  expectedValue: number;
  deviation: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  cause?: string;
  impact: string;
}

export interface PredictionInsights {
  metric: string;
  forecast: Array<{ timestamp: Date; value: number; confidence: number }>;
  accuracy: number;
  confidence: number;
  factors: string[];
}

export class AnalyticsService {
  private reportGenerator: ReportGenerator;
  private dataAggregator: DataAggregator;
  private statisticalAnalyzer: StatisticalAnalyzer;
  private trendAnalyzer: TrendAnalyzer;
  private environmentalAnalyzer: EnvironmentalAnalyzer;

  private analyticsCache = new Map<string, { data: AnalyticsResult; timestamp: Date }>();

  constructor() {
    this.reportGenerator = new ReportGenerator();
    this.dataAggregator = new DataAggregator();
    this.statisticalAnalyzer = new StatisticalAnalyzer();
    this.trendAnalyzer = new TrendAnalyzer();
    this.environmentalAnalyzer = new EnvironmentalAnalyzer();
  }

  /**
   * Generate comprehensive analytics for traffic data
   */
  async generateAnalytics(query: AnalyticsQuery): Promise<AnalyticsResult> {
    try {
      logger.info('Generating analytics report', {
        intersections: query.intersectionIds?.length || 'all',
        dateRange: query.dateRange,
        metrics: query.metrics
      });

      // Check cache first
      const cacheKey = this.generateCacheKey(query);
      const cached = this.analyticsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp.getTime() < 300000) { // 5 minutes
        return cached.data;
      }

      // Fetch data based on query
      const trafficData = await this.fetchTrafficData(query);
      const incidents = await this.fetchIncidents(query);

      // Generate analytics result
      const result: AnalyticsResult = {
        summary: await this.generateSummary(query, trafficData),
        metrics: await this.calculateMetrics(trafficData, incidents, query),
        trends: await this.analyzeTrends(trafficData, query),
        anomalies: await this.detectAnomalies(trafficData, query),
        predictions: await this.generatePredictions(trafficData, query),
        recommendations: await this.generateRecommendations(result)
      };

      // Cache result
      this.analyticsCache.set(cacheKey, { data: result, timestamp: new Date() });

      // Publish analytics result to Kafka
      await this.publishAnalyticsResult(result);

      return result;

    } catch (error) {
      logger.error('Error generating analytics:', error);
      throw new Error('Analytics generation failed');
    }
  }

  /**
   * Generate scheduled analytics reports
   */
  async generateScheduledReport(
    reportType: 'daily' | 'weekly' | 'monthly',
    intersectionIds?: string[]
  ): Promise<AnalyticsReport> {
    try {
      const dateRange = this.getDateRangeForReport(reportType);

      const query: AnalyticsQuery = {
        intersectionIds,
        dateRange,
        metrics: ['all'], // Include all metrics
        granularity: reportType === 'daily' ? 'hour' : reportType === 'weekly' ? 'day' : 'week'
      };

      const analytics = await this.generateAnalytics(query);

      // Generate report document
      const report = await this.reportGenerator.generateReport(
        reportType,
        analytics,
        dateRange
      );

      // Save report to database
      const savedReport = await AnalyticsReport.create({
        reportName: `${reportType.charAt(0).toUpperCase() + reportType.slice(1)} Traffic Report`,
        reportType,
        dateRangeStart: dateRange.start,
        dateRangeEnd: dateRange.end,
        parameters: query,
        data: analytics,
        charts: report.charts,
        insights: report.insights,
        generatedBy: null, // System generated
        generationTimeSeconds: report.generationTime,
        fileSizeBytes: report.fileSize,
        isPublic: false
      });

      // Publish report generation event
      await this.publishReportGenerated(savedReport);

      return savedReport;

    } catch (error) {
      logger.error(`Error generating ${reportType} report:`, error);
      throw new Error(`Scheduled report generation failed: ${reportType}`);
    }
  }

  /**
   * Get real-time analytics dashboard data
   */
  async getRealtimeDashboard(): Promise<{
    currentMetrics: any;
    alerts: any[];
    predictions: any[];
    systemHealth: any;
  }> {
    try {
      // Get last 1 hour of data
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const currentData = await TrafficData.find({
        timestamp: { $gte: oneHourAgo }
      }).sort({ timestamp: -1 }).limit(1000);

      const currentMetrics = await this.dataAggregator.aggregateRealtimeMetrics(currentData);

      const alerts = await this.generateRealtimeAlerts(currentData);

      const predictions = await this.getActivePredictions();

      const systemHealth = await this.getSystemHealthMetrics();

      return {
        currentMetrics,
        alerts,
        predictions,
        systemHealth
      };

    } catch (error) {
      logger.error('Error getting realtime dashboard:', error);
      throw new Error('Realtime dashboard data unavailable');
    }
  }

  /**
   * Analyze environmental impact of traffic
   */
  async analyzeEnvironmentalImpact(
    query: AnalyticsQuery
  ): Promise<{
    airQualityAnalysis: any;
    energyConsumptionAnalysis: any;
    carbonFootprintAnalysis: any;
    noisePollutionAnalysis: any;
    recommendations: string[];
  }> {
    try {
      const trafficData = await this.fetchTrafficData(query);

      const airQualityAnalysis = await this.environmentalAnalyzer.analyzeAirQuality(trafficData);
      const energyConsumptionAnalysis = await this.environmentalAnalyzer.analyzeEnergyConsumption(trafficData);
      const carbonFootprintAnalysis = await this.environmentalAnalyzer.analyzeCarbonFootprint(trafficData);
      const noisePollutionAnalysis = await this.environmentalAnalyzer.analyzeNoisePollution(trafficData);

      const recommendations = await this.environmentalAnalyzer.generateRecommendations({
        airQualityAnalysis,
        energyConsumptionAnalysis,
        carbonFootprintAnalysis,
        noisePollutionAnalysis
      });

      return {
        airQualityAnalysis,
        energyConsumptionAnalysis,
        carbonFootprintAnalysis,
        noisePollutionAnalysis,
        recommendations
      };

    } catch (error) {
      logger.error('Error analyzing environmental impact:', error);
      throw new Error('Environmental analysis failed');
    }
  }

  /**
   * Detect traffic anomalies
   */
  async detectAnomalies(query: AnalyticsQuery): Promise<AnomalyData[]> {
    try {
      const trafficData = await this.fetchTrafficData(query);

      if (trafficData.length < 50) {
        return []; // Need minimum data for anomaly detection
      }

      const anomalies: AnomalyData[] = [];

      // Group data by intersection
      const intersectionGroups = this.groupDataByIntersection(trafficData);

      for (const [intersectionId, data] of intersectionGroups) {
        // Detect vehicle count anomalies
        const vehicleAnomalies = await this.statisticalAnalyzer.detectOutliers(
          data.map(d => ({ value: d.vehicleCount, timestamp: d.timestamp })),
          'vehicle_count',
          intersectionId
        );

        // Detect speed anomalies
        const speedAnomalies = await this.statisticalAnalyzer.detectOutliers(
          data.map(d => ({ value: d.averageSpeed, timestamp: d.timestamp })),
          'average_speed',
          intersectionId
        );

        // Detect congestion anomalies
        const congestionAnomalies = await this.detectCongestionAnomalies(data, intersectionId);

        anomalies.push(...vehicleAnomalies, ...speedAnomalies, ...congestionAnomalies);
      }

      // Sort by severity and timestamp
      return anomalies
        .sort((a, b) => {
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
          return severityOrder[b.severity] - severityOrder[a.severity] ||
                 b.timestamp.getTime() - a.timestamp.getTime();
        })
        .slice(0, 100); // Limit results

    } catch (error) {
      logger.error('Error detecting anomalies:', error);
      return [];
    }
  }

  /**
   * Export analytics data
   */
  async exportAnalytics(
    query: AnalyticsQuery,
    format: 'json' | 'csv' | 'pdf' = 'json'
  ): Promise<{ data: any; filename: string; contentType: string }> {
    try {
      const analytics = await this.generateAnalytics(query);

      switch (format) {
        case 'json':
          return {
            data: analytics,
            filename: `traffic-analytics-${query.dateRange.start.toISOString().split('T')[0]}.json`,
            contentType: 'application/json'
          };

        case 'csv':
          const csvData = await this.convertAnalyticsToCSV(analytics);
          return {
            data: csvData,
            filename: `traffic-analytics-${query.dateRange.start.toISOString().split('T')[0]}.csv`,
            contentType: 'text/csv'
          };

        case 'pdf':
          const pdfData = await this.reportGenerator.generatePDFReport(analytics, query);
          return {
            data: pdfData,
            filename: `traffic-analytics-${query.dateRange.start.toISOString().split('T')[0]}.pdf`,
            contentType: 'application/pdf'
          };

        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

    } catch (error) {
      logger.error('Error exporting analytics:', error);
      throw new Error('Analytics export failed');
    }
  }

  // Private helper methods
  private async fetchTrafficData(query: AnalyticsQuery): Promise<TrafficData[]> {
    const filter: any = {
      timestamp: {
        $gte: query.dateRange.start,
        $lte: query.dateRange.end
      }
    };

    if (query.intersectionIds && query.intersectionIds.length > 0) {
      filter.intersectionId = { $in: query.intersectionIds };
    }

    if (query.filters?.congestionLevel) {
      filter.congestionLevel = { $in: query.filters.congestionLevel };
    }

    if (query.filters?.weatherCondition) {
      filter.weatherCondition = { $in: query.filters.weatherCondition };
    }

    return await TrafficData.find(filter).sort({ timestamp: 1 });
  }

  private async fetchIncidents(query: AnalyticsQuery): Promise<any[]> {
    const filter: any = {
      createdAt: {
        $gte: query.dateRange.start,
        $lte: query.dateRange.end
      }
    };

    if (query.intersectionIds && query.intersectionIds.length > 0) {
      filter.intersectionId = { $in: query.intersectionIds };
    }

    if (query.filters?.incidentType) {
      filter.incidentType = { $in: query.filters.incidentType };
    }

    return await Incident.find(filter).sort({ createdAt: 1 });
  }

  private async generateSummary(query: AnalyticsQuery, data: TrafficData[]): Promise<any> {
    return {
      totalRecords: data.length,
      dateRange: query.dateRange,
      intersectionsAnalyzed: new Set(data.map(d => d.intersectionId)).size,
      dataQuality: this.calculateDataQuality(data)
    };
  }

  private async calculateMetrics(
    trafficData: TrafficData[],
    incidents: any[],
    query: AnalyticsQuery
  ): Promise<any> {
    return {
      vehicleCount: await this.statisticalAnalyzer.calculateMetrics(
        trafficData.map(d => d.vehicleCount)
      ),
      averageSpeed: await this.statisticalAnalyzer.calculateMetrics(
        trafficData.map(d => d.averageSpeed)
      ),
      congestionLevel: await this.calculateCongestionMetrics(trafficData),
      travelTime: await this.statisticalAnalyzer.calculateMetrics(
        trafficData.map(d => d.travelTime)
      ),
      incidents: await this.calculateIncidentMetrics(incidents),
      environmental: await this.environmentalAnalyzer.calculateEnvironmentalMetrics(trafficData)
    };
  }

  private async analyzeTrends(trafficData: TrafficData[], query: AnalyticsQuery): Promise<TrendData[]> {
    return await this.trendAnalyzer.analyzeTrends(trafficData, query);
  }

  private async generatePredictions(trafficData: TrafficData[], query: AnalyticsQuery): Promise<PredictionInsights[]> {
    // Implementation would integrate with prediction service
    return [];
  }

  private async generateRecommendations(result: AnalyticsResult): Promise<string[]> {
    const recommendations: string[] = [];

    // Analyze metrics and generate recommendations
    if (result.metrics.congestionLevel.averageLevel > 70) {
      recommendations.push('Consider implementing dynamic traffic signal timing');
    }

    if (result.metrics.incidents.totalIncidents > 10) {
      recommendations.push('Investigate high incident areas for infrastructure improvements');
    }

    if (result.metrics.environmental.airQuality.averageAQI > 100) {
      recommendations.push('Implement low-emission zones in high-pollution areas');
    }

    return recommendations;
  }

  private async calculateCongestionMetrics(trafficData: TrafficData[]): Promise<CongestionMetrics> {
    const distribution = trafficData.reduce((acc, d) => {
      acc[d.congestionLevel] = (acc[d.congestionLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Implementation for other congestion metrics would go here
    return {
      distribution,
      averageLevel: 50, // Placeholder
      peakHours: [],
      congestionDuration: {
        totalHours: 0,
        averageEpisodeLength: 0,
        longestEpisode: 0
      },
      congestionHotspots: []
    };
  }

  private async calculateIncidentMetrics(incidents: any[]): Promise<IncidentMetrics> {
    const byType = incidents.reduce((acc, i) => {
      acc[i.incidentType] = (acc[i.incidentType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const bySeverity = incidents.reduce((acc, i) => {
      acc[i.severity] = (acc[i.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Implementation for other incident metrics would go here
    return {
      totalIncidents: incidents.length,
      byType,
      bySeverity,
      responseTimes: {
        average: 0,
        median: 0,
        fastest: 0,
        slowest: 0
      },
      resolutionRates: {
        resolved: 0,
        pending: 0,
        closed: 0
      },
      temporalPatterns: []
    };
  }

  private async detectCongestionAnomalies(data: TrafficData[], intersectionId: string): Promise<AnomalyData[]> {
    // Implementation for congestion anomaly detection
    return [];
  }

  private groupDataByIntersection(data: TrafficData[]): Map<string, TrafficData[]> {
    return data.reduce((groups, item) => {
      if (!groups.has(item.intersectionId)) {
        groups.set(item.intersectionId, []);
      }
      groups.get(item.intersectionId)!.push(item);
      return groups;
    }, new Map<string, TrafficData[]>());
  }

  private generateCacheKey(query: AnalyticsQuery): string {
    return JSON.stringify({
      intersections: query.intersectionIds?.sort(),
      dateRange: query.dateRange,
      metrics: query.metrics.sort(),
      filters: query.filters
    });
  }

  private getDateRangeForReport(type: 'daily' | 'weekly' | 'monthly'): { start: Date; end: Date } {
    const now = new Date();
    const end = new Date(now);

    switch (type) {
      case 'daily':
        end.setHours(23, 59, 59, 999);
        return {
          start: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          end
        };
      case 'weekly':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        weekStart.setHours(0, 0, 0, 0);
        return { start: weekStart, end };
      case 'monthly':
        return {
          start: new Date(now.getFullYear(), now.getMonth(), 1),
          end
        };
    }
  }

  private calculateDataQuality(data: TrafficData[]): number {
    if (data.length === 0) return 0;

    // Simple quality score based on completeness
    let completeRecords = 0;
    data.forEach(record => {
      if (record.vehicleCount !== undefined &&
          record.averageSpeed !== undefined &&
          record.congestionLevel) {
        completeRecords++;
      }
    });

    return Math.round((completeRecords / data.length) * 100);
  }

  private async generateRealtimeAlerts(data: TrafficData[]): Promise<any[]> {
    // Implementation for real-time alerts
    return [];
  }

  private async getActivePredictions(): Promise<any[]> {
    // Implementation for active predictions
    return [];
  }

  private async getSystemHealthMetrics(): Promise<any> {
    // Implementation for system health metrics
    return {};
  }

  private async publishAnalyticsResult(result: AnalyticsResult): Promise<void> {
    try {
      await kafkaClient.sendMessage('analytics-results', {
        key: `analytics-${Date.now()}`,
        value: JSON.stringify(result.summary)
      });
    } catch (error) {
      logger.error('Error publishing analytics result:', error);
    }
  }

  private async publishReportGenerated(report: AnalyticsReport): Promise<void> {
    try {
      await kafkaClient.sendMessage('report-generated', {
        key: report.id,
        value: JSON.stringify({
          reportId: report.id,
          reportType: report.reportType,
          generatedAt: report.createdAt
        })
      });
    } catch (error) {
      logger.error('Error publishing report generation event:', error);
    }
  }

  private async convertAnalyticsToCSV(analytics: AnalyticsResult): Promise<string> {
    // Implementation for CSV conversion
    return '';
  }
}

export default AnalyticsService;
