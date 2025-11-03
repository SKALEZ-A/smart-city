import { TrafficDataPoint, StreamAnalytics, StreamFilter } from '../types/stream.types';
import { EventEmitter } from 'events';

export interface AnalyticsConfig {
  windowSize: number; // in milliseconds
  updateInterval: number; // in milliseconds
  metrics: string[];
  alerts: Array<{
    metric: string;
    condition: string;
    threshold: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }>;
}

export class StreamAnalytics extends EventEmitter {
  private dataWindow: TrafficDataPoint[] = [];
  private analytics: StreamAnalytics;
  private config: AnalyticsConfig;
  private updateTimer: NodeJS.Timeout | null = null;
  private lastUpdate: Date;

  constructor(config: Partial<AnalyticsConfig> = {}) {
    super();

    this.config = {
      windowSize: 60 * 60 * 1000, // 1 hour
      updateInterval: 30 * 1000, // 30 seconds
      metrics: ['throughput', 'dataQuality', 'performance', 'anomalies'],
      alerts: [],
      ...config,
    };

    this.lastUpdate = new Date();
    this.analytics = this.initializeAnalytics();

    this.startAnalyticsTimer();
  }

  /**
   * Add data point for analysis
   */
  addDataPoint(dataPoint: TrafficDataPoint): void {
    // Add to sliding window
    this.dataWindow.push(dataPoint);

    // Remove old data points outside the window
    const cutoffTime = Date.now() - this.config.windowSize;
    this.dataWindow = this.dataWindow.filter(dp => dp.timestamp.getTime() > cutoffTime);

    // Limit window size to prevent memory issues
    if (this.dataWindow.length > 10000) {
      this.dataWindow = this.dataWindow.slice(-5000);
    }

    // Update analytics incrementally
    this.updateIncrementalAnalytics(dataPoint);
  }

  /**
   * Get current analytics
   */
  getAnalytics(): StreamAnalytics {
    return { ...this.analytics };
  }

  /**
   * Get filtered analytics
   */
  getFilteredAnalytics(filter: StreamFilter): Partial<StreamAnalytics> {
    const filteredData = this.applyFilter(this.dataWindow, filter);
    return this.calculateAnalytics(filteredData);
  }

  /**
   * Get analytics for specific time range
   */
  getAnalyticsForTimeRange(startTime: Date, endTime: Date): StreamAnalytics {
    const filteredData = this.dataWindow.filter(
      dp => dp.timestamp >= startTime && dp.timestamp <= endTime
    );
    return this.calculateAnalytics(filteredData);
  }

  /**
   * Get analytics trends
   */
  getAnalyticsTrends(hours: number = 24): {
    throughput: Array<{ timestamp: Date; value: number }>;
    dataQuality: Array<{ timestamp: Date; value: number }>;
    anomalies: Array<{ timestamp: Date; count: number }>;
  } {
    const now = new Date();
    const startTime = new Date(now.getTime() - hours * 60 * 60 * 1000);

    const hourlyData = this.dataWindow.filter(dp => dp.timestamp >= startTime);

    // Group by hour
    const hourlyGroups = new Map<string, TrafficDataPoint[]>();
    hourlyData.forEach(dp => {
      const hourKey = `${dp.timestamp.getFullYear()}-${dp.timestamp.getMonth()}-${dp.timestamp.getDate()}-${dp.timestamp.getHours()}`;
      if (!hourlyGroups.has(hourKey)) {
        hourlyGroups.set(hourKey, []);
      }
      hourlyGroups.get(hourKey)!.push(dp);
    });

    const throughput: Array<{ timestamp: Date; value: number }> = [];
    const dataQuality: Array<{ timestamp: Date; value: number }> = [];
    const anomalies: Array<{ timestamp: Date; count: number }> = [];

    for (const [hourKey, dataPoints] of hourlyGroups) {
      const [year, month, date, hour] = hourKey.split('-').map(Number);
      const timestamp = new Date(year, month, date, hour);

      const hourAnalytics = this.calculateAnalytics(dataPoints);

      throughput.push({
        timestamp,
        value: hourAnalytics.throughput,
      });

      dataQuality.push({
        timestamp,
        value: hourAnalytics.dataQuality.completeness,
      });

      anomalies.push({
        timestamp,
        count: dataPoints.filter(dp => dp.analytics?.anomaly).length,
      });
    }

    return { throughput, dataQuality, anomalies };
  }

