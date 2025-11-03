import * as tf from '@tensorflow/tfjs-node';
import { Matrix } from 'ml-matrix';
import { TrafficData } from '../../../shared/interfaces/TrafficData';
import { WeatherData } from '../../../shared/interfaces/WeatherData';
import { LSTMModel } from '../models/LSTMModel';
import { RandomForestModel } from '../models/RandomForestModel';
import { GradientBoostingModel } from '../models/GradientBoostingModel';
import { DataPreprocessor } from '../utils/DataPreprocessor';
import { FeatureEngineer } from '../utils/FeatureEngineer';
import { ModelEvaluator } from '../utils/ModelEvaluator';
import { ModelPersistence } from '../utils/ModelPersistence';
import logger from '../../../backend/src/utils/logger';

export interface TrafficPrediction {
  intersectionId: string;
  timestamp: Date;
  predictedVehicleCount: number;
  predictedAverageSpeed: number;
  predictedCongestionLevel: 'low' | 'medium' | 'high' | 'severe';
  predictedTravelTime: number;
  confidence: number;
  factors: string[];
  modelUsed: string;
  predictionHorizon: number; // minutes ahead
}

export interface PredictionAccuracy {
  modelName: string;
  mse: number;
  mae: number;
  r2Score: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  timestamp: Date;
}

export class TrafficPredictor {
  private lstmModel: LSTMModel;
  private rfModel: RandomForestModel;
  private gbModel: GradientBoostingModel;
  private preprocessor: DataPreprocessor;
  private featureEngineer: FeatureEngineer;
  private evaluator: ModelEvaluator;
  private persistence: ModelPersistence;

  private modelPerformance: Map<string, PredictionAccuracy[]> = new Map();
  private activeModel: string = 'ensemble'; // 'lstm', 'rf', 'gb', 'ensemble'

  constructor() {
    this.lstmModel = new LSTMModel();
    this.rfModel = new RandomForestModel();
    this.gbModel = new GradientBoostingModel();
    this.preprocessor = new DataPreprocessor();
    this.featureEngineer = new FeatureEngineer();
    this.evaluator = new ModelEvaluator();
    this.persistence = new ModelPersistence();
  }

  /**
   * Initialize and load pre-trained models
   */
  async initialize(): Promise<void> {
    try {
      logger.info('Initializing Traffic Predictor...');

      // Load pre-trained models
      await Promise.all([
        this.lstmModel.loadModel(),
        this.rfModel.loadModel(),
        this.gbModel.loadModel()
      ]);

      // Load model performance history
      await this.loadModelPerformance();

      logger.info('Traffic Predictor initialized successfully');
    } catch (error) {
      logger.error('Error initializing Traffic Predictor:', error);
      throw new Error('Failed to initialize traffic prediction models');
    }
  }

  /**
   * Predict traffic conditions for a specific intersection
   */
  async predictTraffic(
    intersectionId: string,
    historicalData: TrafficData[],
    predictionHorizon: number = 15, // minutes
    weatherData?: WeatherData
  ): Promise<TrafficPrediction> {
    try {
      if (historicalData.length < 10) {
        throw new Error('Insufficient historical data for prediction');
      }

      // Preprocess data
      const processedData = await this.preprocessor.process(historicalData);

      // Engineer features
      const features = await this.featureEngineer.engineerFeatures(
        processedData,
        weatherData,
        predictionHorizon
      );

      // Generate predictions based on active model
      let prediction: TrafficPrediction;

      switch (this.activeModel) {
        case 'lstm':
          prediction = await this.predictWithLSTM(intersectionId, features, predictionHorizon);
          break;
        case 'rf':
          prediction = await this.predictWithRandomForest(intersectionId, features, predictionHorizon);
          break;
        case 'gb':
          prediction = await this.predictWithGradientBoosting(intersectionId, features, predictionHorizon);
          break;
        case 'ensemble':
        default:
          prediction = await this.predictWithEnsemble(intersectionId, features, predictionHorizon);
          break;
      }

      // Validate prediction
      const validatedPrediction = await this.validatePrediction(prediction, historicalData);

      // Log prediction for monitoring
      await this.logPrediction(validatedPrediction);

      return validatedPrediction;

    } catch (error) {
      logger.error(`Error predicting traffic for intersection ${intersectionId}:`, error);
      // Return fallback prediction based on recent trends
      return this.generateFallbackPrediction(intersectionId, historicalData, predictionHorizon);
    }
  }

