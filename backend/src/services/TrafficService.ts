// Traffic Service - Core business logic for traffic management
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, LessThan } from 'typeorm';
import { TrafficData } from '../models/TrafficData';
import { Intersection } from '../models/Intersection';
import { TrafficPrediction } from '../models/TrafficPrediction';
import { TrafficIncident } from '../models/TrafficIncident';
import { WeatherData } from '../models/WeatherData';
import { CacheService } from './CacheService';
import { AIService } from './AIService';
import { IoTService } from './IoTService';
import { NotificationService } from './NotificationService';
import { EventEmitter2 } from '@nestjs/event-emitter';

export interface TrafficQuery {
  intersectionIds?: string[];
  timeRange?: {
    start: Date;
    end: Date;
  };
  congestionLevels?: string[];
  vehicleTypes?: string[];
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface TrafficStats {
  totalVehicles: number;
  averageSpeed: number;
  averageCongestion: number;
  peakHour: {
    hour: number;
    vehicleCount: number;
  };
  busiestIntersection: {
    id: string;
    name: string;
    vehicleCount: number;
  };
  incidentCount: number;
  averageResponseTime: number;
}

export interface CongestionAnalysis {
  level: 'none' | 'low' | 'medium' | 'high' | 'severe';
  hotspots: Array<{
    intersectionId: string;
    severity: string;
    duration: number;
    impact: number;
  }>;
  trends: {
    direction: 'improving' | 'stable' | 'worsening';
    rate: number;
    forecast: Array<{
      timestamp: Date;
      level: string;
      confidence: number;
    }>;
  };
  recommendations: string[];
}

@Injectable()
export class TrafficService {
  private readonly logger = new Logger(TrafficService.name);
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly BATCH_SIZE = 1000;

  constructor(
    @InjectRepository(TrafficData)
    private trafficDataRepository: Repository<TrafficData>,
    @InjectRepository(Intersection)
    private intersectionRepository: Repository<Intersection>,
    @InjectRepository(TrafficPrediction)
    private predictionRepository: Repository<TrafficPrediction>,
    @InjectRepository(TrafficIncident)
    private incidentRepository: Repository<TrafficIncident>,
    @InjectRepository(WeatherData)
    private weatherRepository: Repository<WeatherData>,
    private cacheService: CacheService,
    private aiService: AIService,
    private iotService: IoTService,
    private notificationService: NotificationService,
    private eventEmitter: EventEmitter2,
  ) {}

  /**
   * Get real-time traffic data
   */
  async getTrafficData(query: TrafficQuery = {}): Promise<TrafficData[]> {
    const cacheKey = `traffic_data_${JSON.stringify(query)}`;

    // Try cache first
    const cachedData = await this.cacheService.get<TrafficData[]>(cacheKey);
    if (cachedData) {
      return cachedData;
    }

    try {
      const qb = this.trafficDataRepository.createQueryBuilder('td')
        .leftJoinAndSelect('td.intersection', 'intersection')
        .leftJoinAndSelect('td.weatherData', 'weather');

      // Apply filters
      if (query.intersectionIds?.length) {
        qb.andWhere('td.intersectionId IN (:...intersectionIds)', {
          intersectionIds: query.intersectionIds
        });
      }

      if (query.timeRange) {
        qb.andWhere('td.timestamp BETWEEN :start AND :end', {
          start: query.timeRange.start,
          end: query.timeRange.end
        });
      }

      if (query.congestionLevels?.length) {
        qb.andWhere('td.congestionLevel IN (:...levels)', {
          levels: query.congestionLevels
        });
      }

      // Apply sorting
      const sortBy = query.sortBy || 'timestamp';
      const sortOrder = query.sortOrder || 'DESC';
      qb.orderBy(`td.${sortBy}`, sortOrder);

      // Apply pagination
      if (query.limit) {
        qb.limit(query.limit);
      }
      if (query.offset) {
        qb.offset(query.offset);
      }

      const data = await qb.getMany();

      // Cache the result
      await this.cacheService.set(cacheKey, data, this.CACHE_TTL);

      this.logger.debug(`Retrieved ${data.length} traffic data records`);
      return data;
    } catch (error) {
      this.logger.error('Error retrieving traffic data:', error);
      throw error;
    }
  }

