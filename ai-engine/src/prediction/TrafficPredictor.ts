import * as tf from '@tensorflow/tfjs-node';
import { TrafficData, PredictionResult, PredictionConfig } from '../types/prediction.types';
import { FeatureEngineer } from '../utils/FeatureEngineer';
import { DataPreprocessor } from '../utils/DataPreprocessor';
import { ModelRegistry } from './ModelRegistry';
import { PredictionCache } from './PredictionCache';
import { ConfidenceCalculator } from './ConfidenceCalculator';

export class TrafficPredictor {
  private modelRegistry: ModelRegistry;
  private predictionCache: PredictionCache;
  private confidenceCalculator: ConfidenceCalculator;
  private featureEngineer: FeatureEngineer;
  private dataPreprocessor: DataPreprocessor;
  private isInitialized: boolean = false;

  constructor() {
    this.modelRegistry = new ModelRegistry();
    this.predictionCache = new PredictionCache();
    this.confidenceCalculator = new ConfidenceCalculator();
    this.featureEngineer = new FeatureEngineer();
    this.dataPreprocessor = new DataPreprocessor();
  }

  /**
   * Initialize the traffic predictor with models and data
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('Initializing Traffic Predictor...');

      // Load all available models
      await this.modelRegistry.loadAllModels();

      // Initialize cache
      await this.predictionCache.initialize();

      // Load preprocessing pipelines
      await this.dataPreprocessor.loadPipelines();

      this.isInitialized = true;
      console.log('Traffic Predictor initialized successfully');
    } catch (error) {
      console.error('Failed to initialize Traffic Predictor:', error);
      throw error;
    }
  }

  /**
   * Predict traffic conditions for a given zone and time
   */
  async predictTraffic(
    zone: string,
    targetTime: Date,
    config: PredictionConfig = {}
  ): Promise<PredictionResult> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const cacheKey = `${zone}_${targetTime.getTime()}_${JSON.stringify(config)}`;

    // Check cache first
    const cachedResult = await this.predictionCache.get(cacheKey);
    if (cachedResult && !config.forceRefresh) {
      return cachedResult;
    }

