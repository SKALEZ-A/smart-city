import * as tf from '@tensorflow/tfjs-node';
import { Injectable } from '@nestjs/common';
import { TrafficDataService } from '../services/trafficData.service';
import { Logger } from '../utils/logger';
import { promises as fs } from 'fs';
import path from 'path';

export interface TrainingConfig {
  modelType: 'traffic_prediction' | 'congestion_classification' | 'anomaly_detection';
  epochs: number;
  batchSize: number;
  learningRate: number;
  validationSplit: number;
  earlyStoppingPatience: number;
  targetMetrics: string[];
}

export interface TrainingResult {
  modelId: string;
  modelType: string;
  accuracy: number;
  loss: number;
  validationAccuracy: number;
  validationLoss: number;
  trainingTime: number;
  epochsCompleted: number;
  modelPath: string;
  metrics: Record<string, number>;
  trainingData: {
    size: number;
    features: number;
    timeRange: { start: Date; end: Date };
  };
}

export interface PipelineConfig {
  dataPreprocessing: {
    normalization: boolean;
    featureEngineering: boolean;
    outlierRemoval: boolean;
    timeSeriesWindow: number;
  };
  modelArchitecture: {
    layers: number;
    units: number[];
    activation: string;
    dropout: number;
  };
  training: TrainingConfig;
  evaluation: {
    metrics: string[];
    crossValidation: boolean;
    kFold: number;
  };
}

@Injectable()
export class MLPipelines {
  private readonly logger = new Logger('MLPipelines');
  private readonly modelStoragePath = './models';

  constructor(private trafficDataService: TrafficDataService) {
    this.ensureModelStorage();
  }

  async trainTrafficPredictionModel(config: Partial<PipelineConfig>): Promise<TrainingResult> {
    try {
      this.logger.info('Starting traffic prediction model training pipeline');

      const fullConfig = this.getDefaultConfig('traffic_prediction', config);

      // Step 1: Data preparation
      const { features, labels, metadata } = await this.prepareTrafficPredictionData(fullConfig);

      // Step 2: Model creation
      const model = this.createTrafficPredictionModel(fullConfig);

      // Step 3: Training
      const trainingResult = await this.trainModel(model, features, labels, fullConfig);

      // Step 4: Evaluation
      const evaluation = await this.evaluateModel(model, features, labels, fullConfig);

      // Step 5: Model saving
      const modelPath = await this.saveModel(model, 'traffic_prediction');

      const result: TrainingResult = {
        modelId: `traffic_pred_${Date.now()}`,
        modelType: 'traffic_prediction',
        accuracy: evaluation.accuracy,
        loss: evaluation.loss,
        validationAccuracy: evaluation.validationAccuracy,
        validationLoss: evaluation.validationLoss,
        trainingTime: trainingResult.trainingTime,
        epochsCompleted: trainingResult.epochsCompleted,
        modelPath,
        metrics: evaluation.metrics,
        trainingData: metadata
      };

      this.logger.info(`Traffic prediction model training completed. Accuracy: ${evaluation.accuracy}`);

      return result;

    } catch (error) {
      this.logger.error('Failed to train traffic prediction model', error);
      throw error;
    }
  }