  /**
   * Create new traffic data record
   */
  async createTrafficData(data: Partial<TrafficData>): Promise<TrafficData> {
    try {
      const trafficData = this.trafficDataRepository.create(data);
      const saved = await this.trafficDataRepository.save(trafficData);

      // Invalidate cache
      await this.invalidateTrafficCache();

      // Emit event for real-time updates
      this.eventEmitter.emit('traffic.data.created', saved);

      // Check for anomalies
      await this.checkForAnomalies(saved);

      this.logger.log(`Created traffic data record for intersection ${saved.intersectionId}`);
      return saved;
    } catch (error) {
      this.logger.error('Error creating traffic data:', error);
      throw error;
    }
  }

  /**
   * Bulk create traffic data
   */
  async bulkCreateTrafficData(data: Partial<TrafficData>[]): Promise<TrafficData[]> {
    try {
      const trafficData = this.trafficDataRepository.create(data);
      const saved = await this.trafficDataRepository.save(trafficData);

      // Process in batches for better performance
      for (let i = 0; i < saved.length; i += this.BATCH_SIZE) {
        const batch = saved.slice(i, i + this.BATCH_SIZE);

        // Emit events for real-time updates
        this.eventEmitter.emit('traffic.data.bulk_created', batch);

        // Check for anomalies in batch
        await Promise.all(batch.map(item => this.checkForAnomalies(item)));
      }

      // Invalidate cache
      await this.invalidateTrafficCache();

      this.logger.log(`Bulk created ${saved.length} traffic data records`);
      return saved;
    } catch (error) {
      this.logger.error('Error bulk creating traffic data:', error);
      throw error;
    }
  }

  /**
   * Get traffic statistics
   */
  async getTrafficStats(timeRange?: { start: Date; end: Date }): Promise<TrafficStats> {
    const cacheKey = `traffic_stats_${timeRange ? `${timeRange.start.getTime()}_${timeRange.end.getTime()}` : 'all'}`;

    const cachedStats = await this.cacheService.get<TrafficStats>(cacheKey);
    if (cachedStats) {
      return cachedStats;
    }

    try {
      const qb = this.trafficDataRepository.createQueryBuilder('td')
        .select([
          'COUNT(td.id) as totalVehicles',
          'AVG(td.averageSpeed) as averageSpeed',
          'AVG(CASE ' +
            'WHEN td.congestionLevel = \'severe\' THEN 1.0 ' +
            'WHEN td.congestionLevel = \'high\' THEN 0.8 ' +
            'WHEN td.congestionLevel = \'medium\' THEN 0.6 ' +
            'WHEN td.congestionLevel = \'low\' THEN 0.4 ' +
            'ELSE 0.2 END) as averageCongestion'
        ]);

      if (timeRange) {
        qb.where('td.timestamp BETWEEN :start AND :end', {
          start: timeRange.start,
          end: timeRange.end
        });
      }

      const stats = await qb.getRawOne();

      // Get peak hour
      const peakHourQuery = this.trafficDataRepository.createQueryBuilder('td')
        .select('EXTRACT(hour from td.timestamp) as hour, COUNT(*) as count')
        .groupBy('EXTRACT(hour from td.timestamp)')
        .orderBy('count', 'DESC')
        .limit(1);

      if (timeRange) {
        peakHourQuery.where('td.timestamp BETWEEN :start AND :end', {
          start: timeRange.start,
          end: timeRange.end
        });
      }

      const peakHour = await peakHourQuery.getRawOne();

      // Get busiest intersection
      const busiestQuery = this.trafficDataRepository.createQueryBuilder('td')
        .select('td.intersectionId, i.name, SUM(td.vehicleCount) as total')
        .leftJoin('td.intersection', 'i')
        .groupBy('td.intersectionId, i.name')
        .orderBy('total', 'DESC')
        .limit(1);

      if (timeRange) {
        busiestQuery.where('td.timestamp BETWEEN :start AND :end', {
          start: timeRange.start,
          end: timeRange.end
        });
      }

      const busiest = await busiestQuery.getRawOne();

      // Get incident statistics
      const incidentStats = await this.incidentRepository.createQueryBuilder('ti')
        .select([
          'COUNT(ti.id) as count',
          'AVG(EXTRACT(epoch FROM (ti.endTime - ti.startTime))) as avgResponseTime'
        ])
        .where(timeRange ? 'ti.startTime BETWEEN :start AND :end' : '1=1', timeRange)
        .getRawOne();

      const result: TrafficStats = {
        totalVehicles: parseInt(stats.totalVehicles) || 0,
        averageSpeed: parseFloat(stats.averageSpeed) || 0,
        averageCongestion: parseFloat(stats.averageCongestion) || 0,
        peakHour: {
          hour: parseInt(peakHour?.hour) || 0,
          vehicleCount: parseInt(peakHour?.count) || 0
        },
        busiestIntersection: {
          id: busiest?.intersectionId || '',
          name: busiest?.name || '',
          vehicleCount: parseInt(busiest?.total) || 0
        },
        incidentCount: parseInt(incidentStats.count) || 0,
        averageResponseTime: parseFloat(incidentStats.avgResponseTime) || 0
      };

      // Cache the result
      await this.cacheService.set(cacheKey, result, this.CACHE_TTL);

      return result;
    } catch (error) {
      this.logger.error('Error calculating traffic statistics:', error);
      throw error;
    }
  }

