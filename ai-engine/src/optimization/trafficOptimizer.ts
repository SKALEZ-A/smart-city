import { Injectable } from '@nestjs/common';
import { TrafficPredictor } from '../models/trafficPredictor';
import { TrafficDataService } from '../services/trafficData.service';
import { Logger } from '../utils/logger';

export interface OptimizationResult {
  intersectionId: string;
  timestamp: Date;
  recommendations: TrafficSignalOptimization[];
  expectedOutcomes: {
    congestionReduction: number;
    travelTimeImprovement: number;
    emissionsReduction: number;
  };
  confidence: number;
  algorithm: string;
}

export interface TrafficSignalOptimization {
  signalId: string;
  currentTiming: {
    green: number;
    yellow: number;
    red: number;
  };
  recommendedTiming: {
    green: number;
    yellow: number;
    red: number;
  };
  priority: 'high' | 'medium' | 'low';
  reason: string;
  expectedImpact: number;
}

export interface RouteOptimization {
  routeId: string;
  waypoints: Array<{
    intersectionId: string;
    coordinates: { lat: number; lng: number };
    timing: {
      arrival: Date;
      departure: Date;
      waitTime: number;
    };
  }>;
  totalDistance: number;
  totalTime: number;
  totalEmissions: number;
  optimizationScore: number;
  alternatives: RouteOptimization[];
}

@Injectable()
export class TrafficOptimizer {
  private readonly logger = new Logger('TrafficOptimizer');

  constructor(
    private trafficPredictor: TrafficPredictor,
    private trafficDataService: TrafficDataService
  ) {}

  async optimizeTrafficSignals(
    intersectionIds: string[],
    timeHorizon: number = 30 // minutes
  ): Promise<OptimizationResult[]> {
    try {
      this.logger.info(`Optimizing traffic signals for ${intersectionIds.length} intersections`);

      const optimizations = await Promise.all(
        intersectionIds.map(async (intersectionId) => {
          return this.optimizeSingleIntersection(intersectionId, timeHorizon);
        })
      );

      this.logger.info(`Completed optimization for ${optimizations.length} intersections`);
      return optimizations;

    } catch (error) {
      this.logger.error('Failed to optimize traffic signals', error);
      throw error;
    }
  }

  async optimizeRoute(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    preferences: {
      timeWeight?: number;
      emissionsWeight?: number;
      safetyWeight?: number;
      costWeight?: number;
      avoidHighways?: boolean;
      avoidTolls?: boolean;
    } = {},
    alternatives: number = 3
  ): Promise<RouteOptimization> {
    try {
      this.logger.info(`Optimizing route from ${origin.lat},${origin.lng} to ${destination.lat},${destination.lng}`);

      // Get multiple route candidates
      const routeCandidates = await this.generateRouteCandidates(
        origin,
        destination,
        alternatives
      );

      // Evaluate each route with AI optimization
      const evaluatedRoutes = await Promise.all(
        routeCandidates.map(async (route, index) => {
          const score = await this.evaluateRoute(route, preferences);
          return {
            ...route,
            routeId: `route_${index + 1}`,
            optimizationScore: score
          };
        })
      );

      // Sort by optimization score (higher is better)
      evaluatedRoutes.sort((a, b) => b.optimizationScore - a.optimizationScore);

      const bestRoute = evaluatedRoutes[0];
      const alternatives = evaluatedRoutes.slice(1);

      this.logger.info(`Route optimization completed. Best route score: ${bestRoute.optimizationScore}`);

      return {
        ...bestRoute,
        alternatives
      };

    } catch (error) {
      this.logger.error('Failed to optimize route', error);
      throw error;
    }
  }

  async optimizeTrafficFlow(
    area: {
      center: { lat: number; lng: number };
      radius: number;
    },
    optimizationGoals: {
      minimizeCongestion?: boolean;
      reduceEmissions?: boolean;
      balanceFlow?: boolean;
      emergencyPriority?: boolean;
    } = {}
  ): Promise<{
    area: typeof area;
    optimizations: OptimizationResult[];
    systemWideImpact: {
      congestionReduction: number;
      travelTimeSavings: number;
      emissionsReduction: number;
      throughputIncrease: number;
    };
    confidence: number;
  }> {
    try {
      this.logger.info(`Optimizing traffic flow in area ${area.center.lat},${area.center.lng} (radius: ${area.radius}km)`);

      // Get all intersections in the area
      const intersections = await this.trafficDataService.getIntersectionsInArea(area);

      // Optimize each intersection considering system-wide effects
      const optimizations = await this.optimizeSystemWide(intersections, optimizationGoals);

      // Calculate system-wide impact
      const systemWideImpact = this.calculateSystemWideImpact(optimizations);

      const confidence = this.calculateOptimizationConfidence(optimizations);

      return {
        area,
        optimizations,
        systemWideImpact,
        confidence
      };

    } catch (error) {
      this.logger.error('Failed to optimize traffic flow', error);
      throw error;
    }
  }