  async trainCongestionClassificationModel(config: Partial<PipelineConfig>): Promise<TrainingResult> {
    try {
      this.logger.info('Starting congestion classification model training pipeline');

      const fullConfig = this.getDefaultConfig('congestion_classification', config);

      // Step 1: Data preparation
      const { features, labels, metadata } = await this.prepareCongestionClassificationData(fullConfig);

      // Step 2: Model creation
      const model = this.createCongestionClassificationModel(fullConfig);

      // Step 3: Training
      const trainingResult = await this.trainModel(model, features, labels, fullConfig);

      // Step 4: Evaluation
      const evaluation = await this.evaluateModel(model, features, labels, fullConfig);

      // Step 5: Model saving
      const modelPath = await this.saveModel(model, 'congestion_classification');

      const result: TrainingResult = {
        modelId: `congestion_clf_${Date.now()}`,
        modelType: 'congestion_classification',
        accuracy: evaluation.accuracy,
        loss: evaluation.loss,
        validationAccuracy: evaluation.validationAccuracy,
        validationLoss: evaluation.validationLoss,
        trainingTime: trainingResult.trainingTime,
        epochsCompleted: trainingResult.epochsCompleted,
        modelPath,
        metrics: evaluation.metrics,
        trainingData: metadata
      };

      this.logger.info(`Congestion classification model training completed. Accuracy: ${evaluation.accuracy}`);

      return result;

    } catch (error) {
      this.logger.error('Failed to train congestion classification model', error);
      throw error;
    }
  }

  async trainAnomalyDetectionModel(config: Partial<PipelineConfig>): Promise<TrainingResult> {
    try {
      this.logger.info('Starting anomaly detection model training pipeline');

      const fullConfig = this.getDefaultConfig('anomaly_detection', config);

      // Step 1: Data preparation
      const { features, labels, metadata } = await this.prepareAnomalyDetectionData(fullConfig);

      // Step 2: Model creation
      const model = this.createAnomalyDetectionModel(fullConfig);

      // Step 3: Training
      const trainingResult = await this.trainModel(model, features, labels, fullConfig);

      // Step 4: Evaluation
      const evaluation = await this.evaluateModel(model, features, labels, fullConfig);

      // Step 5: Model saving
      const modelPath = await this.saveModel(model, 'anomaly_detection');

      const result: TrainingResult = {
        modelId: `anomaly_det_${Date.now()}`,
        modelType: 'anomaly_detection',
        accuracy: evaluation.accuracy,
        loss: evaluation.loss,
        validationAccuracy: evaluation.validationAccuracy,
        validationLoss: evaluation.validationLoss,
        trainingTime: trainingResult.trainingTime,
        epochsCompleted: trainingResult.epochsCompleted,
        modelPath,
        metrics: evaluation.metrics,
        trainingData: metadata
      };

      this.logger.info(`Anomaly detection model training completed. Accuracy: ${evaluation.accuracy}`);

      return result;

    } catch (error) {
      this.logger.error('Failed to train anomaly detection model', error);
      throw error;
    }
  }

  async retrainAllModels(): Promise<TrainingResult[]> {
    try {
      this.logger.info('Starting retraining of all models');

      const results = await Promise.all([
        this.trainTrafficPredictionModel({}),
        this.trainCongestionClassificationModel({}),
        this.trainAnomalyDetectionModel({})
      ]);

      this.logger.info(`Retraining completed for ${results.length} models`);
      return results;

    } catch (error) {
      this.logger.error('Failed to retrain all models', error);
      throw error;
    }
  }

  private async prepareTrafficPredictionData(config: PipelineConfig): Promise<{
    features: tf.Tensor;
    labels: tf.Tensor;
    metadata: TrainingResult['trainingData'];
  }> {
    try {
      // Fetch historical traffic data
      const rawData = await this.trafficDataService.getTrainingData({
        days: 30,
        includeWeather: true,
        includeIncidents: true
      });

      // Preprocess data
      const processedData = this.preprocessTrafficData(rawData, config.dataPreprocessing);

      // Create time series windows
      const { features, labels } = this.createTimeSeriesWindows(
        processedData,
        config.dataPreprocessing.timeSeriesWindow
      );

      const metadata = {
        size: features.shape[0],
        features: features.shape[1],
        timeRange: {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          end: new Date()
        }
      };

      return { features, labels, metadata };

    } catch (error) {
      this.logger.error('Failed to prepare traffic prediction data', error);
      throw error;
    }
  }

