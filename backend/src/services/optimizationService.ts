import { TrafficData, Intersection } from '../models/TrafficData';
import { OptimizationRule } from '../models/OptimizationRule';
import { TrafficPrediction } from '../models/TrafficPrediction';
import logger from '../utils/logger';
import { kafkaClient } from '../config/kafka';
import { redisClient } from '../config/redis';
import { PredictionEngine } from '../ai/predictionEngine';
import { RouteOptimizer } from '../ai/routeOptimizer';

export interface OptimizationResult {
  intersectionId: string;
  action: 'extend_green' | 'reduce_green' | 'emergency_priority' | 'normal_operation';
  duration?: number; // seconds
  priority?: number;
  reason: string;
  expectedImprovement: {
    congestionReduction: number; // percentage
    travelTimeReduction: number; // seconds
    environmentalImpact: number; // CO2 reduction in kg
  };
  confidence: number; // 0-100
  timestamp: Date;
}

export interface RouteOptimization {
  routeId: string;
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  waypoints: Array<{ lat: number; lng: number }>;
  optimizedPath: Array<{ lat: number; lng: number }>;
  estimatedDuration: number; // seconds
  estimatedDistance: number; // meters
  congestionAvoided: number; // percentage
  environmentalScore: number; // 0-100 (lower emissions)
  alternativeRoutes: Array<{
    path: Array<{ lat: number; lng: number }>;
    duration: number;
    congestionLevel: number;
    environmentalScore: number;
  }>;
  timestamp: Date;
}

export class OptimizationService {
  private predictionEngine: PredictionEngine;
  private routeOptimizer: RouteOptimizer;
  private optimizationCache = new Map<string, OptimizationResult>();

  constructor() {
    this.predictionEngine = new PredictionEngine();
    this.routeOptimizer = new RouteOptimizer();
  }

  /**
   * Optimize traffic signal timing for a specific intersection
   */
  async optimizeIntersection(
    intersectionId: string,
    currentData: TrafficData,
    historicalData: TrafficData[],
    weatherData?: any
  ): Promise<OptimizationResult> {
    try {
      logger.info(`Starting optimization for intersection ${intersectionId}`);

      // Check cache first
      const cacheKey = `opt_${intersectionId}_${currentData.timestamp.getTime()}`;
      const cachedResult = this.optimizationCache.get(cacheKey);
      if (cachedResult && Date.now() - cachedResult.timestamp.getTime() < 300000) { // 5 minutes
        return cachedResult;
      }

      // Get active optimization rules
      const rules = await OptimizationRule.find({ isActive: true }).sort({ priority: -1 });

      // Analyze current traffic conditions
      const analysis = await this.analyzeTrafficConditions(currentData, historicalData, weatherData);

      // Generate predictions for next 15 minutes
      const predictions = await this.predictionEngine.predictTraffic(
        intersectionId,
        historicalData,
        15 // minutes ahead
      );

      // Apply optimization rules
      let bestOptimization: OptimizationResult | null = null;
      let bestScore = 0;

      for (const rule of rules) {
        const ruleResult = await this.applyOptimizationRule(rule, analysis, predictions);
        if (ruleResult && ruleResult.confidence * ruleResult.expectedImprovement.congestionReduction > bestScore) {
          bestOptimization = ruleResult;
          bestScore = ruleResult.confidence * ruleResult.expectedImprovement.congestionReduction;
        }
      }

      // If no rule-based optimization, use AI optimization
      if (!bestOptimization) {
        bestOptimization = await this.aiBasedOptimization(intersectionId, analysis, predictions);
      }

      // Cache the result
      this.optimizationCache.set(cacheKey, bestOptimization);

      // Publish optimization result to Kafka
      await this.publishOptimizationResult(bestOptimization);

      // Store in Redis for real-time access
      await this.storeOptimizationInRedis(bestOptimization);

      logger.info(`Optimization completed for intersection ${intersectionId}: ${bestOptimization.action}`);

      return bestOptimization;

    } catch (error) {
      logger.error(`Error optimizing intersection ${intersectionId}:`, error);
      // Return safe fallback optimization
      return this.getSafeFallbackOptimization(intersectionId);
    }
  }

