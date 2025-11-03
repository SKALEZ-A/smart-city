import { TrafficData } from '../models/TrafficData';
import { Incident } from '../models/Incident';
import { WeatherData } from '../models/WeatherData';
import logger from './logger';

export interface AggregatedData {
  timestamp: Date;
  intersectionId: string;
  vehicleCount: number;
  averageSpeed: number;
  congestionLevel: string;
  travelTime: number;
  weatherCondition: string;
  temperature: number;
  incidentCount: number;
  airQualityIndex: number;
  energyConsumption: number;
  carbonEmissions: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
  metadata?: any;
}

export interface AggregatedMetrics {
  totalVehicles: number;
  averageSpeed: number;
  averageCongestion: number;
  totalIncidents: number;
  averageTravelTime: number;
  peakHour: { hour: number; vehicleCount: number };
  busiestIntersection: { id: string; vehicleCount: number };
  weatherImpact: {
    condition: string;
    averageSpeed: number;
    vehicleCount: number;
  }[];
}

export interface GeographicAggregation {
  region: string;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  intersections: string[];
  metrics: AggregatedMetrics;
  hotspots: Array<{
    intersectionId: string;
    latitude: number;
    longitude: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    type: 'congestion' | 'incident' | 'speed' | 'environmental';
  }>;
}

export class DataAggregator {
  /**
   * Aggregate traffic data by time intervals
   */
  async aggregateByTime(
    data: TrafficData[],
    interval: '5min' | '15min' | '1hour' | '1day',
    intersectionId?: string
  ): Promise<AggregatedData[]> {
    try {
      // Filter data if intersection specified
      const filteredData = intersectionId
        ? data.filter(d => d.intersectionId === intersectionId)
        : data;

      if (filteredData.length === 0) {
        return [];
      }

      // Group data by time intervals
      const groupedData = new Map<string, TrafficData[]>();

      filteredData.forEach(record => {
        const intervalKey = this.getIntervalKey(record.timestamp, interval);
        if (!groupedData.has(intervalKey)) {
          groupedData.set(intervalKey, []);
        }
        groupedData.get(intervalKey)!.push(record);
      });

      // Aggregate each group
      const aggregatedData: AggregatedData[] = [];

      for (const [intervalKey, records] of groupedData) {
        const timestamp = this.parseIntervalKey(intervalKey, interval);

        // Calculate averages and aggregates
        const vehicleCount = records.reduce((sum, r) => sum + r.vehicleCount, 0) / records.length;
        const averageSpeed = records.reduce((sum, r) => sum + r.averageSpeed, 0) / records.length;
        const travelTime = records.reduce((sum, r) => sum + r.travelTime, 0) / records.length;
        const incidentCount = records.filter(r => r.incidentDetected).length;

        // Determine dominant congestion level
        const congestionLevels = records.map(r => r.congestionLevel);
        const congestionLevel = this.getDominantValue(congestionLevels);

        // Determine dominant weather condition
        const weatherConditions = records.map(r => r.weatherCondition);
        const weatherCondition = this.getDominantValue(weatherConditions);

        // Calculate average temperature
        const temperature = records.reduce((sum, r) => sum + r.temperature, 0) / records.length;

        // Calculate average air quality
        const airQualityIndex = records.reduce((sum, r) => sum + (r.airQualityData?.aqi || 50), 0) / records.length;

        // Calculate average energy consumption
        const energyConsumption = records.reduce((sum, r) => sum + (r.energyConsumption || 0), 0) / records.length;

        // Calculate average carbon emissions
        const carbonEmissions = records.reduce((sum, r) => sum + (r.carbonEmissions || 0), 0) / records.length;

        // Use the most common intersection ID for the group
        const intersectionIds = records.map(r => r.intersectionId);
        const dominantIntersectionId = this.getDominantValue(intersectionIds);

        aggregatedData.push({
          timestamp,
          intersectionId: dominantIntersectionId,
          vehicleCount: Math.round(vehicleCount),
          averageSpeed: Math.round(averageSpeed * 100) / 100,
          congestionLevel,
          travelTime: Math.round(travelTime),
          weatherCondition,
          temperature: Math.round(temperature * 100) / 100,
          incidentCount,
          airQualityIndex: Math.round(airQualityIndex),
          energyConsumption: Math.round(energyConsumption * 100) / 100,
          carbonEmissions: Math.round(carbonEmissions * 100) / 100
        });
      }

      return aggregatedData.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    } catch (error) {
      logger.error('Error aggregating data by time:', error);
      throw new Error('Time-based aggregation failed');
    }
  }