  /**
   * Detect anomalies in the data stream
   */
  detectAnomalies(): Array<{
    timestamp: Date;
    type: 'congestion' | 'speed' | 'volume' | 'pattern';
    severity: 'low' | 'medium' | 'high';
    description: string;
    dataPoint: TrafficDataPoint;
  }> {
    const anomalies = [];

    // Recent data points (last 30 minutes)
    const recentData = this.dataWindow.filter(
      dp => Date.now() - dp.timestamp.getTime() < 30 * 60 * 1000
    );

    // Statistical anomaly detection
    if (recentData.length > 10) {
      const congestionValues = recentData.map(dp => dp.congestion);
      const speedValues = recentData.map(dp => dp.speed);
      const volumeValues = recentData.map(dp => dp.volume);

      const congestionStats = this.calculateStats(congestionValues);
      const speedStats = this.calculateStats(speedValues);
      const volumeStats = this.calculateStats(volumeValues);

      // Check for congestion anomalies
      recentData.forEach(dp => {
        if (Math.abs(dp.congestion - congestionStats.mean) > 3 * congestionStats.stdDev) {
          anomalies.push({
            timestamp: dp.timestamp,
            type: 'congestion',
            severity: Math.abs(dp.congestion - congestionStats.mean) > 5 * congestionStats.stdDev ? 'high' : 'medium',
            description: `Unusual congestion level: ${dp.congestion}% (expected: ${congestionStats.mean.toFixed(1)}%)`,
            dataPoint: dp,
          });
        }
      });

      // Check for speed anomalies
      recentData.forEach(dp => {
        if (Math.abs(dp.speed - speedStats.mean) > 3 * speedStats.stdDev) {
          anomalies.push({
            timestamp: dp.timestamp,
            type: 'speed',
            severity: Math.abs(dp.speed - speedStats.mean) > 5 * speedStats.stdDev ? 'high' : 'medium',
            description: `Unusual speed: ${dp.speed} km/h (expected: ${speedStats.mean.toFixed(1)} km/h)`,
            dataPoint: dp,
          });
        }
      });

      // Check for volume anomalies
      recentData.forEach(dp => {
        if (Math.abs(dp.volume - volumeStats.mean) > 3 * volumeStats.stdDev) {
          anomalies.push({
            timestamp: dp.timestamp,
            type: 'volume',
            severity: Math.abs(dp.volume - volumeStats.mean) > 5 * volumeStats.stdDev ? 'high' : 'medium',
            description: `Unusual traffic volume: ${dp.volume} vehicles (expected: ${volumeStats.mean.toFixed(0)})`,
            dataPoint: dp,
          });
        }
      });
    }

    // Pattern-based anomaly detection
    const patternAnomalies = this.detectPatternAnomalies(recentData);
    anomalies.push(...patternAnomalies);

    return anomalies.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Generate insights from analytics
   */
  generateInsights(): Array<{
    type: 'trend' | 'anomaly' | 'prediction' | 'recommendation';
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high';
    data: any;
  }> {
    const insights = [];
    const analytics = this.getAnalytics();

    // Trend insights
    if (analytics.timeWindows.lastHour > analytics.timeWindows.last24Hours * 1.2) {
      insights.push({
        type: 'trend',
        title: 'Traffic Surge Detected',
        description: `Traffic volume increased by ${((analytics.timeWindows.lastHour / analytics.timeWindows.last24Hours - 1) * 100).toFixed(1)}% in the last hour`,
        severity: 'medium',
        data: {
          current: analytics.timeWindows.lastHour,
          baseline: analytics.timeWindows.last24Hours,
        },
      });
    }

    // Quality insights
    if (analytics.dataQuality.completeness < 0.8) {
      insights.push({
        type: 'anomaly',
        title: 'Data Quality Issues',
        description: `Data completeness is ${Math.round(analytics.dataQuality.completeness * 100)}%. Some sensors may be offline.`,
        severity: 'high',
        data: {
          completeness: analytics.dataQuality.completeness,
          accuracy: analytics.dataQuality.accuracy,
        },
      });
    }

    // Performance insights
    if (analytics.performanceMetrics.memoryUsage > 0.8) {
      insights.push({
        type: 'recommendation',
        title: 'High Memory Usage',
        description: 'Consider increasing memory allocation or optimizing data processing.',
        severity: 'medium',
        data: {
          memoryUsage: analytics.performanceMetrics.memoryUsage,
          cpuUsage: analytics.performanceMetrics.cpuUsage,
        },
      });
    }

    // Anomaly insights
    const anomalies = this.detectAnomalies();
    if (anomalies.length > 0) {
      const highSeverityAnomalies = anomalies.filter(a => a.severity === 'high');
      if (highSeverityAnomalies.length > 0) {
        insights.push({
          type: 'anomaly',
          title: 'Critical Anomalies Detected',
          description: `${highSeverityAnomalies.length} critical traffic anomalies detected in the last 30 minutes.`,
          severity: 'high',
          data: { anomalies: highSeverityAnomalies },
        });
      }
    }

    return insights;
  }

  /**
   * Export analytics data
   */
  exportAnalytics(format: 'json' | 'csv' | 'xml' = 'json'): string {
    const analytics = this.getAnalytics();
    const trends = this.getAnalyticsTrends();

    const exportData = {
      timestamp: new Date(),
      analytics,
      trends,
      insights: this.generateInsights(),
      anomalies: this.detectAnomalies(),
    };

    switch (format) {
      case 'json':
        return JSON.stringify(exportData, null, 2);

      case 'csv':
        // Convert to CSV format
        return this.convertToCSV(exportData);

      case 'xml':
        // Convert to XML format
        return this.convertToXML(exportData);

      default:
        return JSON.stringify(exportData, null, 2);
    }
  }

  // Private methods

  private initializeAnalytics(): StreamAnalytics {
    return {
      totalDataPoints: 0,
      totalBatches: 0,
      averageProcessingTime: 0,
      throughput: 0,
      errorRate: 0,
      dataQuality: {
        completeness: 1,
        accuracy: 1,
        timeliness: 1,
      },
      performanceMetrics: {
        cpuUsage: 0,
        memoryUsage: 0,
        diskUsage: 0,
      },
      timeWindows: {
        lastHour: 0,
        last24Hours: 0,
        last7Days: 0,
      },
    };
  }

  private updateIncrementalAnalytics(dataPoint: TrafficDataPoint): void {
    this.analytics.totalDataPoints++;

    // Update time windows
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    const oneDayAgo = now - 24 * 60 * 60 * 1000;
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;

    this.analytics.timeWindows.lastHour = this.dataWindow.filter(
      dp => dp.timestamp.getTime() > oneHourAgo
    ).length;

    this.analytics.timeWindows.last24Hours = this.dataWindow.filter(
      dp => dp.timestamp.getTime() > oneDayAgo
    ).length;

    this.analytics.timeWindows.last7Days = this.dataWindow.filter(
      dp => dp.timestamp.getTime() > sevenDaysAgo
    ).length;

    // Update data quality
    this.updateDataQuality();

    // Update performance metrics
    this.updatePerformanceMetrics();

    // Check alerts
    this.checkAlerts();
  }

  private updateDataQuality(): void {
    if (this.dataWindow.length === 0) return;

    const recentData = this.dataWindow.slice(-100); // Last 100 points

    // Completeness: percentage of data points with all required fields
    const completePoints = recentData.filter(dp =>
      dp.speed !== undefined &&
      dp.congestion !== undefined &&
      dp.volume !== undefined &&
      dp.coordinates?.lat !== undefined &&
      dp.coordinates?.lng !== undefined
    ).length;
    this.analytics.dataQuality.completeness = completePoints / recentData.length;

    // Accuracy: based on reasonable value ranges
    const accuratePoints = recentData.filter(dp =>
      dp.speed >= 0 && dp.speed <= 150 &&
      dp.congestion >= 0 && dp.congestion <= 100 &&
      dp.volume >= 0
    ).length;
    this.analytics.dataQuality.accuracy = accuratePoints / recentData.length;

    // Timeliness: percentage of recent data points
    const recentThreshold = Date.now() - 5 * 60 * 1000; // 5 minutes
    const timelyPoints = recentData.filter(dp =>
      dp.timestamp.getTime() > recentThreshold
    ).length;
    this.analytics.dataQuality.timeliness = timelyPoints / recentData.length;
  }

  private updatePerformanceMetrics(): void {
    // Simulate performance metrics (in real implementation, use actual system metrics)
    this.analytics.performanceMetrics.cpuUsage = Math.random() * 0.8;
    this.analytics.performanceMetrics.memoryUsage = process.memoryUsage().heapUsed / process.memoryUsage().heapTotal;
    this.analytics.performanceMetrics.diskUsage = Math.random() * 0.6;
  }

  private calculateAnalytics(data: TrafficDataPoint[]): Partial<StreamAnalytics> {
    if (data.length === 0) return {};

    const throughput = data.length / ((Date.now() - data[0].timestamp.getTime()) / 1000);

    const dataQuality = {
      completeness: data.filter(dp =>
        dp.speed !== undefined && dp.congestion !== undefined && dp.volume !== undefined
      ).length / data.length,
      accuracy: data.filter(dp =>
        dp.speed >= 0 && dp.speed <= 150 && dp.congestion >= 0 && dp.congestion <= 100
      ).length / data.length,
      timeliness: data.filter(dp =>
        Date.now() - dp.timestamp.getTime() < 10 * 60 * 1000 // Within 10 minutes
      ).length / data.length,
    };

    return {
      totalDataPoints: data.length,
      throughput,
      dataQuality,
    };
  }

  private applyFilter(data: TrafficDataPoint[], filter: StreamFilter): TrafficDataPoint[] {
    return data.filter(dp => {
      if (filter.zones && !filter.zones.includes(dp.zone)) return false;
      if (filter.timeRange &&
          (dp.timestamp < filter.timeRange.start || dp.timestamp > filter.timeRange.end)) return false;
      if (filter.congestionRange &&
          (dp.congestion < filter.congestionRange.min || dp.congestion > filter.congestionRange.max)) return false;
      if (filter.speedRange &&
          (dp.speed < filter.speedRange.min || dp.speed > filter.speedRange.max)) return false;
      if (filter.volumeRange &&
          (dp.volume < filter.volumeRange.min || dp.volume > filter.volumeRange.max)) return false;
      if (filter.weatherConditions && dp.weather &&
          !filter.weatherConditions.includes(dp.weather.condition)) return false;
      if (filter.excludeIncidents && dp.incidents && dp.incidents.length > 0) return false;
      if (filter.minQuality && dp.analytics &&
          dp.analytics.confidence < filter.minQuality) return false;

      return true;
    });
  }

  private calculateStats(values: number[]): { mean: number; stdDev: number; min: number; max: number } {
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);

    return {
      mean,
      stdDev,
      min: Math.min(...values),
      max: Math.max(...values),
    };
  }