  async optimizeForEmergency(
    emergencyLocation: { lat: number; lng: number },
    emergencyType: 'ambulance' | 'fire_truck' | 'police',
    affectedArea: {
      center: { lat: number; lng: number };
      radius: number;
    }
  ): Promise<{
    emergencyRoute: RouteOptimization;
    signalOptimizations: TrafficSignalOptimization[];
    estimatedResponseTime: number;
    confidence: number;
  }> {
    try {
      this.logger.info(`Optimizing traffic for ${emergencyType} emergency at ${emergencyLocation.lat},${emergencyLocation.lng}`);

      // Find nearest emergency service location (simplified)
      const emergencyOrigin = await this.findNearestEmergencyService(emergencyLocation, emergencyType);

      // Calculate emergency route with priority optimization
      const emergencyRoute = await this.optimizeEmergencyRoute(
        emergencyOrigin,
        emergencyLocation,
        emergencyType
      );

      // Optimize traffic signals along the route and in affected area
      const signalOptimizations = await this.optimizeEmergencySignals(
        emergencyRoute,
        affectedArea
      );

      // Calculate estimated response time
      const estimatedResponseTime = this.calculateEmergencyResponseTime(
        emergencyRoute,
        signalOptimizations
      );

      const confidence = this.calculateEmergencyConfidence(emergencyRoute, signalOptimizations);

      return {
        emergencyRoute,
        signalOptimizations,
        estimatedResponseTime,
        confidence
      };

    } catch (error) {
      this.logger.error('Failed to optimize for emergency', error);
      throw error;
    }
  }

  private async optimizeSingleIntersection(
    intersectionId: string,
    timeHorizon: number
  ): Promise<OptimizationResult> {
    try {
      // Get current traffic data and predictions
      const currentData = await this.trafficDataService.getCurrentTrafficData(intersectionId);
      const predictions = await this.trafficPredictor.predictTraffic(intersectionId, timeHorizon);

      // Analyze traffic patterns
      const trafficAnalysis = this.analyzeTrafficPatterns(currentData, predictions);

      // Generate signal timing recommendations
      const recommendations = this.generateSignalOptimizations(
        intersectionId,
        trafficAnalysis,
        currentData
      );

      // Calculate expected outcomes
      const expectedOutcomes = this.calculateExpectedOutcomes(recommendations, predictions);

      return {
        intersectionId,
        timestamp: new Date(),
        recommendations,
        expectedOutcomes,
        confidence: this.calculateIntersectionConfidence(recommendations),
        algorithm: 'adaptive_signal_control'
      };

    } catch (error) {
      this.logger.error(`Failed to optimize intersection ${intersectionId}`, error);
      throw error;
    }
  }

  private analyzeTrafficPatterns(
    currentData: any,
    predictions: any[]
  ): {
    peakDirections: string[];
    congestionHotspots: string[];
    flowImbalances: Array<{ from: string; to: string; ratio: number }>;
    emergencyVehicles: number;
  } {
    // Analyze current traffic patterns
    const peakDirections = this.identifyPeakDirections(currentData);
    const congestionHotspots = this.identifyCongestionHotspots(currentData);
    const flowImbalances = this.analyzeFlowImbalances(currentData);
    const emergencyVehicles = this.countEmergencyVehicles(currentData);

    return {
      peakDirections,
      congestionHotspots,
      flowImbalances,
      emergencyVehicles
    };
  }

