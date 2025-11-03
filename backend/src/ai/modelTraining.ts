import * as tf from '@tensorflow/tfjs-node';
import { TrafficData } from '../models/TrafficData';
import { Intersection } from '../models/Intersection';
import logger from '../utils/logger';
import * as fs from 'fs';
import * as path from 'path';

export interface TrainingData {
  features: number[][];
  labels: number[][];
  timestamps: Date[];
  metadata: {
    intersectionId: string;
    dataPoints: number;
    timeRange: { start: Date; end: Date };
  };
}

export interface ModelMetrics {
  loss: number;
  accuracy?: number;
  mse?: number;
  mae?: number;
  validationLoss?: number;
  validationAccuracy?: number;
}

export interface TrainedModel {
  model: tf.LayersModel;
  metrics: ModelMetrics;
  metadata: {
    modelType: string;
    version: string;
    trainingDataSize: number;
    trainingDuration: number;
    createdAt: Date;
    hyperparameters: any;
  };
}

export class TrafficModelTrainer {
  private modelsDir = path.join(__dirname, '../../models');
  private readonly BATCH_SIZE = 32;
  private readonly EPOCHS = 50;
  private readonly VALIDATION_SPLIT = 0.2;

  constructor() {
    // Ensure models directory exists
    if (!fs.existsSync(this.modelsDir)) {
      fs.mkdirSync(this.modelsDir, { recursive: true });
    }
  }

  async trainCongestionPredictionModel(
    intersectionId: string,
    timeRange: { start: Date; end: Date }
  ): Promise<TrainedModel> {
    try {
      logger.info(`Training congestion prediction model for intersection ${intersectionId}`);

      // Prepare training data
      const trainingData = await this.prepareCongestionTrainingData(intersectionId, timeRange);

      // Create and compile model
      const model = this.createCongestionModel(trainingData.features[0].length);

      // Train model
      const startTime = Date.now();
      const history = await this.trainModel(model, trainingData);
      const trainingDuration = Date.now() - startTime;

      // Evaluate model
      const metrics = await this.evaluateModel(model, trainingData);

      // Create trained model object
      const trainedModel: TrainedModel = {
        model,
        metrics,
        metadata: {
          modelType: 'congestion_prediction',
          version: `1.0.${Date.now()}`,
          trainingDataSize: trainingData.features.length,
          trainingDuration,
          createdAt: new Date(),
          hyperparameters: {
            batchSize: this.BATCH_SIZE,
            epochs: this.EPOCHS,
            validationSplit: this.VALIDATION_SPLIT,
            learningRate: 0.001,
            layers: [128, 64, 32, 1],
          },
        },
      };

      // Save model
      await this.saveModel(trainedModel, `congestion_${intersectionId}`);

      logger.info(`Congestion model trained successfully for ${intersectionId}`);
      return trainedModel;

    } catch (error) {
      logger.error('Congestion model training failed:', error);
      throw error;
    }
  }

  async trainTravelTimePredictionModel(
    intersectionId: string,
    timeRange: { start: Date; end: Date }
  ): Promise<TrainedModel> {
    try {
      logger.info(`Training travel time prediction model for intersection ${intersectionId}`);

      const trainingData = await this.prepareTravelTimeTrainingData(intersectionId, timeRange);
      const model = this.createTravelTimeModel(trainingData.features[0].length);

      const startTime = Date.now();
      const history = await this.trainModel(model, trainingData);
      const trainingDuration = Date.now() - startTime;

      const metrics = await this.evaluateModel(model, trainingData);

      const trainedModel: TrainedModel = {
        model,
        metrics,
        metadata: {
          modelType: 'travel_time_prediction',
          version: `1.0.${Date.now()}`,
          trainingDataSize: trainingData.features.length,
          trainingDuration,
          createdAt: new Date(),
          hyperparameters: {
            batchSize: this.BATCH_SIZE,
            epochs: this.EPOCHS,
            validationSplit: this.VALIDATION_SPLIT,
            learningRate: 0.001,
            architecture: 'LSTM',
          },
        },
      };

      await this.saveModel(trainedModel, `travel_time_${intersectionId}`);
      return trainedModel;

    } catch (error) {
      logger.error('Travel time model training failed:', error);
      throw error;
    }
  }