  private detectPatternAnomalies(data: TrafficDataPoint[]): Array<{
    timestamp: Date;
    type: 'congestion' | 'speed' | 'volume' | 'pattern';
    severity: 'low' | 'medium' | 'high';
    description: string;
    dataPoint: TrafficDataPoint;
  }> {
    const anomalies = [];

    // Simple pattern recognition: sudden changes
    for (let i = 1; i < data.length; i++) {
      const current = data[i];
      const previous = data[i - 1];

      // Sudden congestion increase
      if (current.congestion - previous.congestion > 30) {
        anomalies.push({
          timestamp: current.timestamp,
          type: 'pattern',
          severity: 'medium',
          description: `Sudden congestion increase: +${(current.congestion - previous.congestion).toFixed(1)}%`,
          dataPoint: current,
        });
      }

      // Sudden speed decrease
      if (previous.speed - current.speed > 20) {
        anomalies.push({
          timestamp: current.timestamp,
          type: 'pattern',
          severity: 'medium',
          description: `Sudden speed decrease: -${(previous.speed - current.speed).toFixed(1)} km/h`,
          dataPoint: current,
        });
      }
    }

    return anomalies;
  }

  private checkAlerts(): void {
    // Check configured alerts
    this.config.alerts.forEach(alert => {
      const value = this.getMetricValue(alert.metric);

      if (this.evaluateCondition(value, alert.condition, alert.threshold)) {
        this.emit('alert', {
          ...alert,
          timestamp: new Date(),
          currentValue: value,
        });
      }
    });
  }