    try {
      // Get historical data for the zone
      const historicalData = await this.getHistoricalData(zone, targetTime);

      // Get current conditions
      const currentData = await this.getCurrentConditions(zone);

      // Get external factors (weather, events, etc.)
      const externalFactors = await this.getExternalFactors(zone, targetTime);

      // Combine all data sources
      const inputData = this.combineDataSources(historicalData, currentData, externalFactors);

      // Preprocess data
      const preprocessedData = await this.dataPreprocessor.preprocess(inputData);

      // Engineer features
      const features = await this.featureEngineer.engineerFeatures(preprocessedData);

      // Select appropriate model based on prediction horizon
      const predictionHorizon = this.calculatePredictionHorizon(targetTime);
      const model = this.modelRegistry.getModelForHorizon(predictionHorizon);

      // Make prediction
      const rawPrediction = await this.makePrediction(model, features);

      // Post-process prediction
      const processedPrediction = await this.postProcessPrediction(rawPrediction, zone);

      // Calculate confidence intervals
      const confidence = await this.confidenceCalculator.calculateConfidence(
        features,
        processedPrediction,
        historicalData
      );

      // Create prediction result
      const result: PredictionResult = {
        zone,
        timestamp: targetTime,
        predictedCongestion: processedPrediction.congestion,
        predictedSpeed: processedPrediction.speed,
        predictedVolume: processedPrediction.volume,
        confidence: confidence.overall,
        confidenceInterval: confidence.interval,
        factors: this.extractKeyFactors(features, processedPrediction),
        modelVersion: model.version,
        predictionHorizon: predictionHorizon,
        metadata: {
          dataQuality: this.assessDataQuality(inputData),
          externalFactors: externalFactors,
          modelInputs: features,
        },
      };

      // Cache the result
      await this.predictionCache.set(cacheKey, result, this.getCacheTTL(predictionHorizon));

      return result;
    } catch (error) {
      console.error(`Prediction failed for zone ${zone}:`, error);
      throw new Error(`Traffic prediction failed: ${error.message}`);
    }
  }

  /**
   * Predict traffic for multiple zones simultaneously
   */
  async predictMultipleZones(
    zones: string[],
    targetTime: Date,
    config: PredictionConfig = {}
  ): Promise<Record<string, PredictionResult>> {
    const predictions: Record<string, PredictionResult> = {};

    // Use Promise.allSettled to handle partial failures
    const results = await Promise.allSettled(
      zones.map(zone => this.predictTraffic(zone, targetTime, config))
    );

    zones.forEach((zone, index) => {
      const result = results[index];
      if (result.status === 'fulfilled') {
        predictions[zone] = result.value;
      } else {
        console.error(`Failed to predict for zone ${zone}:`, result.reason);
        // Provide fallback prediction
        predictions[zone] = this.createFallbackPrediction(zone, targetTime);
      }
    });

    return predictions;
  }

  /**
   * Predict traffic patterns for a route
   */
  async predictRouteTraffic(
    routeCoordinates: Array<{ lat: number; lng: number }>,
    startTime: Date,
    config: PredictionConfig = {}
  ): Promise<{
    segments: Array<{
      coordinates: { lat: number; lng: number };
      prediction: PredictionResult;
      riskLevel: 'low' | 'medium' | 'high';
    }>;
    overallRisk: 'low' | 'medium' | 'high';
    recommendedDepartureTime?: Date;
    alternativeRoutes?: Array<{
      coordinates: Array<{ lat: number; lng: number }>;
      risk: 'low' | 'medium' | 'high';
      estimatedTime: number;
    }>;
  }> {
    // Divide route into segments
    const segments = this.divideRouteIntoSegments(routeCoordinates);

    // Predict traffic for each segment
    const segmentPredictions = await Promise.all(
      segments.map(async (segment) => {
        const zone = await this.findZoneForCoordinates(segment.center);
        const prediction = await this.predictTraffic(zone, startTime, config);

        return {
          coordinates: segment.coordinates,
          prediction,
          riskLevel: this.calculateRiskLevel(prediction),
        };
      })
    );

    // Calculate overall route risk
    const overallRisk = this.calculateOverallRouteRisk(segmentPredictions);

    // Find optimal departure time if current time has high risk
    const recommendedDepartureTime = overallRisk === 'high'
      ? await this.findOptimalDepartureTime(routeCoordinates, startTime)
      : undefined;

    // Generate alternative routes if needed
    const alternativeRoutes = overallRisk === 'high'
      ? await this.generateAlternativeRoutes(routeCoordinates, startTime)
      : undefined;

    return {
      segments: segmentPredictions,
      overallRisk,
      recommendedDepartureTime,
      alternativeRoutes,
    };
  }

  /**
   * Get prediction accuracy metrics
   */
  async getPredictionAccuracy(
    zone: string,
    timeRange: { start: Date; end: Date }
  ): Promise<{
    overallAccuracy: number;
    meanAbsoluteError: number;
    rootMeanSquaredError: number;
    confidenceInterval: { lower: number; upper: number };
    accuracyByHour: Array<{ hour: number; accuracy: number }>;
    accuracyByDayOfWeek: Array<{ day: number; accuracy: number }>;
  }> {
    // This would analyze historical predictions vs actual outcomes
    // For now, return mock data
    return {
      overallAccuracy: 0.87,
      meanAbsoluteError: 8.3,
      rootMeanSquaredError: 12.1,
      confidenceInterval: { lower: 0.82, upper: 0.92 },
      accuracyByHour: Array.from({ length: 24 }, (_, i) => ({
        hour: i,
        accuracy: 0.8 + Math.random() * 0.15,
      })),
      accuracyByDayOfWeek: Array.from({ length: 7 }, (_, i) => ({
        day: i,
        accuracy: 0.82 + Math.random() * 0.12,
      })),
    };
  }

  /**
   * Update models with new training data
   */
  async updateModels(trainingData: TrafficData[]): Promise<void> {
    try {
      console.log(`Updating models with ${trainingData.length} new data points`);

      // Preprocess training data
      const preprocessedData = await this.dataPreprocessor.preprocessBatch(trainingData);

      // Engineer features for training
      const trainingFeatures = await this.featureEngineer.engineerFeaturesBatch(preprocessedData);

      // Update all models
      await this.modelRegistry.updateAllModels(trainingFeatures);

      // Clear relevant caches
      await this.predictionCache.invalidatePattern('*');

      console.log('Models updated successfully');
    } catch (error) {
      console.error('Model update failed:', error);
      throw error;
    }
  }

  /**
   * Get model performance metrics
   */
  async getModelPerformance(): Promise<{
    models: Array<{
      name: string;
      version: string;
      accuracy: number;
      latency: number;
      lastTrained: Date;
      trainingDataSize: number;
    }>;
    overallPerformance: {
      averageAccuracy: number;
      averageLatency: number;
      totalPredictions: number;
    };
  }> {
    const models = await this.modelRegistry.getAllModelInfo();

    const overallPerformance = {
      averageAccuracy: models.reduce((sum, model) => sum + model.accuracy, 0) / models.length,
      averageLatency: models.reduce((sum, model) => sum + model.latency, 0) / models.length,
      totalPredictions: models.reduce((sum, model) => sum + (model.predictionsCount || 0), 0),
    };

    return {
      models,
      overallPerformance,
    };
  }

  // Private helper methods

  private async getHistoricalData(zone: string, targetTime: Date): Promise<TrafficData[]> {
    // This would fetch historical data from database
    // For now, return mock data
    const hoursBack = 168; // 1 week
    const dataPoints: TrafficData[] = [];

    for (let i = hoursBack; i >= 0; i--) {
      const timestamp = new Date(targetTime.getTime() - i * 60 * 60 * 1000);
      dataPoints.push({
        timestamp,
        zone,
        congestion: Math.random() * 100,
        speed: 20 + Math.random() * 40,
        volume: Math.floor(Math.random() * 1000),
        weather: {
          temperature: 15 + Math.random() * 20,
          humidity: Math.random() * 100,
          precipitation: Math.random() * 10,
          visibility: 5 + Math.random() * 10,
          windSpeed: Math.random() * 20,
        },
      });
    }

    return dataPoints;
  }

  private async getCurrentConditions(zone: string): Promise<TrafficData> {
    // This would fetch current conditions from sensors/IoT
    return {
      timestamp: new Date(),
      zone,
      congestion: Math.random() * 100,
      speed: 20 + Math.random() * 40,
      volume: Math.floor(Math.random() * 1000),
      weather: {
        temperature: 15 + Math.random() * 20,
        humidity: Math.random() * 100,
        precipitation: Math.random() * 5,
        visibility: 5 + Math.random() * 10,
        windSpeed: Math.random() * 15,
      },
    };
  }

  private async getExternalFactors(zone: string, targetTime: Date): Promise<any> {
    // This would fetch weather, events, holidays, etc.
    return {
      weather: {
        forecast: 'clear',
        temperature: 22,
        precipitation: 0,
      },
      events: [],
      holidays: false,
      timeOfDay: targetTime.getHours(),
      dayOfWeek: targetTime.getDay(),
      isWeekend: targetTime.getDay() === 0 || targetTime.getDay() === 6,
    };
  }

  private combineDataSources(
    historical: TrafficData[],
    current: TrafficData,
    external: any
  ): any {
    return {
      historical,
      current,
      external,
    };
  }

  private calculatePredictionHorizon(targetTime: Date): number {
    const now = new Date();
    return Math.max(0, Math.floor((targetTime.getTime() - now.getTime()) / (1000 * 60))); // minutes
  }

  private async makePrediction(model: any, features: any): Promise<any> {
    // This would run the actual ML model prediction
    // For now, return mock prediction
    return {
      congestion: Math.random() * 100,
      speed: 20 + Math.random() * 40,
      volume: Math.floor(Math.random() * 1000),
    };
  }

  private async postProcessPrediction(rawPrediction: any, zone: string): Promise<any> {
    // Apply business rules and constraints
    return {
      congestion: Math.max(0, Math.min(100, rawPrediction.congestion)),
      speed: Math.max(0, Math.min(120, rawPrediction.speed)),
      volume: Math.max(0, rawPrediction.volume),
    };
  }

  private extractKeyFactors(features: any, prediction: any): Array<{
    name: string;
    impact: number;
    value: any;
  }> {
    return [
      {
        name: 'Time of Day',
        impact: 0.3,
        value: features.timeOfDay,
      },
      {
        name: 'Weather',
        impact: 0.2,
        value: features.weather,
      },
      {
        name: 'Historical Pattern',
        impact: 0.25,
        value: features.historicalAverage,
      },
      {
        name: 'Day of Week',
        impact: 0.15,
        value: features.dayOfWeek,
      },
      {
        name: 'Current Conditions',
        impact: 0.1,
        value: features.currentCongestion,
      },
    ];
  }

  private assessDataQuality(data: any): 'excellent' | 'good' | 'fair' | 'poor' {
    // Assess data quality based on completeness, recency, etc.
    return 'good';
  }

  private getCacheTTL(horizon: number): number {
    // Cache shorter for near-term predictions, longer for far-term
    if (horizon < 60) return 5 * 60; // 5 minutes
    if (horizon < 24 * 60) return 15 * 60; // 15 minutes
    return 60 * 60; // 1 hour
  }

  private createFallbackPrediction(zone: string, targetTime: Date): PredictionResult {
    return {
      zone,
      timestamp: targetTime,
      predictedCongestion: 50,
      predictedSpeed: 30,
      predictedVolume: 500,
      confidence: 0.5,
      confidenceInterval: { lower: 30, upper: 70 },
      factors: [],
      modelVersion: 'fallback',
      predictionHorizon: 0,
      metadata: {
        dataQuality: 'poor',
        externalFactors: {},
        modelInputs: {},
      },
    };
  }

  private divideRouteIntoSegments(
    coordinates: Array<{ lat: number; lng: number }>
  ): Array<{
    coordinates: Array<{ lat: number; lng: number }>;
    center: { lat: number; lng: number };
  }> {
    const segmentLength = 1; // km
    const segments = [];

    for (let i = 0; i < coordinates.length - 1; i++) {
      const start = coordinates[i];
      const end = coordinates[i + 1];

      // Calculate distance and create segments
      const distance = this.calculateDistance(start.lat, start.lng, end.lat, end.lng);

      if (distance > segmentLength) {
        const numSegments = Math.ceil(distance / segmentLength);
        for (let j = 0; j < numSegments; j++) {
          const ratio = j / numSegments;
          const center = {
            lat: start.lat + (end.lat - start.lat) * ratio,
            lng: start.lng + (end.lng - start.lng) * ratio,
          };

          segments.push({
            coordinates: [start, end],
            center,
          });
        }
      } else {
        segments.push({
          coordinates: [start, end],
          center: {
            lat: (start.lat + end.lat) / 2,
            lng: (start.lng + end.lng) / 2,
          },
        });
      }
    }

    return segments;
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    // Haversine formula
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a =
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private async findZoneForCoordinates(coordinates: { lat: number; lng: number }): Promise<string> {
    // This would map coordinates to traffic zones
    return 'downtown'; // Mock implementation
  }

  private calculateRiskLevel(prediction: PredictionResult): 'low' | 'medium' | 'high' {
    if (prediction.predictedCongestion > 70) return 'high';
    if (prediction.predictedCongestion > 40) return 'medium';
    return 'low';
  }

  private calculateOverallRouteRisk(
    segments: Array<{ prediction: PredictionResult; riskLevel: string }>
  ): 'low' | 'medium' | 'high' {
    const highRiskSegments = segments.filter(s => s.riskLevel === 'high').length;
    const mediumRiskSegments = segments.filter(s => s.riskLevel === 'medium').length;

    if (highRiskSegments > segments.length * 0.3) return 'high';
    if (mediumRiskSegments > segments.length * 0.5) return 'medium';
    return 'low';
  }

  private async findOptimalDepartureTime(
    routeCoordinates: Array<{ lat: number; lng: number }>,
    originalTime: Date
  ): Promise<Date> {
    // Try different departure times and find the best one
    const timeOptions = [30, 60, 90, 120]; // minutes later

    for (const minutesLater of timeOptions) {
      const testTime = new Date(originalTime.getTime() + minutesLater * 60 * 1000);
      const prediction = await this.predictRouteTraffic(routeCoordinates, testTime);

      if (prediction.overallRisk !== 'high') {
        return testTime;
      }
    }

    // If no good time found, suggest 2 hours later
    return new Date(originalTime.getTime() + 2 * 60 * 60 * 1000);
  }

  private async generateAlternativeRoutes(
    originalRoute: Array<{ lat: number; lng: number }>,
    startTime: Date
  ): Promise<Array<{
    coordinates: Array<{ lat: number; lng: number }>;
    risk: 'low' | 'medium' | 'high';
    estimatedTime: number;
  }>> {
    // Generate 2-3 alternative routes with different risk levels
    const alternatives = [];

    for (let i = 0; i < 3; i++) {
      // Create slightly modified route
      const alternativeRoute = originalRoute.map(point => ({
        lat: point.lat + (Math.random() - 0.5) * 0.01,
        lng: point.lng + (Math.random() - 0.5) * 0.01,
      }));

      const prediction = await this.predictRouteTraffic(alternativeRoute, startTime);

      alternatives.push({
        coordinates: alternativeRoute,
        risk: prediction.overallRisk,
        estimatedTime: originalRoute.length * 5 + Math.random() * 10, // Mock time
      });
    }

    return alternatives.sort((a, b) => {
      const riskOrder = { low: 0, medium: 1, high: 2 };
      return riskOrder[a.risk] - riskOrder[b.risk];
    });
  }
}