  /**
   * Aggregate data by geographic regions
   */
  async aggregateByRegion(
    data: TrafficData[],
    regions: Array<{
      name: string;
      bounds: { north: number; south: number; east: number; west: number };
    }>
  ): Promise<GeographicAggregation[]> {
    try {
      const aggregations: GeographicAggregation[] = [];

      for (const region of regions) {
        // Find intersections within region bounds
        const regionIntersections = data
          .filter(d => {
            // This would need actual coordinate data
            // For now, we'll use intersection IDs to determine regions
            return true; // Placeholder
          })
          .map(d => d.intersectionId)
          .filter((id, index, arr) => arr.indexOf(id) === index);

        if (regionIntersections.length === 0) continue;

        // Filter data for this region
        const regionData = data.filter(d => regionIntersections.includes(d.intersectionId));

        // Calculate aggregated metrics
        const metrics = await this.calculateAggregatedMetrics(regionData);

        // Identify hotspots
        const hotspots = await this.identifyHotspots(regionData);

        aggregations.push({
          region: region.name,
          bounds: region.bounds,
          intersections: regionIntersections,
          metrics,
          hotspots
        });
      }

      return aggregations;

    } catch (error) {
      logger.error('Error aggregating data by region:', error);
      throw new Error('Geographic aggregation failed');
    }
  }

  /**
   * Aggregate real-time dashboard metrics
   */
  async aggregateRealtimeMetrics(data: TrafficData[]): Promise<any> {
    try {
      if (data.length === 0) {
        return {
          currentVehicleCount: 0,
          averageSpeed: 0,
          congestionLevel: 'unknown',
          activeIntersections: 0,
          totalIncidents: 0,
          dataFreshness: null
        };
      }

      // Calculate current metrics
      const currentVehicleCount = data.reduce((sum, d) => sum + d.vehicleCount, 0) / data.length;
      const averageSpeed = data.reduce((sum, d) => sum + d.averageSpeed, 0) / data.length;

      // Determine overall congestion level
      const congestionLevels = data.map(d => d.congestionLevel);
      const congestionLevel = this.getDominantValue(congestionLevels);

      // Count active intersections
      const activeIntersections = new Set(data.map(d => d.intersectionId)).size;

      // Count incidents
      const totalIncidents = data.filter(d => d.incidentDetected).length;

      // Calculate data freshness (time since last update)
      const latestTimestamp = Math.max(...data.map(d => new Date(d.timestamp).getTime()));
      const dataFreshness = Date.now() - latestTimestamp;

      return {
        currentVehicleCount: Math.round(currentVehicleCount),
        averageSpeed: Math.round(averageSpeed * 100) / 100,
        congestionLevel,
        activeIntersections,
        totalIncidents,
        dataFreshness
      };

    } catch (error) {
      logger.error('Error aggregating realtime metrics:', error);
      throw new Error('Realtime metrics aggregation failed');
    }
  }

  /**
   * Create time series data for specific metrics
   */
  createTimeSeriesData(
    data: TrafficData[],
    metric: keyof TrafficData,
    interval: '5min' | '15min' | '1hour' = '15min'
  ): TimeSeriesData[] {
    try {
      const timeSeries: TimeSeriesData[] = [];
      const groupedData = new Map<string, number[]>();

      // Group data by time intervals
      data.forEach(record => {
        const intervalKey = this.getIntervalKey(record.timestamp, interval);
        if (!groupedData.has(intervalKey)) {
          groupedData.set(intervalKey, []);
        }

        const value = record[metric];
        if (typeof value === 'number') {
          groupedData.get(intervalKey)!.push(value);
        }
      });

      // Calculate averages for each interval
      for (const [intervalKey, values] of groupedData) {
        if (values.length > 0) {
          const average = values.reduce((sum, val) => sum + val, 0) / values.length;
          const timestamp = this.parseIntervalKey(intervalKey, interval);

          timeSeries.push({
            timestamp,
            value: Math.round(average * 100) / 100,
            metadata: {
              sampleCount: values.length,
              min: Math.min(...values),
              max: Math.max(...values)
            }
          });
        }
      }

      return timeSeries.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

    } catch (error) {
      logger.error('Error creating time series data:', error);
      return [];
    }
  }