  /**
   * Analyze congestion patterns
   */
  async analyzeCongestion(timeRange?: { start: Date; end: Date }): Promise<CongestionAnalysis> {
    try {
      const data = await this.getTrafficData({
        timeRange,
        limit: 10000 // Analyze last 10000 records
      });

      // Calculate current congestion level
      const recentData = data.slice(-100); // Last 100 records
      const avgCongestion = recentData.reduce((sum, item) => {
        const levels = { none: 0, low: 1, medium: 2, high: 3, severe: 4 };
        return sum + (levels[item.congestionLevel as keyof typeof levels] || 0);
      }, 0) / recentData.length;

      const level = avgCongestion >= 3.5 ? 'severe' :
                   avgCongestion >= 2.5 ? 'high' :
                   avgCongestion >= 1.5 ? 'medium' :
                   avgCongestion >= 0.5 ? 'low' : 'none';

      // Identify hotspots
      const hotspots = await this.identifyHotspots(data);

      // Analyze trends
      const trends = await this.analyzeCongestionTrends(data);

      // Generate recommendations
      const recommendations = this.generateCongestionRecommendations(level, hotspots, trends);

      return {
        level: level as any,
        hotspots,
        trends,
        recommendations
      };
    } catch (error) {
      this.logger.error('Error analyzing congestion:', error);
      throw error;
    }
  }

  /**
   * Get traffic predictions
   */
  async getPredictions(intersectionId: string, horizon: number = 60): Promise<TrafficPrediction[]> {
    try {
      const predictions = await this.predictionRepository.find({
        where: {
          intersectionId,
          predictionHorizon: horizon
        },
        order: { timestamp: 'DESC' },
        take: 10
      });

      if (predictions.length === 0) {
        // Generate new predictions using AI service
        const newPredictions = await this.aiService.generatePredictions(intersectionId, horizon);
        await this.predictionRepository.save(newPredictions);
        return newPredictions;
      }

      return predictions;
    } catch (error) {
      this.logger.error('Error retrieving predictions:', error);
      throw error;
    }
  }