  private generateSignalOptimizations(
    intersectionId: string,
    analysis: any,
    currentData: any
  ): TrafficSignalOptimization[] {
    const recommendations: TrafficSignalOptimization[] = [];

    // Get current signal timings
    const currentSignals = currentData.signals || [];

    currentSignals.forEach((signal: any) => {
      let recommendedTiming = { ...signal.timing };
      let priority: 'high' | 'medium' | 'low' = 'medium';
      let reason = 'Standard optimization';
      let expectedImpact = 0;

      // Adjust timing based on traffic analysis
      if (analysis.emergencyVehicles > 0) {
        // Emergency vehicle detected - prioritize emergency direction
        recommendedTiming = this.optimizeForEmergencyVehicle(signal, analysis);
        priority = 'high';
        reason = 'Emergency vehicle priority';
        expectedImpact = 85;
      } else if (analysis.congestionHotspots.includes(signal.direction)) {
        // High congestion - increase green time
        recommendedTiming.green = Math.min(signal.timing.green * 1.3, 90);
        priority = 'high';
        reason = 'High congestion reduction';
        expectedImpact = 60;
      } else if (analysis.flowImbalances.some((imb: any) => imb.from === signal.direction)) {
        // Flow imbalance - adjust to balance traffic
        recommendedTiming = this.balanceFlowTiming(signal, analysis.flowImbalances);
        priority = 'medium';
        reason = 'Flow balancing';
        expectedImpact = 40;
      }

      recommendations.push({
        signalId: signal.id,
        currentTiming: signal.timing,
        recommendedTiming,
        priority,
        reason,
        expectedImpact
      });
    });

    return recommendations;
  }

  private async generateRouteCandidates(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    count: number
  ): Promise<Array<Omit<RouteOptimization, 'routeId' | 'optimizationScore' | 'alternatives'>>> {
    // This would integrate with a routing service to get multiple route options
    // For now, return simplified route candidates
    const candidates = [];

    for (let i = 0; i < count; i++) {
      const route = await this.generateSingleRoute(origin, destination, i);
      candidates.push(route);
    }

    return candidates;
  }

  private async generateSingleRoute(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    variant: number
  ): Promise<Omit<RouteOptimization, 'routeId' | 'optimizationScore' | 'alternatives'>> {
    // Simplified route generation - would use actual routing algorithm
    const waypoints = [
      {
        intersectionId: 'start',
        coordinates: origin,
        timing: {
          arrival: new Date(),
          departure: new Date(),
          waitTime: 0
        }
      },
      {
        intersectionId: 'end',
        coordinates: destination,
        timing: {
          arrival: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
          departure: new Date(Date.now() + 15 * 60 * 1000),
          waitTime: 0
        }
      }
    ];

    return {
      waypoints,
      totalDistance: 10000 + variant * 1000, // Vary distance slightly
      totalTime: 900 + variant * 60, // 15 minutes + variations
      totalEmissions: 2500 + variant * 100 // grams of CO2
    };
  }

  private async evaluateRoute(
    route: Omit<RouteOptimization, 'routeId' | 'optimizationScore' | 'alternatives'>,
    preferences: any
  ): Promise<number> {
    // Evaluate route based on multiple criteria
    const timeScore = this.scoreRouteTime(route, preferences.timeWeight || 0.4);
    const emissionsScore = this.scoreRouteEmissions(route, preferences.emissionsWeight || 0.2);
    const safetyScore = await this.scoreRouteSafety(route, preferences.safetyWeight || 0.2);
    const costScore = this.scoreRouteCost(route, preferences.costWeight || 0.2);

    // Weighted sum
    return timeScore + emissionsScore + safetyScore + costScore;
  }

  private scoreRouteTime(route: any, weight: number): number {
    // Lower time is better - normalize and weight
    const baseTime = 600; // 10 minutes baseline
    const timeRatio = Math.max(0, 1 - (route.totalTime - baseTime) / baseTime);
    return timeRatio * weight * 100;
  }

  private scoreRouteEmissions(route: any, weight: number): number {
    // Lower emissions is better
    const baseEmissions = 2000; // 2000g baseline
    const emissionsRatio = Math.max(0, 1 - (route.totalEmissions - baseEmissions) / baseEmissions);
    return emissionsRatio * weight * 100;
  }

  private async scoreRouteSafety(route: any, weight: number): Promise<number> {
    // Calculate safety score based on route characteristics
    let safetyScore = 80; // Base safety score

    // Check for incidents along route
    for (const waypoint of route.waypoints) {
      const incidents = await this.trafficDataService.getIncidentsNearLocation(
        waypoint.coordinates,
        1000 // 1km radius
      );
      safetyScore -= incidents.length * 5;
    }

    safetyScore = Math.max(0, Math.min(100, safetyScore));
    return (safetyScore / 100) * weight * 100;
  }