  async trainIncidentDetectionModel(
    timeRange: { start: Date; end: Date }
  ): Promise<TrainedModel> {
    try {
      logger.info('Training incident detection model');

      const trainingData = await this.prepareIncidentTrainingData(timeRange);
      const model = this.createIncidentDetectionModel(trainingData.features[0].length);

      const startTime = Date.now();
      const history = await this.trainModel(model, trainingData);
      const trainingDuration = Date.now() - startTime;

      const metrics = await this.evaluateModel(model, trainingData);

      const trainedModel: TrainedModel = {
        model,
        metrics,
        metadata: {
          modelType: 'incident_detection',
          version: `1.0.${Date.now()}`,
          trainingDataSize: trainingData.features.length,
          trainingDuration,
          createdAt: new Date(),
          hyperparameters: {
            batchSize: this.BATCH_SIZE,
            epochs: this.EPOCHS,
            validationSplit: this.VALIDATION_SPLIT,
            learningRate: 0.001,
            architecture: 'CNN',
          },
        },
      };

      await this.saveModel(trainedModel, 'incident_detection');
      return trainedModel;

    } catch (error) {
      logger.error('Incident detection model training failed:', error);
      throw error;
    }
  }

  async trainRouteOptimizationModel(
    timeRange: { start: Date; end: Date }
  ): Promise<TrainedModel> {
    try {
      logger.info('Training route optimization model');

      const trainingData = await this.prepareRouteTrainingData(timeRange);
      const model = this.createRouteOptimizationModel(trainingData.features[0].length);

      const startTime = Date.now();
      const history = await this.trainModel(model, trainingData);
      const trainingDuration = Date.now() - startTime;

      const metrics = await this.evaluateModel(model, trainingData);

      const trainedModel: TrainedModel = {
        model,
        metrics,
        metadata: {
          modelType: 'route_optimization',
          version: `1.0.${Date.now()}`,
          trainingDataSize: trainingData.features.length,
          trainingDuration,
          createdAt: new Date(),
          hyperparameters: {
            batchSize: this.BATCH_SIZE,
            epochs: this.EPOCHS,
            validationSplit: this.VALIDATION_SPLIT,
            learningRate: 0.001,
            architecture: 'Graph Neural Network inspired',
          },
        },
      };

      await this.saveModel(trainedModel, 'route_optimization');
      return trainedModel;

    } catch (error) {
      logger.error('Route optimization model training failed:', error);
      throw error;
    }
  }

  private async prepareCongestionTrainingData(
    intersectionId: string,
    timeRange: { start: Date; end: Date }
  ): Promise<TrainingData> {
    const trafficData = await TrafficData.find({
      intersectionId,
      timestamp: { $gte: timeRange.start, $lte: timeRange.end }
    }).sort({ timestamp: 1 });

    const features: number[][] = [];
    const labels: number[][] = [];
    const timestamps: Date[] = [];

    // Create sliding window features (last 24 hours predict next hour)
    for (let i = 24; i < trafficData.length; i++) {
      const windowData = trafficData.slice(i - 24, i);
      const nextHourData = trafficData[i];

      // Features: vehicle count, speed, congestion level for last 24 hours
      const feature = windowData.flatMap(data => [
        data.vehicleCount,
        data.averageSpeed,
        this.congestionLevelToNumber(data.congestionLevel),
        data.temperature || 20,
        data.weatherCondition === 'clear' ? 1 : 0,
        data.weatherCondition === 'rain' ? 1 : 0,
        data.weatherCondition === 'snow' ? 1 : 0,
      ]);

      // Label: congestion level for next hour
      const label = [this.congestionLevelToNumber(nextHourData.congestionLevel)];

      features.push(feature);
      labels.push(label);
      timestamps.push(nextHourData.timestamp);
    }

    return {
      features,
      labels,
      timestamps,
      metadata: {
        intersectionId,
        dataPoints: features.length,
        timeRange,
      },
    };
  }