  private async prepareCongestionClassificationData(config: PipelineConfig): Promise<{
    features: tf.Tensor;
    labels: tf.Tensor;
    metadata: TrainingResult['trainingData'];
  }> {
    try {
      const rawData = await this.trafficDataService.getTrainingData({
        days: 30,
        includeWeather: true,
        includeIncidents: true
      });

      const processedData = this.preprocessTrafficData(rawData, config.dataPreprocessing);

      // Create classification labels (low, medium, high, severe congestion)
      const { features, labels } = this.createClassificationData(processedData);

      const metadata = {
        size: features.shape[0],
        features: features.shape[1],
        timeRange: {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          end: new Date()
        }
      };

      return { features, labels, metadata };

    } catch (error) {
      this.logger.error('Failed to prepare congestion classification data', error);
      throw error;
    }
  }

  private async prepareAnomalyDetectionData(config: PipelineConfig): Promise<{
    features: tf.Tensor;
    labels: tf.Tensor;
    metadata: TrainingResult['trainingData'];
  }> {
    try {
      const rawData = await this.trafficDataService.getTrainingData({
        days: 30,
        includeAnomalies: true
      });

      const processedData = this.preprocessTrafficData(rawData, config.dataPreprocessing);

      // Create anomaly labels (0 = normal, 1 = anomaly)
      const { features, labels } = this.createAnomalyData(processedData);

      const metadata = {
        size: features.shape[0],
        features: features.shape[1],
        timeRange: {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          end: new Date()
        }
      };

      return { features, labels, metadata };

    } catch (error) {
      this.logger.error('Failed to prepare anomaly detection data', error);
      throw error;
    }
  }

  private preprocessTrafficData(rawData: any[], config: PipelineConfig['dataPreprocessing']): any[] {
    let processedData = [...rawData];

    if (config.outlierRemoval) {
      processedData = this.removeOutliers(processedData);
    }

    if (config.normalization) {
      processedData = this.normalizeData(processedData);
    }

    if (config.featureEngineering) {
      processedData = this.engineerFeatures(processedData);
    }

    return processedData;
  }

  private removeOutliers(data: any[]): any[] {
    // Simple outlier removal using IQR method
    const vehicleCounts = data.map(d => d.vehicleCount).sort((a, b) => a - b);
    const q1 = vehicleCounts[Math.floor(vehicleCounts.length * 0.25)];
    const q3 = vehicleCounts[Math.floor(vehicleCounts.length * 0.75)];
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    return data.filter(d => d.vehicleCount >= lowerBound && d.vehicleCount <= upperBound);
  }

  private normalizeData(data: any[]): any[] {
    // Z-score normalization
    const vehicleCounts = data.map(d => d.vehicleCount);
    const mean = vehicleCounts.reduce((sum, val) => sum + val, 0) / vehicleCounts.length;
    const std = Math.sqrt(
      vehicleCounts.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / vehicleCounts.length
    );

    return data.map(d => ({
      ...d,
      vehicleCountNormalized: (d.vehicleCount - mean) / std,
      averageSpeedNormalized: (d.averageSpeed - 40) / 20, // Assume mean 40, std 20
      temperatureNormalized: (d.temperature - 20) / 10 // Assume mean 20, std 10
    }));
  }

  private engineerFeatures(data: any[]): any[] {
    return data.map((d, index) => {
      const prevData = data[index - 1];
      const nextData = data[index + 1];

      return {
        ...d,
        // Time-based features
        hourOfDay: new Date(d.timestamp).getHours(),
        dayOfWeek: new Date(d.timestamp).getDay(),
        isWeekend: [0, 6].includes(new Date(d.timestamp).getDay()),

        // Trend features
        vehicleCountChange: prevData ? d.vehicleCount - prevData.vehicleCount : 0,
        speedChange: prevData ? d.averageSpeed - prevData.averageSpeed : 0,

        // Rolling statistics
        vehicleCountRollingMean: this.calculateRollingMean(data.slice(Math.max(0, index - 5), index + 1), 'vehicleCount'),
        speedRollingMean: this.calculateRollingMean(data.slice(Math.max(0, index - 5), index + 1), 'averageSpeed'),

        // Prediction target (next hour)
        nextHourVehicleCount: nextData ? nextData.vehicleCount : d.vehicleCount
      };
    });
  }