  /**
   * Aggregate environmental impact data
   */
  async aggregateEnvironmentalData(data: TrafficData[]): Promise<{
    airQuality: TimeSeriesData[];
    energyConsumption: TimeSeriesData[];
    carbonEmissions: TimeSeriesData[];
    noiseLevels: TimeSeriesData[];
    summary: {
      averageAQI: number;
      totalEnergyConsumption: number;
      totalCarbonEmissions: number;
      averageNoiseLevel: number;
    };
  }> {
    try {
      const airQuality = this.createTimeSeriesData(data, 'airQualityData' as any)
        .map(d => ({
          ...d,
          value: d.metadata?.aqi || 50 // Extract AQI from air quality data
        }));

      const energyConsumption = this.createTimeSeriesData(data, 'energyConsumption' as any);
      const carbonEmissions = this.createTimeSeriesData(data, 'carbonEmissions' as any);
      const noiseLevels = this.createTimeSeriesData(data, 'noiseLevel' as any);

      // Calculate summary statistics
      const summary = {
        averageAQI: airQuality.length > 0
          ? airQuality.reduce((sum, d) => sum + d.value, 0) / airQuality.length
          : 0,
        totalEnergyConsumption: energyConsumption.reduce((sum, d) => sum + d.value, 0),
        totalCarbonEmissions: carbonEmissions.reduce((sum, d) => sum + d.value, 0),
        averageNoiseLevel: noiseLevels.length > 0
          ? noiseLevels.reduce((sum, d) => sum + d.value, 0) / noiseLevels.length
          : 0
      };

      return {
        airQuality,
        energyConsumption,
        carbonEmissions,
        noiseLevels,
        summary
      };

    } catch (error) {
      logger.error('Error aggregating environmental data:', error);
      throw new Error('Environmental data aggregation failed');
    }
  }