  private async prepareTravelTimeTrainingData(
    intersectionId: string,
    timeRange: { start: Date; end: Date }
  ): Promise<TrainingData> {
    const trafficData = await TrafficData.find({
      intersectionId,
      timestamp: { $gte: timeRange.start, $lte: timeRange.end }
    }).sort({ timestamp: 1 });

    const features: number[][] = [];
    const labels: number[][] = [];
    const timestamps: Date[] = [];

    // LSTM input: 24 time steps, 8 features each
    for (let i = 24; i < trafficData.length; i++) {
      const sequence = trafficData.slice(i - 24, i);
      const nextData = trafficData[i];

      const feature = sequence.map(data => [
        data.vehicleCount / 100, // Normalize
        data.averageSpeed / 100,
        this.congestionLevelToNumber(data.congestionLevel) / 100,
        (data.temperature || 20) / 50,
        data.humidity ? data.humidity / 100 : 0.5,
        data.precipitation || 0,
        data.timestamp.getHours() / 24, // Hour of day
        data.timestamp.getDay() / 7, // Day of week
      ]);

      features.push(feature.flat());
      labels.push([nextData.travelTime / 300]); // Normalize to 0-1 (assuming max 5 min)
      timestamps.push(nextData.timestamp);
    }

    return {
      features,
      labels,
      timestamps,
      metadata: {
        intersectionId,
        dataPoints: features.length,
        timeRange,
      },
    };
  }

  private async prepareIncidentTrainingData(
    timeRange: { start: Date; end: Date }
  ): Promise<TrainingData> {
    const trafficData = await TrafficData.find({
      timestamp: { $gte: timeRange.start, $lte: timeRange.end }
    }).sort({ timestamp: 1 });

    const features: number[][] = [];
    const labels: number[][] = [];
    const timestamps: Date[] = [];

    // CNN input: 60 minutes of 5 traffic metrics
    for (let i = 60; i < trafficData.length; i++) {
      const sequence = trafficData.slice(i - 60, i);

      const feature = sequence.map(data => [
        data.vehicleCount,
        data.averageSpeed,
        data.queueLength,
        data.travelTime,
        data.incidentDetected ? 1 : 0,
      ]);

      // Label: incident in next hour
      const nextHourData = trafficData.slice(i, i + 60);
      const hasIncident = nextHourData.some(d => d.incidentDetected);
      const label = [hasIncident ? 1 : 0];

      features.push(feature.flat());
      labels.push(label);
      timestamps.push(trafficData[i].timestamp);
    }

    return {
      features,
      labels,
      timestamps,
      metadata: {
        intersectionId: 'all',
        dataPoints: features.length,
        timeRange,
      },
    };
  }

  private async prepareRouteTrainingData(
    timeRange: { start: Date; end: Date }
  ): Promise<TrainingData> {
    // This would require route data - simplified mock implementation
    const features: number[][] = [];
    const labels: number[][] = [];
    const timestamps: Date[] = [];

    // Mock route features and optimization scores
    for (let i = 0; i < 1000; i++) {
      const feature = [
        Math.random() * 100, // distance
        Math.random() * 50,  // traffic density
        Math.random() * 24,  // hour of day
        Math.random() * 7,   // day of week
        Math.random(),       // weather factor
        Math.random() * 10,  // road conditions
      ];

      const label = [
        Math.random(), // duration score
        Math.random(), // congestion score
        Math.random(), // reliability score
      ];

      features.push(feature);
      labels.push(label);
      timestamps.push(new Date(timeRange.start.getTime() + Math.random() * (timeRange.end.getTime() - timeRange.start.getTime())));
    }

    return {
      features,
      labels,
      timestamps,
      metadata: {
        intersectionId: 'routes',
        dataPoints: features.length,
        timeRange,
      },
    };
  }