  /**
   * Report traffic incident
   */
  async reportIncident(incidentData: Partial<TrafficIncident>): Promise<TrafficIncident> {
    try {
      const incident = this.incidentRepository.create(incidentData);
      const saved = await this.incidentRepository.save(incident);

      // Send notifications
      await this.notificationService.sendIncidentAlert(saved);

      // Update traffic optimization
      await this.updateTrafficOptimization(saved);

      // Emit event
      this.eventEmitter.emit('traffic.incident.created', saved);

      this.logger.log(`Reported traffic incident: ${saved.id}`);
      return saved;
    } catch (error) {
      this.logger.error('Error reporting incident:', error);
      throw error;
    }
  }

  /**
   * Optimize traffic signals
   */
  async optimizeSignals(intersectionId: string): Promise<any> {
    try {
      // Get current traffic data
      const currentData = await this.getTrafficData({
        intersectionIds: [intersectionId],
        limit: 100
      });

      // Use AI service for optimization
      const optimization = await this.aiService.optimizeSignals(currentData);

      // Send commands to IoT devices
      await this.iotService.sendSignalCommands(intersectionId, optimization);

      // Log optimization
      this.logger.log(`Optimized signals for intersection ${intersectionId}`);

      return optimization;
    } catch (error) {
      this.logger.error('Error optimizing signals:', error);
      throw error;
    }
  }

  /**
   * Get route recommendations
   */
  async getRouteRecommendations(origin: string, destination: string, options?: any): Promise<any[]> {
    try {
      // Get traffic data along possible routes
      const routes = await this.aiService.calculateRoutes(origin, destination, options);

      // Enhance with real-time traffic data
      const enhancedRoutes = await Promise.all(
        routes.map(async (route) => {
          const trafficData = await this.getRouteTrafficData(route);
          return {
            ...route,
            trafficData,
            estimatedDuration: this.calculateRouteDuration(route, trafficData),
            environmentalImpact: this.calculateEnvironmentalImpact(route, trafficData)
          };
        })
      );

      return enhancedRoutes.sort((a, b) => a.estimatedDuration - b.estimatedDuration);
    } catch (error) {
      this.logger.error('Error getting route recommendations:', error);
      throw error;
    }
  }

  /**
   * Private helper methods
   */
  private async checkForAnomalies(data: TrafficData): Promise<void> {
    try {
      const isAnomaly = await this.aiService.detectAnomaly(data);

      if (isAnomaly) {
        this.logger.warn(`Traffic anomaly detected for intersection ${data.intersectionId}`);
        this.eventEmitter.emit('traffic.anomaly.detected', data);

        // Send alert
        await this.notificationService.sendAnomalyAlert(data);
      }
    } catch (error) {
      this.logger.error('Error checking for anomalies:', error);
    }
  }

  private async identifyHotspots(data: TrafficData[]): Promise<Array<{
    intersectionId: string;
    severity: string;
    duration: number;
    impact: number;
  }>> {
    const hotspots: Record<string, TrafficData[]> = {};

    // Group by intersection
    data.forEach(item => {
      if (!hotspots[item.intersectionId]) {
        hotspots[item.intersectionId] = [];
      }
      hotspots[item.intersectionId].push(item);
    });

    const result = [];

    for (const [intersectionId, intersectionData] of Object.entries(hotspots)) {
      const severeCongestion = intersectionData.filter(d =>
        ['high', 'severe'].includes(d.congestionLevel)
      );

      if (severeCongestion.length > intersectionData.length * 0.3) { // 30% threshold
        const duration = this.calculateCongestionDuration(intersectionData);
        const severity = severeCongestion.length > intersectionData.length * 0.5 ? 'high' : 'medium';

        result.push({
          intersectionId,
          severity,
          duration,
          impact: severeCongestion.reduce((sum, d) => sum + (60 - d.averageSpeed), 0) // Rough delay calculation
        });
      }
    }

    return result.sort((a, b) => b.impact - a.impact);
  }