  private scoreRouteCost(route: any, weight: number): number {
    // Simplified cost calculation
    const distanceCost = route.totalDistance * 0.1; // $ per km
    const timeCost = route.totalTime * 0.5; // $ per minute (congestion cost)
    const totalCost = distanceCost + timeCost;

    // Lower cost is better
    const baseCost = 50; // $50 baseline
    const costRatio = Math.max(0, 1 - (totalCost - baseCost) / baseCost);
    return costRatio * weight * 100;
  }

  private async optimizeSystemWide(
    intersections: any[],
    goals: any
  ): Promise<OptimizationResult[]> {
    // Implement system-wide optimization considering interactions between intersections
    const optimizations = await Promise.all(
      intersections.map(async (intersection) => {
        return this.optimizeSingleIntersection(intersection.id, 30);
      })
    );

    // Apply coordination algorithms to avoid conflicts
    return this.coordinateOptimizations(optimizations, goals);
  }

  private coordinateOptimizations(
    optimizations: OptimizationResult[],
    goals: any
  ): OptimizationResult[] {
    // Apply coordination logic to prevent conflicting optimizations
    // This is a simplified version - real implementation would use complex algorithms

    optimizations.forEach((opt, index) => {
      // Check for conflicts with adjacent intersections
      const adjacentOpts = this.findAdjacentOptimizations(opt, optimizations);

      adjacentOpts.forEach(adjacent => {
        // Adjust timings to avoid conflicts
        opt.recommendations = this.adjustForCoordination(opt.recommendations, adjacent.recommendations);
      });
    });

    return optimizations;
  }

  private findAdjacentOptimizations(
    target: OptimizationResult,
    all: OptimizationResult[]
  ): OptimizationResult[] {
    // Simplified adjacency detection - would use actual road network data
    return all.filter(opt =>
      opt.intersectionId !== target.intersectionId &&
      this.areIntersectionsAdjacent(target.intersectionId, opt.intersectionId)
    );
  }

  private areIntersectionsAdjacent(id1: string, id2: string): boolean {
    // Simplified adjacency check - would use GIS data
    return Math.abs(parseInt(id1) - parseInt(id2)) <= 1;
  }

  private adjustForCoordination(
    recommendations1: TrafficSignalOptimization[],
    recommendations2: TrafficSignalOptimization[]
  ): TrafficSignalOptimization[] {
    // Adjust signal timings to coordinate with adjacent intersections
    return recommendations1.map(rec => {
      // Simplified coordination - reduce green time slightly to allow coordination
      return {
        ...rec,
        recommendedTiming: {
          ...rec.recommendedTiming,
          green: rec.recommendedTiming.green * 0.95
        }
      };
    });
  }

  private calculateSystemWideImpact(optimizations: OptimizationResult[]): any {
    // Aggregate impacts across all optimizations
    const totalCongestionReduction = optimizations.reduce(
      (sum, opt) => sum + opt.expectedOutcomes.congestionReduction,
      0
    );

    const totalTravelTimeSavings = optimizations.reduce(
      (sum, opt) => sum + opt.expectedOutcomes.travelTimeImprovement,
      0
    );

    const totalEmissionsReduction = optimizations.reduce(
      (sum, opt) => sum + opt.expectedOutcomes.emissionsReduction,
      0
    );

    return {
      congestionReduction: totalCongestionReduction / optimizations.length,
      travelTimeSavings: totalTravelTimeSavings / optimizations.length,
      emissionsReduction: totalEmissionsReduction / optimizations.length,
      throughputIncrease: totalTravelTimeSavings * 0.1 // Estimated throughput increase
    };
  }

  private calculateOptimizationConfidence(optimizations: OptimizationResult[]): number {
    if (optimizations.length === 0) return 0;

    const avgConfidence = optimizations.reduce(
      (sum, opt) => sum + opt.confidence,
      0
    ) / optimizations.length;

    // Adjust based on coordination complexity
    const coordinationFactor = Math.max(0.8, 1 - (optimizations.length * 0.02));

    return avgConfidence * coordinationFactor;
  }