  /**
   * Optimize route between two points
   */
  async optimizeRoute(
    origin: { lat: number; lng: number },
    destination: { lat: number; lng: number },
    preferences: {
      avoidHighCongestion?: boolean;
      preferEnvironmental?: boolean;
      maxDetourPercentage?: number;
      vehicleType?: 'car' | 'truck' | 'bus' | 'bicycle';
    } = {}
  ): Promise<RouteOptimization> {
    try {
      logger.info(`Optimizing route from ${origin.lat},${origin.lng} to ${destination.lat},${destination.lng}`);

      // Get current traffic data for all intersections
      const currentTrafficData = await TrafficData.find({
        timestamp: { $gte: new Date(Date.now() - 10 * 60 * 1000) } // Last 10 minutes
      }).sort({ timestamp: -1 });

      // Get all intersections
      const intersections = await Intersection.find({ status: 'active' });

      // Generate route optimization
      const optimization = await this.routeOptimizer.optimizeRoute(
        origin,
        destination,
        currentTrafficData,
        intersections,
        preferences
      );

      // Publish route optimization to Kafka
      await this.publishRouteOptimization(optimization);

      // Cache optimization result
      await this.cacheRouteOptimization(optimization);

      return optimization;

    } catch (error) {
      logger.error('Error optimizing route:', error);
      throw new Error('Route optimization failed');
    }
  }

  /**
   * Batch optimize multiple intersections
   */
  async optimizeMultipleIntersections(
    intersectionIds: string[],
    optimizationMode: 'conservative' | 'aggressive' | 'emergency' = 'conservative'
  ): Promise<OptimizationResult[]> {
    const results: OptimizationResult[] = [];

    // Process in parallel with concurrency limit
    const concurrencyLimit = 5;
    for (let i = 0; i < intersectionIds.length; i += concurrencyLimit) {
      const batch = intersectionIds.slice(i, i + concurrencyLimit);
      const batchPromises = batch.map(id => this.optimizeIntersection(id, null, [], null));
      const batchResults = await Promise.allSettled(batchPromises);

      batchResults.forEach(result => {
        if (result.status === 'fulfilled') {
          results.push(result.value);
        } else {
          logger.error('Optimization failed for intersection:', result.reason);
        }
      });
    }

    // Apply coordination logic for nearby intersections
    const coordinatedResults = await this.coordinateNearbyOptimizations(results, optimizationMode);

    return coordinatedResults;
  }

  /**
   * Analyze traffic conditions for optimization
   */
  private async analyzeTrafficConditions(
    currentData: TrafficData,
    historicalData: TrafficData[],
    weatherData?: any
  ): Promise<any> {
    const analysis = {
      currentCongestion: currentData.congestionLevel,
      averageSpeed: currentData.averageSpeed,
      vehicleCount: currentData.vehicleCount,
      queueLength: currentData.queueLength,
      incidentDetected: currentData.incidentDetected,

      // Historical trends
      hourlyAverage: this.calculateHourlyAverage(historicalData),
      congestionTrend: this.calculateCongestionTrend(historicalData),
      peakHours: this.identifyPeakHours(historicalData),

      // Weather impact
      weatherImpact: this.assessWeatherImpact(weatherData),

      // Emergency vehicles
      emergencyVehicles: currentData.emergencyVehicles,

      // Environmental factors
      airQuality: currentData.airQualityData,
      noiseLevel: currentData.noiseLevel
    };

    return analysis;
  }

  /**
   * Apply optimization rule
   */
  private async applyOptimizationRule(
    rule: any,
    analysis: any,
    predictions: any
  ): Promise<OptimizationResult | null> {
    try {
      // Evaluate rule conditions
      const conditionsMet = this.evaluateRuleConditions(rule.conditions, analysis, predictions);

      if (!conditionsMet) {
        return null;
      }

      // Calculate expected improvement
      const improvement = await this.calculateExpectedImprovement(rule.actions, analysis);

      // Generate optimization result
      const result: OptimizationResult = {
        intersectionId: analysis.intersectionId,
        action: rule.actions.primaryAction,
        duration: rule.actions.duration,
        priority: rule.priority,
        reason: rule.name,
        expectedImprovement: improvement,
        confidence: rule.effectivenessScore || 80,
        timestamp: new Date()
      };

      return result;

    } catch (error) {
      logger.error('Error applying optimization rule:', error);
      return null;
    }
  }