  /**
   * Aggregate incident data with temporal patterns
   */
  async aggregateIncidentData(
    incidents: Incident[],
    timeRange: { start: Date; end: Date }
  ): Promise<{
    temporalDistribution: Array<{ hour: number; count: number; severity: number }>;
    typeDistribution: Record<string, number>;
    severityDistribution: Record<string, number>;
    responseTimeAnalysis: {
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
  }> {
    try {
      // Temporal distribution
      const temporalDistribution = new Array(24).fill(0).map((_, hour) => ({
        hour,
        count: 0,
        severity: 0
      }));

      incidents.forEach(incident => {
        const hour = new Date(incident.createdAt).getHours();
        temporalDistribution[hour].count++;
        // Add severity scoring logic here
        temporalDistribution[hour].severity += this.getSeverityScore(incident.severity);
      });

      // Type and severity distributions
      const typeDistribution = incidents.reduce((acc, incident) => {
        acc[incident.incidentType] = (acc[incident.incidentType] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const severityDistribution = incidents.reduce((acc, incident) => {
        acc[incident.severity] = (acc[incident.severity] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      // Response time analysis
      const responseTimes = incidents
        .filter(i => i.responseTimeMinutes !== undefined)
        .map(i => i.responseTimeMinutes!)
        .sort((a, b) => a - b);

      const responseTimeAnalysis = {
        average: responseTimes.length > 0 ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : 0,
        median: responseTimes.length > 0 ? responseTimes[Math.floor(responseTimes.length / 2)] : 0,
        fastest: responseTimes.length > 0 ? Math.min(...responseTimes) : 0,
        slowest: responseTimes.length > 0 ? Math.max(...responseTimes) : 0
      };

      // Resolution rates
      const resolutionRates = {
        resolved: incidents.filter(i => i.status === 'resolved').length,
        pending: incidents.filter(i => i.status === 'active').length,
        closed: incidents.filter(i => i.status === 'closed').length
      };

      return {
        temporalDistribution,
        typeDistribution,
        severityDistribution,
        responseTimeAnalysis,
        resolutionRates
      };

    } catch (error) {
      logger.error('Error aggregating incident data:', error);
      throw new Error('Incident data aggregation failed');
    }
  }

  /**
   * Calculate comparative metrics between time periods
   */
  calculateComparativeMetrics(
    currentData: TrafficData[],
    previousData: TrafficData[],
    metric: keyof TrafficData
  ): {
    current: number;
    previous: number;
    change: number;
    changePercent: number;
    trend: 'improving' | 'worsening' | 'stable';
  } {
    try {
      const calculateAverage = (data: TrafficData[]) => {
        const values = data.map(d => d[metric]).filter(v => typeof v === 'number') as number[];
        return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
      };

      const current = calculateAverage(currentData);
      const previous = calculateAverage(previousData);

      const change = current - previous;
      const changePercent = previous !== 0 ? (change / previous) * 100 : 0;

      let trend: 'improving' | 'worsening' | 'stable' = 'stable';
      if (Math.abs(changePercent) > 5) {
        // Define "improving" based on metric type
        const isImproving = this.isImprovingMetric(metric, changePercent);
        trend = isImproving ? 'improving' : 'worsening';
      }

      return {
        current: Math.round(current * 100) / 100,
        previous: Math.round(previous * 100) / 100,
        change: Math.round(change * 100) / 100,
        changePercent: Math.round(changePercent * 100) / 100,
        trend
      };

    } catch (error) {
      logger.error('Error calculating comparative metrics:', error);
      return {
        current: 0,
        previous: 0,
        change: 0,
        changePercent: 0,
        trend: 'stable'
      };
    }
  }

  // Private helper methods
  private getIntervalKey(timestamp: Date, interval: string): string {
    const date = new Date(timestamp);

    switch (interval) {
      case '5min':
        const minutes5 = Math.floor(date.getMinutes() / 5) * 5;
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}-${minutes5}`;

      case '15min':
        const minutes15 = Math.floor(date.getMinutes() / 15) * 15;
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}-${minutes15}`;

      case '1hour':
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`;

      case '1day':
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

      default:
        return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}-${date.getHours()}`;
    }
  }

  private parseIntervalKey(intervalKey: string, interval: string): Date {
    const parts = intervalKey.split('-').map(Number);

    switch (interval) {
      case '5min':
      case '15min':
        return new Date(parts[0], parts[1] - 1, parts[2], parts[3], parts[4]);

      case '1hour':
        return new Date(parts[0], parts[1] - 1, parts[2], parts[3]);

      case '1day':
        return new Date(parts[0], parts[1] - 1, parts[2]);

      default:
        return new Date(parts[0], parts[1] - 1, parts[2], parts[3] || 0);
    }
  }

  private getDominantValue<T>(values: T[]): T | string {
    const counts = values.reduce((acc, value) => {
      acc[value as any] = (acc[value as any] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    let dominantValue = '';
    let maxCount = 0;

    for (const [value, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        dominantValue = value;
      }
    }

    return dominantValue;
  }

  private async calculateAggregatedMetrics(data: TrafficData[]): Promise<AggregatedMetrics> {
    if (data.length === 0) {
      return {
        totalVehicles: 0,
        averageSpeed: 0,
        averageCongestion: 0,
        totalIncidents: 0,
        averageTravelTime: 0,
        peakHour: { hour: 0, vehicleCount: 0 },
        busiestIntersection: { id: '', vehicleCount: 0 },
        weatherImpact: []
      };
    }

    // Calculate basic metrics
    const totalVehicles = data.reduce((sum, d) => sum + d.vehicleCount, 0);
    const averageSpeed = data.reduce((sum, d) => sum + d.averageSpeed, 0) / data.length;
    const averageCongestion = data.reduce((sum, d) => this.congestionToNumber(d.congestionLevel), 0) / data.length;
    const totalIncidents = data.filter(d => d.incidentDetected).length;
    const averageTravelTime = data.reduce((sum, d) => sum + d.travelTime, 0) / data.length;

    // Find peak hour
    const hourlyData = data.reduce((acc, d) => {
      const hour = new Date(d.timestamp).getHours();
      if (!acc[hour]) acc[hour] = [];
      acc[hour].push(d.vehicleCount);
      return acc;
    }, {} as Record<number, number[]>);

    let peakHour = { hour: 0, vehicleCount: 0 };
    for (const [hour, counts] of Object.entries(hourlyData)) {
      const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length;
      if (avgCount > peakHour.vehicleCount) {
        peakHour = { hour: parseInt(hour), vehicleCount: Math.round(avgCount) };
      }
    }

    // Find busiest intersection
    const intersectionData = data.reduce((acc, d) => {
      if (!acc[d.intersectionId]) acc[d.intersectionId] = [];
      acc[d.intersectionId].push(d.vehicleCount);
      return acc;
    }, {} as Record<string, number[]>);

    let busiestIntersection = { id: '', vehicleCount: 0 };
    for (const [id, counts] of Object.entries(intersectionData)) {
      const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length;
      if (avgCount > busiestIntersection.vehicleCount) {
        busiestIntersection = { id, vehicleCount: Math.round(avgCount) };
      }
    }

    // Calculate weather impact
    const weatherImpact = this.calculateWeatherImpact(data);

    return {
      totalVehicles: Math.round(totalVehicles),
      averageSpeed: Math.round(averageSpeed * 100) / 100,
      averageCongestion: Math.round(averageCongestion * 100) / 100,
      totalIncidents,
      averageTravelTime: Math.round(averageTravelTime),
      peakHour,
      busiestIntersection,
      weatherImpact
    };
  }

  private async identifyHotspots(data: TrafficData[]): Promise<Array<{
    intersectionId: string;
    latitude: number;
    longitude: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    type: 'congestion' | 'incident' | 'speed' | 'environmental';
  }>> {
    const hotspots: Array<{
      intersectionId: string;
      latitude: number;
      longitude: number;
      severity: 'low' | 'medium' | 'high' | 'critical';
      type: 'congestion' | 'incident' | 'speed' | 'environmental';
    }> = [];

    // Group by intersection
    const intersectionGroups = data.reduce((acc, d) => {
      if (!acc[d.intersectionId]) {
        acc[d.intersectionId] = {
          data: [],
          // These would need to be looked up from intersection data
          latitude: 0,
          longitude: 0
        };
      }
      acc[d.intersectionId].data.push(d);
      return acc;
    }, {} as Record<string, { data: TrafficData[]; latitude: number; longitude: number }>);

    // Analyze each intersection for hotspots
    for (const [intersectionId, group] of Object.entries(intersectionGroups)) {
      const intersectionData = group.data;

      // Check congestion hotspot
      const avgCongestion = intersectionData.reduce((sum, d) => this.congestionToNumber(d.congestionLevel), 0) / intersectionData.length;
      if (avgCongestion > 60) {
        hotspots.push({
          intersectionId,
          latitude: group.latitude,
          longitude: group.longitude,
          severity: avgCongestion > 80 ? 'critical' : avgCongestion > 70 ? 'high' : 'medium',
          type: 'congestion'
        });
      }

      // Check incident hotspot
      const incidentRate = intersectionData.filter(d => d.incidentDetected).length / intersectionData.length;
      if (incidentRate > 0.1) {
        hotspots.push({
          intersectionId,
          latitude: group.latitude,
          longitude: group.longitude,
          severity: incidentRate > 0.2 ? 'critical' : incidentRate > 0.15 ? 'high' : 'medium',
          type: 'incident'
        });
      }

      // Check speed hotspot (very low speeds)
      const avgSpeed = intersectionData.reduce((sum, d) => sum + d.averageSpeed, 0) / intersectionData.length;
      if (avgSpeed < 20) {
        hotspots.push({
          intersectionId,
          latitude: group.latitude,
          longitude: group.longitude,
          severity: avgSpeed < 10 ? 'critical' : 'high',
          type: 'speed'
        });
      }

      // Check environmental hotspot
      const avgAQI = intersectionData.reduce((sum, d) => (d.airQualityData?.aqi || 50), 0) / intersectionData.length;
      if (avgAQI > 150) {
        hotspots.push({
          intersectionId,
          latitude: group.latitude,
          longitude: group.longitude,
          severity: avgAQI > 200 ? 'critical' : 'high',
          type: 'environmental'
        });
      }
    }

    return hotspots;
  }

  private congestionToNumber(level: string): number {
    const levels = { low: 25, medium: 50, high: 75, severe: 100 };
    return levels[level as keyof typeof levels] || 0;
  }

  private getSeverityScore(severity: string): number {
    const scores = { minor: 1, moderate: 2, major: 3, severe: 4, critical: 5 };
    return scores[severity as keyof typeof scores] || 1;
  }

  private calculateWeatherImpact(data: TrafficData[]): Array<{
    condition: string;
    averageSpeed: number;
    vehicleCount: number;
  }> {
    const weatherGroups = data.reduce((acc, d) => {
      if (!acc[d.weatherCondition]) {
        acc[d.weatherCondition] = [];
      }
      acc[d.weatherCondition].push(d);
      return acc;
    }, {} as Record<string, TrafficData[]>);

    return Object.entries(weatherGroups).map(([condition, conditionData]) => ({
      condition,
      averageSpeed: conditionData.reduce((sum, d) => sum + d.averageSpeed, 0) / conditionData.length,
      vehicleCount: conditionData.reduce((sum, d) => sum + d.vehicleCount, 0) / conditionData.length
    }));
  }

  private isImprovingMetric(metric: keyof TrafficData, changePercent: number): boolean {
    // Define which direction is "improving" for each metric
    const improvingDirections: Record<string, 'increase' | 'decrease'> = {
      vehicleCount: 'decrease', // Lower congestion
      averageSpeed: 'increase', // Higher speeds
      travelTime: 'decrease', // Shorter travel times
      airQualityData: 'increase', // Better air quality (lower AQI numbers)
      energyConsumption: 'decrease', // Lower energy use
      carbonEmissions: 'decrease', // Lower emissions
      noiseLevel: 'decrease' // Lower noise
    };

    const direction = improvingDirections[metric as string];
    return (direction === 'increase' && changePercent > 0) ||
           (direction === 'decrease' && changePercent < 0);
  }
}

export default DataAggregator;