  private getMetricValue(metric: string): number {
    switch (metric) {
      case 'throughput':
        return this.analytics.throughput;
      case 'dataQuality':
        return this.analytics.dataQuality.completeness;
      case 'memoryUsage':
        return this.analytics.performanceMetrics.memoryUsage;
      case 'errorRate':
        return this.analytics.errorRate;
      default:
        return 0;
    }
  }

  private evaluateCondition(value: number, condition: string, threshold: number): boolean {
    switch (condition) {
      case 'greater_than':
        return value > threshold;
      case 'less_than':
        return value < threshold;
      case 'equals':
        return Math.abs(value - threshold) < 0.01;
      default:
        return false;
    }
  }

  private convertToCSV(data: any): string {
    // Simple CSV conversion (in real implementation, use a proper CSV library)
    const headers = ['timestamp', 'metric', 'value'];
    const rows = [];

    rows.push(headers.join(','));

    // Add some sample data
    rows.push(`${new Date().toISOString()},throughput,${data.analytics.throughput}`);
    rows.push(`${new Date().toISOString()},dataQuality,${data.analytics.dataQuality.completeness}`);

    return rows.join('\n');
  }

  private convertToXML(data: any): string {
    // Simple XML conversion
    return `<?xml version="1.0" encoding="UTF-8"?>
<analytics timestamp="${new Date().toISOString()}">
  <throughput>${data.analytics.throughput}</throughput>
  <dataQuality>${data.analytics.dataQuality.completeness}</dataQuality>
</analytics>`;
  }

  private startAnalyticsTimer(): void {
    this.updateTimer = setInterval(() => {
      this.emit('analyticsUpdate', this.getAnalytics());
    }, this.config.updateInterval);
  }

  private stopAnalyticsTimer(): void {
    if (this.updateTimer) {
      clearInterval(this.updateTimer);
      this.updateTimer = null;
    }
  }

  /**
   * Clean up resources
   */
  dispose(): void {
    this.stopAnalyticsTimer();
    this.dataWindow = [];
    this.removeAllListeners();
  }
}