  /**
   * AI-based optimization when rules don't apply
   */
  private async aiBasedOptimization(
    intersectionId: string,
    analysis: any,
    predictions: any
  ): Promise<OptimizationResult> {
    // Use machine learning model to determine optimal action
    const mlPrediction = await this.predictionEngine.predictOptimalAction(
      intersectionId,
      analysis,
      predictions
    );

    return {
      intersectionId,
      action: mlPrediction.action,
      duration: mlPrediction.duration,
      reason: 'AI-powered optimization',
      expectedImprovement: mlPrediction.expectedImprovement,
      confidence: mlPrediction.confidence,
      timestamp: new Date()
    };
  }

  /**
   * Coordinate optimizations for nearby intersections
   */
  private async coordinateNearbyOptimizations(
    results: OptimizationResult[],
    mode: string
  ): Promise<OptimizationResult[]> {
    // Group results by geographic proximity
    const coordinatedResults = [...results];

    // Apply coordination logic based on mode
    switch (mode) {
      case 'conservative':
        // Minimize conflicting optimizations
        coordinatedResults.forEach(result => {
          result.confidence = Math.max(result.confidence * 0.9, 70);
        });
        break;

      case 'aggressive':
        // Maximize optimization impact
        coordinatedResults.forEach(result => {
          result.confidence = Math.min(result.confidence * 1.1, 95);
        });
        break;

      case 'emergency':
        // Prioritize emergency response
        coordinatedResults.forEach(result => {
          if (result.action === 'emergency_priority') {
            result.confidence = 98;
            result.priority = 10;
          }
        });
        break;
    }

    return coordinatedResults;
  }

  /**
   * Publish optimization result to Kafka
   */
  private async publishOptimizationResult(result: OptimizationResult): Promise<void> {
    try {
      await kafkaClient.sendMessage('traffic-optimizations', {
        key: result.intersectionId,
        value: JSON.stringify(result)
      });
    } catch (error) {
      logger.error('Error publishing optimization result to Kafka:', error);
    }
  }

  /**
   * Store optimization result in Redis
   */
  private async storeOptimizationInRedis(result: OptimizationResult): Promise<void> {
    try {
      const key = `optimization:${result.intersectionId}`;
      await redisClient.setex(key, 600, JSON.stringify(result)); // 10 minutes TTL
    } catch (error) {
      logger.error('Error storing optimization in Redis:', error);
    }
  }

  /**
   * Publish route optimization to Kafka
   */
  private async publishRouteOptimization(optimization: RouteOptimization): Promise<void> {
    try {
      await kafkaClient.sendMessage('route-optimizations', {
        key: optimization.routeId,
        value: JSON.stringify(optimization)
      });
    } catch (error) {
      logger.error('Error publishing route optimization to Kafka:', error);
    }
  }

  /**
   * Cache route optimization
   */
  private async cacheRouteOptimization(optimization: RouteOptimization): Promise<void> {
    try {
      const key = `route:${optimization.routeId}`;
      await redisClient.setex(key, 1800, JSON.stringify(optimization)); // 30 minutes TTL
    } catch (error) {
      logger.error('Error caching route optimization:', error);
    }
  }

  /**
   * Helper methods
   */
  private calculateHourlyAverage(data: TrafficData[]): any {
    // Implementation for calculating hourly averages
    return {};
  }

  private calculateCongestionTrend(data: TrafficData[]): any {
    // Implementation for calculating congestion trends
    return {};
  }

  private identifyPeakHours(data: TrafficData[]): any {
    // Implementation for identifying peak hours
    return {};
  }

  private assessWeatherImpact(weatherData?: any): any {
    // Implementation for assessing weather impact
    return {};
  }

  private evaluateRuleConditions(conditions: any, analysis: any, predictions: any): boolean {
    // Implementation for evaluating rule conditions
    return true;
  }

  private async calculateExpectedImprovement(actions: any, analysis: any): Promise<any> {
    // Implementation for calculating expected improvement
    return {
      congestionReduction: 15,
      travelTimeReduction: 45,
      environmentalImpact: 2.3
    };
  }

  private getSafeFallbackOptimization(intersectionId: string): OptimizationResult {
    return {
      intersectionId,
      action: 'normal_operation',
      reason: 'Fallback optimization - analysis failed',
      expectedImprovement: {
        congestionReduction: 0,
        travelTimeReduction: 0,
        environmentalImpact: 0
      },
      confidence: 50,
      timestamp: new Date()
    };
  }
}

export default OptimizationService;