  // Helper methods for emergency optimization
  private async findNearestEmergencyService(
    location: { lat: number; lng: number },
    type: string
  ): Promise<{ lat: number; lng: number }> {
    // Simplified - would query actual emergency service locations
    return {
      lat: location.lat + 0.01,
      lng: location.lng + 0.01
    };
  }

  private async optimizeEmergencyRoute(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    emergencyType: string
  ): Promise<RouteOptimization> {
    // Create emergency-optimized route
    const route = await this.optimizeRoute(origin, destination, {
      timeWeight: 1.0, // Maximum priority on time
      safetyWeight: 0.0,
      emissionsWeight: 0.0
    }, 1);

    return route;
  }

  private async optimizeEmergencySignals(
    route: RouteOptimization,
    affectedArea: any
  ): Promise<TrafficSignalOptimization[]> {
    // Optimize signals along emergency route
    const signalOptimizations: TrafficSignalOptimization[] = [];

    for (const waypoint of route.waypoints) {
      if (waypoint.intersectionId !== 'start' && waypoint.intersectionId !== 'end') {
        const optimization = await this.optimizeSingleIntersection(waypoint.intersectionId, 5);
        signalOptimizations.push(...optimization.recommendations);
      }
    }

    return signalOptimizations;
  }

  private calculateEmergencyResponseTime(
    route: RouteOptimization,
    signalOptimizations: TrafficSignalOptimization[]
  ): number {
    // Calculate total response time including signal optimizations
    let totalTime = route.totalTime;

    // Reduce time based on signal optimizations
    const avgImpact = signalOptimizations.reduce(
      (sum, opt) => sum + opt.expectedImpact,
      0
    ) / signalOptimizations.length;

    totalTime *= (1 - avgImpact / 100);

    return totalTime;
  }

  private calculateEmergencyConfidence(
    route: RouteOptimization,
    signalOptimizations: TrafficSignalOptimization[]
  ): number {
    // Calculate confidence for emergency optimization
    const routeConfidence = 90; // High confidence for emergency routes
    const signalConfidence = signalOptimizations.length > 0 ?
      signalOptimizations.reduce((sum, opt) => sum + opt.expectedImpact, 0) / signalOptimizations.length :
      0;

    return Math.min(95, (routeConfidence + signalConfidence) / 2);
  }

  // Additional helper methods
  private identifyPeakDirections(data: any): string[] {
    // Analyze traffic data to identify peak directions
    return ['north', 'south']; // Simplified
  }

  private identifyCongestionHotspots(data: any): string[] {
    // Analyze traffic data to identify congestion hotspots
    return ['east']; // Simplified
  }

  private analyzeFlowImbalances(data: any): Array<{ from: string; to: string; ratio: number }> {
    // Analyze traffic flow imbalances
    return [{ from: 'west', to: 'east', ratio: 1.5 }]; // Simplified
  }

  private countEmergencyVehicles(data: any): number {
    // Count emergency vehicles in traffic data
    return data.emergencyVehicles || 0;
  }

  private optimizeForEmergencyVehicle(signal: any, analysis: any): any {
    // Optimize signal timing for emergency vehicle
    return {
      green: 30, // Longer green for emergency
      yellow: signal.timing.yellow,
      red: signal.timing.red
    };
  }

  private balanceFlowTiming(signal: any, imbalances: any[]): any {
    // Adjust timing to balance traffic flow
    return {
      green: signal.timing.green * 1.1,
      yellow: signal.timing.yellow,
      red: signal.timing.red * 0.9
    };
  }

  private calculateExpectedOutcomes(
    recommendations: TrafficSignalOptimization[],
    predictions: any[]
  ): any {
    // Calculate expected outcomes from optimizations
    const avgImpact = recommendations.reduce(
      (sum, rec) => sum + rec.expectedImpact,
      0
    ) / recommendations.length;

    return {
      congestionReduction: avgImpact * 0.7,
      travelTimeImprovement: avgImpact * 0.5,
      emissionsReduction: avgImpact * 0.3
    };
  }

  private calculateIntersectionConfidence(recommendations: TrafficSignalOptimization[]): number {
    if (recommendations.length === 0) return 0;

    const avgImpact = recommendations.reduce(
      (sum, rec) => sum + rec.expectedImpact,
      0
    ) / recommendations.length;

    // Higher impact = higher confidence
    return Math.min(90, 60 + avgImpact * 0.3);
  }
}