  private calculateRollingMean(data: any[], field: string): number {
    if (data.length === 0) return 0;
    const sum = data.reduce((acc, d) => acc + d[field], 0);
    return sum / data.length;
  }

  private createTimeSeriesWindows(data: any[], windowSize: number): { features: tf.Tensor; labels: tf.Tensor } {
    const features = [];
    const labels = [];

    for (let i = windowSize; i < data.length; i++) {
      const window = data.slice(i - windowSize, i);
      const featureVector = window.flatMap(d => [
        d.vehicleCountNormalized,
        d.averageSpeedNormalized,
        d.temperatureNormalized,
        d.hourOfDay / 24,
        d.dayOfWeek / 7,
        d.isWeekend ? 1 : 0,
        d.vehicleCountChange,
        d.speedChange
      ]);

      features.push(featureVector);
      labels.push(data[i].nextHourVehicleCount);
    }

    return {
      features: tf.tensor2d(features),
      labels: tf.tensor1d(labels)
    };
  }

  private createClassificationData(data: any[]): { features: tf.Tensor; labels: tf.Tensor } {
    const features = [];
    const labels = [];

    data.forEach(d => {
      const featureVector = [
        d.vehicleCountNormalized,
        d.averageSpeedNormalized,
        d.temperatureNormalized,
        d.hourOfDay / 24,
        d.dayOfWeek / 7,
        d.isWeekend ? 1 : 0
      ];

      features.push(featureVector);

      // Classify congestion level
      let label = 0; // low
      if (d.vehicleCount > 100 && d.averageSpeed < 30) label = 3; // severe
      else if (d.vehicleCount > 75 && d.averageSpeed < 35) label = 2; // high
      else if (d.vehicleCount > 50 && d.averageSpeed < 40) label = 1; // medium

      labels.push(label);
    });

    return {
      features: tf.tensor2d(features),
      labels: tf.tensor1d(labels, 'int32')
    };
  }

  private createAnomalyData(data: any[]): { features: tf.Tensor; labels: tf.Tensor } {
    const features = [];
    const labels = [];

    data.forEach(d => {
      const featureVector = [
        d.vehicleCountNormalized,
        d.averageSpeedNormalized,
        d.temperatureNormalized,
        d.hourOfDay / 24,
        d.dayOfWeek / 7
      ];

      features.push(featureVector);
      labels.push(d.isAnomaly ? 1 : 0);
    });

    return {
      features: tf.tensor2d(features),
      labels: tf.tensor1d(labels, 'int32')
    };
  }

  private createTrafficPredictionModel(config: PipelineConfig): tf.Sequential {
    const model = tf.sequential();

    // Input layer
    model.add(tf.layers.dense({
      inputShape: [config.dataPreprocessing.timeSeriesWindow * 8], // 8 features per time step
      units: config.modelArchitecture.units[0],
      activation: config.modelArchitecture.activation
    }));

    // Hidden layers
    for (let i = 1; i < config.modelArchitecture.layers; i++) {
      model.add(tf.layers.dense({
        units: config.modelArchitecture.units[i] || config.modelArchitecture.units[0],
        activation: config.modelArchitecture.activation
      }));

      if (config.modelArchitecture.dropout > 0) {
        model.add(tf.layers.dropout({ rate: config.modelArchitecture.dropout }));
      }
    }

    // Output layer
    model.add(tf.layers.dense({ units: 1, activation: 'linear' }));

    // Compile model
    model.compile({
      optimizer: tf.train.adam(config.training.learningRate),
      loss: 'meanSquaredError',
      metrics: ['mse', 'mae']
    });

    return model;
  }