  private createCongestionModel(inputShape: number): tf.LayersModel {
    const model = tf.sequential();

    model.add(tf.layers.dense({
      inputShape: [inputShape],
      units: 128,
      activation: 'relu',
      kernelRegularizer: tf.regularizers.l2({ l2: 0.01 })
    }));

    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae', 'mse'],
    });

    return model;
  }

  private createTravelTimeModel(inputShape: number): tf.LayersModel {
    const model = tf.sequential();

    // Reshape for LSTM: [batch, timesteps, features]
    model.add(tf.layers.reshape({
      targetShape: [24, 8], // 24 timesteps, 8 features
      inputShape: [inputShape]
    }));

    model.add(tf.layers.lstm({
      units: 64,
      returnSequences: false,
      dropout: 0.2,
      recurrentDropout: 0.2,
    }));

    model.add(tf.layers.dense({ units: 32, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 1, activation: 'linear' }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae', 'mse'],
    });

    return model;
  }

  private createIncidentDetectionModel(inputShape: number): tf.LayersModel {
    const model = tf.sequential();

    // Reshape for CNN: [batch, timesteps, features, channels]
    model.add(tf.layers.reshape({
      targetShape: [60, 5, 1], // 60 timesteps, 5 features, 1 channel
      inputShape: [inputShape]
    }));

    model.add(tf.layers.conv2d({
      filters: 32,
      kernelSize: [3, 3],
      activation: 'relu',
      padding: 'same',
    }));

    model.add(tf.layers.maxPooling2d({ poolSize: [2, 2] }));
    model.add(tf.layers.dropout({ rate: 0.25 }));

    model.add(tf.layers.conv2d({
      filters: 64,
      kernelSize: [3, 3],
      activation: 'relu',
      padding: 'same',
    }));

    model.add(tf.layers.maxPooling2d({ poolSize: [2, 2] }));
    model.add(tf.layers.dropout({ rate: 0.25 }));

    model.add(tf.layers.flatten());
    model.add(tf.layers.dense({ units: 128, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.5 }));
    model.add(tf.layers.dense({ units: 1, activation: 'sigmoid' }));

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy', 'precision', 'recall'],
    });

    return model;
  }

  private createRouteOptimizationModel(inputShape: number): tf.LayersModel {
    const model = tf.sequential();

    model.add(tf.layers.dense({
      inputShape: [inputShape],
      units: 256,
      activation: 'relu',
      kernelRegularizer: tf.regularizers.l2({ l2: 0.01 })
    }));

    model.add(tf.layers.dropout({ rate: 0.3 }));
    model.add(tf.layers.dense({ units: 128, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.3 }));
    model.add(tf.layers.dense({ units: 64, activation: 'relu' }));
    model.add(tf.layers.dropout({ rate: 0.2 }));
    model.add(tf.layers.dense({ units: 3, activation: 'sigmoid' })); // duration, congestion, reliability scores

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['mae', 'mse'],
    });

    return model;
  }

  private async trainModel(model: tf.LayersModel, data: TrainingData): Promise<any> {
    const xs = tf.tensor2d(data.features);
    const ys = tf.tensor2d(data.labels);

    const history = await model.fit(xs, ys, {
      epochs: this.EPOCHS,
      batchSize: this.BATCH_SIZE,
      validationSplit: this.VALIDATION_SPLIT,
      callbacks: {
        onEpochEnd: (epoch, logs) => {
          if (epoch % 10 === 0) {
            logger.debug(`Epoch ${epoch}: loss = ${logs?.loss?.toFixed(4)}, val_loss = ${logs?.val_loss?.toFixed(4)}`);
          }
        },
      },
    });

    // Clean up tensors
    xs.dispose();
    ys.dispose();

    return history;
  }

  private async evaluateModel(model: tf.LayersModel, data: TrainingData): Promise<ModelMetrics> {
    const xs = tf.tensor2d(data.features);
    const ys = tf.tensor2d(data.labels);

    const result = model.evaluate(xs, ys) as tf.Tensor[];

    const metrics: ModelMetrics = {
      loss: (await result[0].data())[0],
    };

    // Add additional metrics based on model type
    if (result.length > 1) {
      metrics.mae = (await result[1].data())[0];
    }
    if (result.length > 2) {
      metrics.mse = (await result[2].data())[0];
    }

    // Clean up
    result.forEach(tensor => tensor.dispose());
    xs.dispose();
    ys.dispose();

    return metrics;
  }

  private async saveModel(model: TrainedModel, name: string): Promise<void> {
    const modelPath = path.join(this.modelsDir, `${name}_${model.metadata.version}`);

    try {
      await model.model.save(`file://${modelPath}`);

      // Save metadata
      const metadataPath = path.join(modelPath, 'metadata.json');
      const metadata = {
        ...model.metadata,
        metrics: model.metrics,
        savedAt: new Date(),
      };

      fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
      logger.info(`Model saved to ${modelPath}`);

    } catch (error) {
      logger.error('Failed to save model:', error);
      throw error;
    }
  }

  async loadModel(name: string, version?: string): Promise<TrainedModel | null> {
    try {
      const modelDir = version ?
        path.join(this.modelsDir, `${name}_${version}`) :
        this.getLatestModelVersion(name);

      if (!modelDir || !fs.existsSync(modelDir)) {
        return null;
      }

      const model = await tf.loadLayersModel(`file://${modelDir}/model.json`);

      // Load metadata
      const metadataPath = path.join(modelDir, 'metadata.json');
      const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));

      return {
        model,
        metrics: metadata.metrics,
        metadata: {
          ...metadata,
          createdAt: new Date(metadata.createdAt),
        },
      };

    } catch (error) {
      logger.error('Failed to load model:', error);
      return null;
    }
  }

  private getLatestModelVersion(name: string): string | null {
    try {
      const modelDirs = fs.readdirSync(this.modelsDir)
        .filter(dir => dir.startsWith(`${name}_`))
        .sort()
        .reverse();

      return modelDirs.length > 0 ? path.join(this.modelsDir, modelDirs[0]) : null;
    } catch (error) {
      return null;
    }
  }

  private congestionLevelToNumber(level: string): number {
    switch (level) {
      case 'low': return 25;
      case 'medium': return 50;
      case 'high': return 75;
      case 'severe': return 100;
      default: return 0;
    }
  }

  // Public methods for model management
  async listModels(): Promise<string[]> {
    try {
      return fs.readdirSync(this.modelsDir).filter(dir =>
        fs.statSync(path.join(this.modelsDir, dir)).isDirectory()
      );
    } catch (error) {
      return [];
    }
  }

  async deleteModel(name: string, version: string): Promise<boolean> {
    try {
      const modelPath = path.join(this.modelsDir, `${name}_${version}`);
      if (fs.existsSync(modelPath)) {
        fs.rmSync(modelPath, { recursive: true, force: true });
        return true;
      }
      return false;
    } catch (error) {
      logger.error('Failed to delete model:', error);
      return false;
    }
  }

  async getModelPerformance(name: string, version?: string): Promise<ModelMetrics | null> {
    const model = await this.loadModel(name, version);
    return model ? model.metrics : null;
  }

  // Batch training method
  async trainAllModels(): Promise<void> {
    try {
      logger.info('Starting batch model training...');

      const intersections = await Intersection.find({}, 'id');
      const timeRange = {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        end: new Date(),
      };

      // Train individual intersection models
      for (const intersection of intersections) {
        try {
          await this.trainCongestionPredictionModel(intersection.id, timeRange);
          await this.trainTravelTimePredictionModel(intersection.id, timeRange);
        } catch (error) {
          logger.error(`Failed to train models for intersection ${intersection.id}:`, error);
        }
      }

      // Train global models
      await this.trainIncidentDetectionModel(timeRange);
      await this.trainRouteOptimizationModel(timeRange);

      logger.info('Batch model training completed');

    } catch (error) {
      logger.error('Batch model training failed:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const modelTrainer = new TrafficModelTrainer();