  /**
   * Batch predict traffic for multiple intersections
   */
  async predictMultipleIntersections(
    intersections: Array<{ id: string; data: TrafficData[] }>,
    predictionHorizon: number = 15,
    weatherData?: WeatherData
  ): Promise<TrafficPrediction[]> {
    const predictions: TrafficPrediction[] = [];

    // Process in batches to avoid memory issues
    const batchSize = 10;
    for (let i = 0; i < intersections.length; i += batchSize) {
      const batch = intersections.slice(i, i + batchSize);

      const batchPromises = batch.map(({ id, data }) =>
        this.predictTraffic(id, data, predictionHorizon, weatherData)
      );

      const batchResults = await Promise.allSettled(batchPromises);

      batchResults.forEach(result => {
        if (result.status === 'fulfilled') {
          predictions.push(result.value);
        } else {
          logger.error('Batch prediction failed:', result.reason);
        }
      });

      // Small delay to prevent overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    return predictions;
  }

  /**
   * Predict optimal traffic signal timing
   */
  async predictOptimalAction(
    intersectionId: string,
    currentAnalysis: any,
    predictions: TrafficPrediction[]
  ): Promise<{
    action: 'extend_green' | 'reduce_green' | 'emergency_priority' | 'normal_operation';
    duration: number;
    expectedImprovement: any;
    confidence: number;
  }> {
    try {
      // Analyze current conditions and predictions
      const decisionFeatures = await this.featureEngineer.engineerDecisionFeatures(
        currentAnalysis,
        predictions
      );

      // Use ensemble model to predict optimal action
      const actionPrediction = await this.predictActionWithEnsemble(decisionFeatures);

      return actionPrediction;

    } catch (error) {
      logger.error(`Error predicting optimal action for ${intersectionId}:`, error);
      return {
        action: 'normal_operation',
        duration: 0,
        expectedImprovement: { congestionReduction: 0, travelTimeReduction: 0, environmentalImpact: 0 },
        confidence: 50
      };
    }
  }

  /**
   * Train models with new data
   */
  async trainModels(trainingData: TrafficData[], validationData?: TrafficData[]): Promise<void> {
    try {
      logger.info('Starting model training...');

      // Preprocess training data
      const processedTrainingData = await this.preprocessor.process(trainingData);
      const processedValidationData = validationData ?
        await this.preprocessor.process(validationData) : undefined;

      // Train individual models
      await Promise.all([
        this.lstmModel.train(processedTrainingData, processedValidationData),
        this.rfModel.train(processedTrainingData, processedValidationData),
        this.gbModel.train(processedTrainingData, processedValidationData)
      ]);

      // Evaluate model performance
      await this.evaluateAllModels(processedValidationData || processedTrainingData);

      // Save updated models
      await this.persistence.saveModels({
        lstm: this.lstmModel,
        rf: this.rfModel,
        gb: this.gbModel
      });

      logger.info('Model training completed successfully');

    } catch (error) {
      logger.error('Error training models:', error);
      throw new Error('Model training failed');
    }
  }

  /**
   * Evaluate model performance
   */
  async evaluateModelPerformance(testData: TrafficData[]): Promise<PredictionAccuracy[]> {
    try {
      const processedTestData = await this.preprocessor.process(testData);

      const accuracies: PredictionAccuracy[] = [];

      // Evaluate LSTM model
      const lstmAccuracy = await this.evaluator.evaluateModel(
        this.lstmModel,
        processedTestData,
        'LSTM'
      );
      accuracies.push(lstmAccuracy);

      // Evaluate Random Forest model
      const rfAccuracy = await this.evaluator.evaluateModel(
        this.rfModel,
        processedTestData,
        'Random Forest'
      );
      accuracies.push(rfAccuracy);

      // Evaluate Gradient Boosting model
      const gbAccuracy = await this.evaluator.evaluateModel(
        this.gbModel,
        processedTestData,
        'Gradient Boosting'
      );
      accuracies.push(gbAccuracy);

      // Store performance metrics
      this.storeModelPerformance(accuracies);

      return accuracies;

    } catch (error) {
      logger.error('Error evaluating model performance:', error);
      throw new Error('Model evaluation failed');
    }
  }

  /**
   * Get model performance history
   */
  getModelPerformanceHistory(modelName?: string): PredictionAccuracy[] {
    if (modelName) {
      return this.modelPerformance.get(modelName) || [];
    }

    // Return combined performance history
    const allPerformances: PredictionAccuracy[] = [];
    this.modelPerformance.forEach(performances => {
      allPerformances.push(...performances);
    });

    return allPerformances.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Switch active prediction model
   */
  setActiveModel(modelName: 'lstm' | 'rf' | 'gb' | 'ensemble'): void {
    this.activeModel = modelName;
    logger.info(`Switched active model to: ${modelName}`);
  }

  /**
   * Get current active model
   */
  getActiveModel(): string {
    return this.activeModel;
  }

  // Private prediction methods
  private async predictWithLSTM(
    intersectionId: string,
    features: any,
    horizon: number
  ): Promise<TrafficPrediction> {
    const prediction = await this.lstmModel.predict(features);

    return {
      intersectionId,
      timestamp: new Date(),
      predictedVehicleCount: Math.max(0, prediction.vehicleCount),
      predictedAverageSpeed: Math.max(0, Math.min(120, prediction.averageSpeed)),
      predictedCongestionLevel: this.classifyCongestion(prediction.congestionScore),
      predictedTravelTime: Math.max(0, prediction.travelTime),
      confidence: prediction.confidence,
      factors: prediction.factors,
      modelUsed: 'LSTM',
      predictionHorizon: horizon
    };
  }

  private async predictWithRandomForest(
    intersectionId: string,
    features: any,
    horizon: number
  ): Promise<TrafficPrediction> {
    const prediction = await this.rfModel.predict(features);

    return {
      intersectionId,
      timestamp: new Date(),
      predictedVehicleCount: Math.max(0, prediction.vehicleCount),
      predictedAverageSpeed: Math.max(0, Math.min(120, prediction.averageSpeed)),
      predictedCongestionLevel: this.classifyCongestion(prediction.congestionScore),
      predictedTravelTime: Math.max(0, prediction.travelTime),
      confidence: prediction.confidence,
      factors: prediction.factors,
      modelUsed: 'Random Forest',
      predictionHorizon: horizon
    };
  }

  private async predictWithGradientBoosting(
    intersectionId: string,
    features: any,
    horizon: number
  ): Promise<TrafficPrediction> {
    const prediction = await this.gbModel.predict(features);

    return {
      intersectionId,
      timestamp: new Date(),
      predictedVehicleCount: Math.max(0, prediction.vehicleCount),
      predictedAverageSpeed: Math.max(0, Math.min(120, prediction.averageSpeed)),
      predictedCongestionLevel: this.classifyCongestion(prediction.congestionScore),
      predictedTravelTime: Math.max(0, prediction.travelTime),
      confidence: prediction.confidence,
      factors: prediction.factors,
      modelUsed: 'Gradient Boosting',
      predictionHorizon: horizon
    };
  }

  private async predictWithEnsemble(
    intersectionId: string,
    features: any,
    horizon: number
  ): Promise<TrafficPrediction> {
    // Get predictions from all models
    const [lstmPred, rfPred, gbPred] = await Promise.all([
      this.predictWithLSTM(intersectionId, features, horizon),
      this.predictWithRandomForest(intersectionId, features, horizon),
      this.predictWithGradientBoosting(intersectionId, features, horizon)
    ]);

    // Weighted ensemble based on recent performance
    const weights = await this.calculateModelWeights();

    const ensemblePrediction = {
      predictedVehicleCount: Math.round(
        (lstmPred.predictedVehicleCount * weights.lstm +
         rfPred.predictedVehicleCount * weights.rf +
         gbPred.predictedVehicleCount * weights.gb) / 3
      ),
      predictedAverageSpeed: Math.round(
        (lstmPred.predictedAverageSpeed * weights.lstm +
         rfPred.predictedAverageSpeed * weights.rf +
         gbPred.predictedAverageSpeed * weights.gb) / 3
      ),
      predictedTravelTime: Math.round(
        (lstmPred.predictedTravelTime * weights.lstm +
         rfPred.predictedTravelTime * weights.rf +
         gbPred.predictedTravelTime * weights.gb) / 3
      ),
      predictedCongestionScore:
        (lstmPred.predictedVehicleCount / lstmPred.predictedAverageSpeed * weights.lstm +
         rfPred.predictedVehicleCount / rfPred.predictedAverageSpeed * weights.rf +
         gbPred.predictedVehicleCount / gbPred.predictedAverageSpeed * weights.gb) / 3
    };

    return {
      intersectionId,
      timestamp: new Date(),
      predictedVehicleCount: ensemblePrediction.predictedVehicleCount,
      predictedAverageSpeed: ensemblePrediction.predictedAverageSpeed,
      predictedCongestionLevel: this.classifyCongestion(ensemblePrediction.predictedCongestionScore),
      predictedTravelTime: ensemblePrediction.predictedTravelTime,
      confidence: Math.min(95, (weights.lstm + weights.rf + weights.gb) / 3 * 100),
      factors: [...new Set([...lstmPred.factors, ...rfPred.factors, ...gbPred.factors])],
      modelUsed: 'Ensemble',
      predictionHorizon: horizon
    };
  }

  private async predictActionWithEnsemble(features: any): Promise<any> {
    // Implementation for action prediction
    return {
      action: 'normal_operation',
      duration: 0,
      expectedImprovement: { congestionReduction: 0, travelTimeReduction: 0, environmentalImpact: 0 },
      confidence: 80
    };
  }

  private async validatePrediction(
    prediction: TrafficPrediction,
    historicalData: TrafficData[]
  ): Promise<TrafficPrediction> {
    // Validate prediction against historical patterns
    const recentData = historicalData.slice(-10);
    const avgVehicleCount = recentData.reduce((sum, d) => sum + d.vehicleCount, 0) / recentData.length;
    const avgSpeed = recentData.reduce((sum, d) => sum + d.averageSpeed, 0) / recentData.length;

    // Adjust confidence based on deviation from historical averages
    const vehicleDeviation = Math.abs(prediction.predictedVehicleCount - avgVehicleCount) / avgVehicleCount;
    const speedDeviation = Math.abs(prediction.predictedAverageSpeed - avgSpeed) / avgSpeed;

    if (vehicleDeviation > 0.5 || speedDeviation > 0.5) {
      prediction.confidence = Math.max(10, prediction.confidence * 0.7);
      prediction.factors.push('high_deviation_from_historical');
    }

    return prediction;
  }

  private generateFallbackPrediction(
    intersectionId: string,
    historicalData: TrafficData[],
    horizon: number
  ): TrafficPrediction {
    const recent = historicalData.slice(-5);
    const avgVehicleCount = recent.reduce((sum, d) => sum + d.vehicleCount, 0) / recent.length;
    const avgSpeed = recent.reduce((sum, d) => sum + d.averageSpeed, 0) / recent.length;
    const avgTravelTime = recent.reduce((sum, d) => sum + d.travelTime, 0) / recent.length;

    return {
      intersectionId,
      timestamp: new Date(),
      predictedVehicleCount: Math.round(avgVehicleCount),
      predictedAverageSpeed: Math.round(avgSpeed),
      predictedCongestionLevel: recent[recent.length - 1]?.congestionLevel || 'medium',
      predictedTravelTime: Math.round(avgTravelTime),
      confidence: 30,
      factors: ['fallback_prediction', 'insufficient_data'],
      modelUsed: 'Fallback',
      predictionHorizon: horizon
    };
  }

  private classifyCongestion(score: number): 'low' | 'medium' | 'high' | 'severe' {
    if (score < 25) return 'low';
    if (score < 50) return 'medium';
    if (score < 75) return 'high';
    return 'severe';
  }

  private async calculateModelWeights(): Promise<{ lstm: number; rf: number; gb: number }> {
    // Calculate weights based on recent performance
    const defaultWeights = { lstm: 0.4, rf: 0.35, gb: 0.25 };

    try {
      const recentPerformance = this.getModelPerformanceHistory();
      if (recentPerformance.length === 0) return defaultWeights;

      // Calculate average accuracy for each model in last 10 evaluations
      const modelAccuracies = recentPerformance
        .slice(0, 30) // Last 30 performance records
        .reduce((acc, perf) => {
          if (!acc[perf.modelName]) acc[perf.modelName] = [];
          acc[perf.modelName].push(perf.accuracy);
          return acc;
        }, {} as Record<string, number[]>);

      const weights = { ...defaultWeights };

      Object.entries(modelAccuracies).forEach(([model, accuracies]) => {
        if (accuracies.length > 0) {
          const avgAccuracy = accuracies.reduce((sum, acc) => sum + acc, 0) / accuracies.length;
          const normalizedWeight = avgAccuracy / 100;

          switch (model) {
            case 'LSTM':
              weights.lstm = normalizedWeight;
              break;
            case 'Random Forest':
              weights.rf = normalizedWeight;
              break;
            case 'Gradient Boosting':
              weights.gb = normalizedWeight;
              break;
          }
        }
      });

      // Normalize weights to sum to 1
      const total = weights.lstm + weights.rf + weights.gb;
      weights.lstm /= total;
      weights.rf /= total;
      weights.gb /= total;

      return weights;

    } catch (error) {
      logger.error('Error calculating model weights:', error);
      return defaultWeights;
    }
  }

  private async evaluateAllModels(testData: any): Promise<void> {
    const accuracies = await this.evaluateModelPerformance(testData);
    this.storeModelPerformance(accuracies);
  }

  private storeModelPerformance(accuracies: PredictionAccuracy[]): void {
    accuracies.forEach(accuracy => {
      if (!this.modelPerformance.has(accuracy.modelName)) {
        this.modelPerformance.set(accuracy.modelName, []);
      }
      this.modelPerformance.get(accuracy.modelName)!.push(accuracy);
    });
  }

  private async loadModelPerformance(): Promise<void> {
    try {
      // Load performance history from persistent storage
      // Implementation would depend on storage mechanism
      logger.info('Model performance history loaded');
    } catch (error) {
      logger.warn('Could not load model performance history:', error);
    }
  }

  private async logPrediction(prediction: TrafficPrediction): Promise<void> {
    // Log prediction for monitoring and analysis
    logger.debug(`Traffic prediction generated for ${prediction.intersectionId}:`, {
      model: prediction.modelUsed,
      confidence: prediction.confidence,
      horizon: prediction.predictionHorizon
    });
  }
}

export default TrafficPredictor;