  private async analyzeCongestionTrends(data: TrafficData[]): Promise<{
    direction: 'improving' | 'stable' | 'worsening';
    rate: number;
    forecast: Array<{ timestamp: Date; level: string; confidence: number }>;
  }> {
    // Simplified trend analysis
    const congestionLevels = data.map(d => {
      const levels = { none: 0, low: 1, medium: 2, high: 3, severe: 4 };
      return levels[d.congestionLevel as keyof typeof levels] || 0;
    });

    const trend = this.calculateTrend(congestionLevels);
    const direction = trend > 0.1 ? 'worsening' : trend < -0.1 ? 'improving' : 'stable';

    // Generate simple forecast
    const forecast = [];
    const lastLevel = congestionLevels[congestionLevels.length - 1];

    for (let i = 1; i <= 6; i++) { // 6-hour forecast
      const predictedLevel = Math.max(0, Math.min(4, lastLevel + trend * i));
      const levelNames = ['none', 'low', 'medium', 'high', 'severe'];

      forecast.push({
        timestamp: new Date(Date.now() + i * 60 * 60 * 1000),
        level: levelNames[Math.round(predictedLevel)],
        confidence: Math.max(0.5, 1 - Math.abs(trend) * i * 0.1)
      });
    }

    return {
      direction,
      rate: trend,
      forecast
    };
  }

  private generateCongestionRecommendations(
    level: string,
    hotspots: any[],
    trends: any
  ): string[] {
    const recommendations = [];

    if (level === 'severe') {
      recommendations.push('Implement immediate traffic diversion measures');
      recommendations.push('Activate emergency traffic management protocols');
    }

    if (hotspots.length > 0) {
      recommendations.push(`Address ${hotspots.length} congestion hotspots with signal optimization`);
    }

    if (trends.direction === 'worsening') {
      recommendations.push('Monitor traffic patterns and prepare contingency plans');
      recommendations.push('Consider long-term infrastructure improvements');
    }

    recommendations.push('Optimize signal timing based on real-time traffic data');
    recommendations.push('Promote public transportation and carpooling during peak hours');

    return recommendations;
  }

  private calculateCongestionDuration(data: TrafficData[]): number {
    // Simplified duration calculation
    const severeCongestion = data.filter(d => ['high', 'severe', 'critical'].includes(d.congestionLevel));
    return severeCongestion.length * 5; // Assume 5 minutes per severe reading
  }

  private calculateTrend(values: number[]): number {
    if (values.length < 2) return 0;

    const n = values.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;

    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += values[i];
      sumXY += i * values[i];
      sumXX += i * i;
    }

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    return slope;
  }

  private async invalidateTrafficCache(): Promise<void> {
    // Invalidate all traffic-related cache keys
    const keys = await this.cacheService.getKeys('traffic_*');
    await Promise.all(keys.map(key => this.cacheService.delete(key)));
  }

  private async getRouteTrafficData(route: any): Promise<any> {
    // Simplified route traffic data
    return {
      averageSpeed: 45,
      congestionLevel: 'medium',
      estimatedDelay: 300 // seconds
    };
  }

  private calculateRouteDuration(route: any, trafficData: any): number {
    const baseDuration = route.distance / 1000 / 50 * 3600; // Assume 50 km/h average
    const trafficMultiplier = trafficData.congestionLevel === 'high' ? 1.5 :
                             trafficData.congestionLevel === 'medium' ? 1.2 : 1.0;
    return baseDuration * trafficMultiplier;
  }

  private calculateEnvironmentalImpact(route: any, trafficData: any): any {
    const duration = this.calculateRouteDuration(route, trafficData);
    const fuelConsumption = (route.distance / 1000) * (trafficData.averageSpeed > 30 ? 0.08 : 0.12);
    const emissions = fuelConsumption * 2.31; // kg CO2 per liter

    return {
      fuelConsumption,
      emissions,
      duration
    };
  }

  private async updateTrafficOptimization(incident: TrafficIncident): Promise<void> {
    // Update AI models with incident data
    await this.aiService.updateModelWithIncident(incident);

    // Adjust signal timings if needed
    if (incident.severity === 'high' || incident.severity === 'critical') {
      await this.optimizeSignals(incident.intersectionId);
    }
  }
}
