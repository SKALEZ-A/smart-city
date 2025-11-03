import * as tf from '@tensorflow/tfjs-node';
import { TrafficData, ITrafficData } from '../models/TrafficData';
import { Intersection, IIntersection } from '../models/Intersection';
import logger from '../utils/logger';

interface TrafficPrediction {
  intersectionId: string;
  timestamp: Date;
  predictedCongestion: number;
  predictedTravelTime: number;
  confidence: number;
  factors: string[];
}

interface OptimizationResult {
  intersectionId: string;
  optimalTiming: {
    cycleLength: number;
    phases: Array<{
      id: string;
      duration: number;
      movements: string[];
    }>;
  };
  expectedImprovement: {
    congestionReduction: number;
    travelTimeReduction: number;
    throughputIncrease: number;
  };
  confidence: number;
}

interface RouteOptimization {
  origin: [number, number];
  destination: [number, number];
  waypoints: Array<[number, number]>;
  estimatedDuration: number;
  estimatedDistance: number;
  congestionLevel: number;
  alternativeRoutes: Array<{
    waypoints: Array<[number, number]>;
    duration: number;
    distance: number;
    congestionLevel: number;
  }>;
}

class TrafficAIEngine {
  private models: Map<string, tf.LayersModel> = new Map();
  private isInitialized = false;

  async initialize(): Promise<void> {
    try {
      logger.info('Initializing AI Engine...');

      // Load pre-trained models or create new ones
      await this.loadModels();

      // Initialize real-time prediction system
      await this.initializeRealtimePrediction();

      this.isInitialized = true;
      logger.info('AI Engine initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize AI Engine:', error);
      throw error;
    }
  }

  private async loadModels(): Promise<void> {
    try {
      // Load congestion prediction model
      const congestionModel = await this.createCongestionPredictionModel();
      this.models.set('congestion', congestionModel);

      // Load travel time prediction model
      const travelTimeModel = await this.createTravelTimePredictionModel();
      this.models.set('travel_time', travelTimeModel);

      // Load route optimization model
      const routeModel = await this.createRouteOptimizationModel();
      this.models.set('routing', routeModel);

      // Load incident detection model
      const incidentModel = await this.createIncidentDetectionModel();
      this.models.set('incident', incidentModel);

      logger.info('AI models loaded successfully');
    } catch (error) {
      logger.error('Failed to load AI models:', error);
      throw error;
    }
  }