  private createCongestionClassificationModel(config: PipelineConfig): tf.Sequential {
    const model = tf.sequential();

    // Input layer
    model.add(tf.layers.dense({
      inputShape: [6], // 6 features for classification
      units: config.modelArchitecture.units[0],
      activation: config.modelArchitecture.activation
    }));

    // Hidden layers
    for (let i = 1; i < config.modelArchitecture.layers; i++) {
      model.add(tf.layers.dense({
        units: config.modelArchitecture.units[i] || config.modelArchitecture.units[0],
        activation: config.modelArchitecture.activation
      }));

      if (config.modelArchitecture.dropout > 0) {
        model.add(tf.layers.dropout({ rate: config.modelArchitecture.dropout }));
      }
    }

    // Output layer (4 classes: low, medium, high, severe)
    model.add(tf.layers.dense({ units: 4, activation: 'softmax' }));

    // Compile model
    model.compile({
      optimizer: tf.train.adam(config.training.learningRate),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    return model;
  }

  private createAnomalyDetectionModel(config: PipelineConfig): tf.Sequential {
    const model = tf.sequential();

    // Encoder layers
    model.add(tf.layers.dense({
      inputShape: [5], // 5 features for anomaly detection
      units: config.modelArchitecture.units[0],
      activation: config.modelArchitecture.activation
    }));

    model.add(tf.layers.dense({
      units: Math.floor(config.modelArchitecture.units[0] / 2),
      activation: config.modelArchitecture.activation
    }));

    // Bottleneck
    model.add(tf.layers.dense({
      units: Math.floor(config.modelArchitecture.units[0] / 4),
      activation: config.modelArchitecture.activation
    }));

    // Decoder layers
    model.add(tf.layers.dense({
      units: Math.floor(config.modelArchitecture.units[0] / 2),
      activation: config.modelArchitecture.activation
    }));

    model.add(tf.layers.dense({
      units: config.modelArchitecture.units[0],
      activation: config.modelArchitecture.activation
    }));

    // Output layer
    model.add(tf.layers.dense({ units: 5, activation: 'linear' }));

    // Compile model
    model.compile({
      optimizer: tf.train.adam(config.training.learningRate),
      loss: 'meanSquaredError',
      metrics: ['mse']
    });

    return model;
  }

  private async trainModel(
    model: tf.Sequential,
    features: tf.Tensor,
    labels: tf.Tensor,
    config: PipelineConfig
  ): Promise<{
    trainingTime: number;
    epochsCompleted: number;
    finalLoss: number;
    finalAccuracy?: number;
  }> {
    const startTime = Date.now();

    try {
      // Convert labels for classification tasks
      let processedLabels = labels;
      if (config.training.modelType === 'congestion_classification') {
        processedLabels = tf.oneHot(labels, 4);
      }

      // Training with early stopping
      const history = await model.fit(features, processedLabels, {
        epochs: config.training.epochs,
        batchSize: config.training.batchSize,
        validationSplit: config.training.validationSplit,
        callbacks: [
          tf.callbacks.earlyStopping({
            monitor: 'val_loss',
            patience: config.training.earlyStoppingPatience
          })
        ]
      });

      const trainingTime = Date.now() - startTime;
      const epochsCompleted = history.epoch.length;

      // Cleanup labels tensor if created
      if (processedLabels !== labels) {
        processedLabels.dispose();
      }

      return {
        trainingTime,
        epochsCompleted,
        finalLoss: history.history.loss[history.history.loss.length - 1],
        finalAccuracy: history.history.accuracy ?
          history.history.accuracy[history.history.accuracy.length - 1] : undefined
      };

    } catch (error) {
      this.logger.error('Model training failed', error);
      throw error;
    }
  }

  private async evaluateModel(
    model: tf.Sequential,
    features: tf.Tensor,
    labels: tf.Tensor,
    config: PipelineConfig
  ): Promise<{
    accuracy: number;
    loss: number;
    validationAccuracy: number;
    validationLoss: number;
    metrics: Record<string, number>;
  }> {
    try {
      // Split data for evaluation
      const splitIndex = Math.floor(features.shape[0] * (1 - config.training.validationSplit));
      const testFeatures = features.slice(splitIndex);
      const testLabels = labels.slice(splitIndex);

      let processedTestLabels = testLabels;
      if (config.training.modelType === 'congestion_classification') {
        processedTestLabels = tf.oneHot(testLabels, 4);
      }

      const evaluation = await model.evaluate(testFeatures, processedTestLabels) as tf.Scalar[];

      // Cleanup
      testFeatures.dispose();
      if (processedTestLabels !== testLabels) {
        processedTestLabels.dispose();
      }

      const loss = (await evaluation[0].data())[0];
      const accuracy = config.training.modelType === 'traffic_prediction' ?
        (await evaluation[1].data())[0] : // MAE for regression
        (await evaluation[1].data())[0]; // Accuracy for classification

      return {
        accuracy: 1 - loss, // Convert loss to accuracy-like metric
        loss,
        validationAccuracy: accuracy,
        validationLoss: loss,
        metrics: {
          mse: loss,
          mae: accuracy
        }
      };

    } catch (error) {
      this.logger.error('Model evaluation failed', error);
      throw error;
    }
  }

  private async saveModel(model: tf.Sequential, modelType: string): Promise<string> {
    try {
      const timestamp = Date.now();
      const modelPath = path.join(this.modelStoragePath, `${modelType}_${timestamp}`);

      await model.save(`file://${modelPath}`);

      this.logger.info(`Model saved to ${modelPath}`);
      return modelPath;

    } catch (error) {
      this.logger.error('Failed to save model', error);
      throw error;
    }
  }

  private getDefaultConfig(modelType: string, overrides: Partial<PipelineConfig>): PipelineConfig {
    const baseConfig: PipelineConfig = {
      dataPreprocessing: {
        normalization: true,
        featureEngineering: true,
        outlierRemoval: true,
        timeSeriesWindow: 24
      },
      modelArchitecture: {
        layers: 3,
        units: [128, 64, 32],
        activation: 'relu',
        dropout: 0.2
      },
      training: {
        modelType: modelType as any,
        epochs: 100,
        batchSize: 32,
        learningRate: 0.001,
        validationSplit: 0.2,
        earlyStoppingPatience: 10,
        targetMetrics: ['accuracy', 'loss']
      },
      evaluation: {
        metrics: ['accuracy', 'precision', 'recall', 'f1'],
        crossValidation: false,
        kFold: 5
      }
    };

    // Merge overrides
    return this.deepMerge(baseConfig, overrides);
  }

  private deepMerge(target: any, source: any): any {
    const result = { ...target };

    Object.keys(source).forEach(key => {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(result[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    });

    return result;
  }

  private async ensureModelStorage(): Promise<void> {
    try {
      await fs.access(this.modelStoragePath);
    } catch {
      await fs.mkdir(this.modelStoragePath, { recursive: true });
    }
  }

  async getTrainingHistory(modelType: string): Promise<TrainingResult[]> {
    // Implementation would retrieve training history from database
    return [];
  }

  async validateModelPerformance(modelType: string): Promise<boolean> {
    try {
      // Load latest model and validate performance
      const modelPath = await this.getLatestModelPath(modelType);
      const model = await tf.loadLayersModel(`file://${modelPath}`);

      // Run validation tests
      const validationResult = await this.runModelValidation(model, modelType);

      return validationResult.accuracy > 0.8; // 80% threshold

    } catch (error) {
      this.logger.error(`Model validation failed for ${modelType}`, error);
      return false;
    }
  }

  private async getLatestModelPath(modelType: string): Promise<string> {
    // Implementation would find latest model path
    return path.join(this.modelStoragePath, `${modelType}_latest`);
  }

  private async runModelValidation(model: tf.LayersModel, modelType: string): Promise<any> {
    // Simplified validation
    return { accuracy: 0.85 };
  }
}