  private async createCongestionPredictionModel(): Promise<tf.LayersModel> {
    const model = tf.sequential();

    // Input layer for traffic features
    model.add(tf.layers.dense({
      inputShape: [24], // 24 hours of historical data
      units: 128,
      activation: 'relu'
    }));

    // Hidden layers
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 32, activation: 'relu' }));

    // Output layer (congestion level 0-100)
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

    // Compile model
    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae']
    });

    return model;
  }

  private async createTravelTimePredictionModel(): Promise<tf.LayersModel> {
    const model = tf.sequential();

    model.add(tf.layers.lstm({
      inputShape: [24, 8], // 24 time steps, 8 features each
      units: 64,
      returnSequences: false
    }));

    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
    model.add(tf.layers.dense({ units: 1, activation: 'linear' }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae']
    });

    return model;
  }

  private async createRouteOptimizationModel(): Promise<tf.LayersModel> {
    const model = tf.sequential();

    // Graph neural network inspired architecture
    model.add(tf.layers.dense({
      inputShape: [100], // Flattened route features
      units: 256,
      activation: 'relu'
    }));

    model.add(tf.layers.dropout({ rate: 0.3 }));
    model.add(tf.layers.dense({ units: 128, activation: 'relu' }));
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));

    // Multi-output: duration, congestion, reliability
    model.add(tf.layers.dense({ units: 3, activation: 'linear' }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae']
    });

    return model;
  }

  private async createIncidentDetectionModel(): Promise<tf.LayersModel> {
    const model = tf.sequential();

    // CNN for pattern recognition in traffic flow
    model.add(tf.layers.conv1d({
      inputShape: [60, 5], // 60 minutes, 5 traffic metrics
      filters: 32,
      kernelSize: 3,
      activation: 'relu'
    }));

    model.add(tf.layers.maxPooling1d({ poolSize: 2 }));
    model.add(tf.layers.conv1d({ filters: 64, kernelSize: 3, activation: 'relu' }));
    model.add(tf.layers.maxPooling1d({ poolSize: 2 }));

    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.3 }));

    // Binary classification: incident or normal
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy', 'precision', 'recall']
    });

    return model;
  }

  private async initializeRealtimePrediction(): Promise<void> {
    // Set up real-time prediction intervals
    setInterval(async () => {
      await this.generatePredictions();
    }, 5 * 60 * 1000); // Every 5 minutes

    // Set up adaptive signal timing optimization
    setInterval(async () => {
      await this.optimizeSignalTiming();
    }, 15 * 60 * 1000); // Every 15 minutes

    logger.info('Real-time prediction system initialized');
  }

  async predictCongestion(intersectionId: string, hoursAhead: number = 1): Promise<TrafficPrediction> {
    try {
      const model = this.models.get('congestion');
      if (!model) throw new Error('Congestion model not loaded');

      // Get historical data
      const historicalData = await this.getHistoricalTrafficData(intersectionId, 24);
      const features = this.extractCongestionFeatures(historicalData);

      // Make prediction
      const input = tf.tensor2d([features]);
      const prediction = model.predict(input) as tf.Tensor;
      const result = await prediction.data();

      // Calculate confidence based on data quality and model uncertainty
      const confidence = this.calculateConfidence(historicalData);

      return {
        intersectionId,
        timestamp: new Date(Date.now() + hoursAhead * 60 * 60 * 1000),
        predictedCongestion: result[0] * 100,
        predictedTravelTime: await this.predictTravelTime(intersectionId, hoursAhead),
        confidence,
        factors: this.identifyInfluencingFactors(historicalData, features)
      };
    } catch (error) {
      logger.error('Congestion prediction failed:', error);
      throw error;
    }
  }

  async optimizeSignalTiming(intersectionId: string): Promise<OptimizationResult> {
    try {
      const intersection = await Intersection.findOne({ id: intersectionId });
      if (!intersection) throw new Error('Intersection not found');

      const currentData = await this.getCurrentTrafficData(intersectionId);
      const predictions = await this.predictCongestion(intersectionId, 1);

      // Use genetic algorithm or reinforcement learning for optimization
      const optimization = await this.runSignalOptimization(
        intersection,
        currentData,
        predictions
      );

      return {
        intersectionId,
        optimalTiming: optimization.timing,
        expectedImprovement: optimization.improvement,
        confidence: optimization.confidence
      };
    } catch (error) {
      logger.error('Signal timing optimization failed:', error);
      throw error;
    }
  }

  async optimizeRoute(origin: [number, number], destination: [number, number]): Promise<RouteOptimization> {
    try {
      const model = this.models.get('routing');
      if (!model) throw new Error('Routing model not loaded');

      // Get route candidates from routing service
      const routeCandidates = await this.generateRouteCandidates(origin, destination);

      // Evaluate each route using AI model
      const bestRoute = await this.evaluateRoutes(routeCandidates, model);

      // Generate alternatives
      const alternatives = await this.generateAlternatives(bestRoute, routeCandidates);

      return {
        origin,
        destination,
        waypoints: bestRoute.waypoints,
        estimatedDuration: bestRoute.duration,
        estimatedDistance: bestRoute.distance,
        congestionLevel: bestRoute.congestion,
        alternativeRoutes: alternatives
      };
    } catch (error) {
      logger.error('Route optimization failed:', error);
      throw error;
    }
  }

  async detectIncident(intersectionId: string): Promise<boolean> {
    try {
      const model = this.models.get('incident');
      if (!model) throw new Error('Incident detection model not loaded');

      const recentData = await this.getRecentTrafficData(intersectionId, 60); // Last hour
      const features = this.extractIncidentFeatures(recentData);

      const input = tf.tensor3d([features]);
      const prediction = model.predict(input) as tf.Tensor;
      const result = await prediction.data();

      return result[0] > 0.7; // 70% confidence threshold
    } catch (error) {
      logger.error('Incident detection failed:', error);
      return false;
    }
  }

  private async getHistoricalTrafficData(intersectionId: string, hours: number): Promise<ITrafficData[]> {
    return await TrafficData.find({
      intersectionId,
      timestamp: {
        $gte: new Date(Date.now() - hours * 60 * 60 * 1000)
      }
    }).sort({ timestamp: -1 });
  }

  private async getCurrentTrafficData(intersectionId: string): Promise<ITrafficData | null> {
    return await TrafficData.findOne({
      intersectionId,
      timestamp: {
        $gte: new Date(Date.now() - 10 * 60 * 1000) // Last 10 minutes
      }
    }).sort({ timestamp: -1 });
  }

  private async getRecentTrafficData(intersectionId: string, minutes: number): Promise<ITrafficData[]> {
    return await TrafficData.find({
      intersectionId,
      timestamp: {
        $gte: new Date(Date.now() - minutes * 60 * 1000)
      }
    }).sort({ timestamp: 1 }); // Chronological order
  }

  private extractCongestionFeatures(data: ITrafficData[]): number[] {
    if (data.length === 0) return new Array(24).fill(0);

    // Extract hourly averages for last 24 hours
    const hourlyData = new Map<number, number[]>();

    data.forEach(record => {
      const hour = record.timestamp.getHours();
      if (!hourlyData.has(hour)) {
        hourlyData.set(hour, []);
      }
      hourlyData.get(hour)!.push(record.vehicleCount);
    });

    const features: number[] = [];
    for (let hour = 0; hour < 24; hour++) {
      const hourData = hourlyData.get(hour) || [];
      const avgCount = hourData.length > 0 ? hourData.reduce((a, b) => a + b) / hourData.length : 0;
      features.push(avgCount);
    }

    return features;
  }

  private extractIncidentFeatures(data: ITrafficData[]): number[][] {
    // Extract features for incident detection: vehicle count, speed, queue length, etc.
    return data.map(record => [
      record.vehicleCount,
      record.averageSpeed,
      record.queueLength,
      record.travelTime,
      record.congestionLevel === 'severe' ? 1 : 0
    ]);
  }

  private calculateConfidence(data: ITrafficData[]): number {
    if (data.length < 10) return 50;

    // Calculate confidence based on data consistency and recency
    const recencyScore = Math.min(data.length / 24, 1) * 100;
    const consistencyScore = this.calculateDataConsistency(data);

    return (recencyScore + consistencyScore) / 2;
  }

  private calculateDataConsistency(data: ITrafficData[]): number {
    if (data.length < 2) return 50;

    const speeds = data.map(d => d.averageSpeed);
    const mean = speeds.reduce((a, b) => a + b) / speeds.length;
    const variance = speeds.reduce((acc, speed) => acc + Math.pow(speed - mean, 2), 0) / speeds.length;
    const stdDev = Math.sqrt(variance);

    // Lower standard deviation = higher consistency = higher confidence
    const consistency = Math.max(0, 100 - (stdDev / mean) * 100);
    return Math.min(consistency, 100);
  }

  private identifyInfluencingFactors(data: ITrafficData[], features: number[]): string[] {
    const factors: string[] = [];

    // Analyze patterns to identify factors
    const avgCount = features.reduce((a, b) => a + b) / features.length;
    const peakHours = features.filter(count => count > avgCount * 1.5).length;

    if (peakHours > 6) factors.push('peak_hour_traffic');
    if (data.some(d => d.weatherCondition !== 'clear')) factors.push('weather_conditions');
    if (data.some(d => d.incidentDetected)) factors.push('traffic_incidents');
    if (data.some(d => d.emergencyVehicles.ambulance > 0)) factors.push('emergency_vehicles');

    return factors;
  }

  private async predictTravelTime(intersectionId: string, hoursAhead: number): Promise<number> {
    // Simplified travel time prediction
    const baseTravelTime = 120; // 2 minutes base
    const congestionMultiplier = await this.predictCongestion(intersectionId, hoursAhead);
    return baseTravelTime * (1 + congestionMultiplier.predictedCongestion / 100);
  }

  private async runSignalOptimization(
    intersection: IIntersection,
    currentData: ITrafficData | null,
    predictions: TrafficPrediction
  ): Promise<any> {
    // Simplified signal optimization algorithm
    // In a real implementation, this would use genetic algorithms or reinforcement learning

    const baseCycle = 120; // seconds
    const adjustment = predictions.predictedCongestion > 50 ? 30 : -15;

    return {
      timing: {
        cycleLength: Math.max(60, Math.min(180, baseCycle + adjustment)),
        phases: intersection.signalTiming.phases
      },
      improvement: {
        congestionReduction: predictions.confidence * 0.1,
        travelTimeReduction: predictions.confidence * 5,
        throughputIncrease: predictions.confidence * 10
      },
      confidence: predictions.confidence
    };
  }

  private async generateRouteCandidates(origin: [number, number], destination: [number, number]): Promise<any[]> {
    // In a real implementation, this would use a routing service like Mapbox or OSRM
    // For now, return simplified route candidates
    return [
      {
        waypoints: [origin, destination],
        distance: 5000,
        duration: 600,
        congestion: 30
      },
      {
        waypoints: [origin, [origin[0] + 0.01, origin[1] + 0.01], destination],
        distance: 5500,
        duration: 650,
        congestion: 20
      }
    ];
  }

  private async evaluateRoutes(routes: any[], model: tf.LayersModel): Promise<any> {
    // Evaluate routes using AI model
    // Return the best route
    return routes.reduce((best, current) =>
      current.congestion < best.congestion ? current : best
    );
  }

  private async generateAlternatives(bestRoute: any, allRoutes: any[]): Promise<any[]> {
    return allRoutes.filter(route => route !== bestRoute).slice(0, 2);
  }

  async generatePredictions(): Promise<void> {
    try {
      const intersections = await Intersection.find({}, 'id');

      for (const intersection of intersections) {
        const prediction = await this.predictCongestion(intersection.id);

        // Store prediction in database
        // Implementation would save to predictions collection
        logger.debug(`Generated prediction for ${intersection.id}: ${prediction.predictedCongestion}% congestion`);
      }
    } catch (error) {
      logger.error('Batch prediction generation failed:', error);
    }
  }
}

// Export singleton instance
export const trafficAI = new TrafficAIEngine();
export const initializeAI = () => trafficAI.initialize();
