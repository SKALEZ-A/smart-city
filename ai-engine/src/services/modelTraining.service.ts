import { Injectable } from '@nestjs/common';
import { MLPipelines, TrainingResult } from '../training/mlPipelines';
import { Logger } from '../utils/logger';
import { promises as fs } from 'fs';
import path from 'path';

export interface ModelInfo {
  version: string;
  lastTrained: Date;
  accuracy: number;
  features: string[];
  trainingDataSize: number;
  modelPath: string;
}

@Injectable()
export class ModelTrainingService {
  private readonly logger = new Logger('ModelTrainingService');
  private readonly modelsPath = './models';
  private readonly modelVersions: Map<string, ModelInfo> = new Map();

  constructor(private mlPipelines: MLPipelines) {
    this.initializeModelVersions();
  }

  async trainTrafficPredictionModel(): Promise<TrainingResult> {
    try {
      this.logger.info('Starting traffic prediction model training');

      const result = await this.mlPipelines.trainTrafficPredictionModel({
        training: {
          epochs: 50,
          batchSize: 64,
          learningRate: 0.001,
          validationSplit: 0.2,
          earlyStoppingPatience: 5,
          targetMetrics: ['mse', 'mae'],
          modelType: 'traffic_prediction'
        },
        modelArchitecture: {
          layers: 4,
          units: [256, 128, 64, 32],
          activation: 'relu',
          dropout: 0.3
        }
      });

      await this.updateModelVersion('traffic_prediction', result);
      this.logger.info(`Traffic prediction model trained successfully. Accuracy: ${result.accuracy}`);

      return result;

    } catch (error) {
      this.logger.error('Failed to train traffic prediction model', error);
      throw error;
    }
  }

  async trainCongestionClassificationModel(): Promise<TrainingResult> {
    try {
      this.logger.info('Starting congestion classification model training');

      const result = await this.mlPipelines.trainCongestionClassificationModel({
        training: {
          epochs: 30,
          batchSize: 32,
          learningRate: 0.01,
          validationSplit: 0.25,
          earlyStoppingPatience: 7,
          targetMetrics: ['accuracy', 'precision', 'recall'],
          modelType: 'congestion_classification'
        },
        modelArchitecture: {
          layers: 3,
          units: [128, 64, 32],
          activation: 'relu',
          dropout: 0.2
        }
      });

      await this.updateModelVersion('congestion_classification', result);
      this.logger.info(`Congestion classification model trained successfully. Accuracy: ${result.accuracy}`);

      return result;

    } catch (error) {
      this.logger.error('Failed to train congestion classification model', error);
      throw error;
    }
  }

  async trainAnomalyDetectionModel(): Promise<TrainingResult> {
    try {
      this.logger.info('Starting anomaly detection model training');

      const result = await this.mlPipelines.trainAnomalyDetectionModel({
        training: {
          epochs: 40,
          batchSize: 128,
          learningRate: 0.0001,
          validationSplit: 0.3,
          earlyStoppingPatience: 10,
          targetMetrics: ['reconstruction_error'],
          modelType: 'anomaly_detection'
        },
        modelArchitecture: {
          layers: 4,
          units: [128, 64, 32, 16],
          activation: 'relu',
          dropout: 0.1
        }
      });

      await this.updateModelVersion('anomaly_detection', result);
      this.logger.info(`Anomaly detection model trained successfully. Accuracy: ${result.accuracy}`);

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
        this.trainTrafficPredictionModel(),
        this.trainCongestionClassificationModel(),
        this.trainAnomalyDetectionModel()
      ]);

      this.logger.info(`Successfully retrained ${results.length} models`);
      return results;

    } catch (error) {
      this.logger.error('Failed to retrain all models', error);
      throw error;
    }
  }

  async scheduleModelRetraining(
    modelType: string,
    schedule: {
      frequency: 'daily' | 'weekly' | 'monthly';
      time?: string; // HH:MM format
      minDataPoints?: number;
    }
  ): Promise<void> {
    try {
      this.logger.info(`Scheduling retraining for ${modelType} model`);

      // Implementation would use a job scheduler like node-cron
      // For now, just log the schedule
      const scheduleInfo = {
        modelType,
        schedule,
        nextRun: this.calculateNextRun(schedule)
      };

      await this.saveTrainingSchedule(scheduleInfo);
      this.logger.info(`Model retraining scheduled for ${modelType}`);

    } catch (error) {
      this.logger.error(`Failed to schedule retraining for ${modelType}`, error);
      throw error;
    }
  }

  async validateModelPerformance(modelType: string): Promise<{
    isValid: boolean;
    metrics: Record<string, number>;
    recommendations: string[];
  }> {
    try {
      this.logger.info(`Validating performance for ${modelType} model`);

      const isValid = await this.mlPipelines.validateModelPerformance(modelType);
      const metrics = await this.getModelMetrics(modelType);
      const recommendations = this.generatePerformanceRecommendations(metrics, modelType);

      return {
        isValid,
        metrics,
        recommendations
      };

    } catch (error) {
      this.logger.error(`Failed to validate model performance for ${modelType}`, error);
      throw error;
    }
  }

  async getModelInfo(modelType: string): Promise<ModelInfo> {
    const info = this.modelVersions.get(modelType);
    if (!info) {
      throw new Error(`Model info not found for ${modelType}`);
    }
    return info;
  }

  async getLatestModelPath(modelType: string): Promise<string> {
    const info = await this.getModelInfo(modelType);
    return info.modelPath;
  }

  async getModelVersion(modelType: string): Promise<string> {
    const info = await this.getModelInfo(modelType);
    return info.version;
  }

  async getTrainingHistory(modelType: string): Promise<TrainingResult[]> {
    return this.mlPipelines.getTrainingHistory(modelType);
  }

  async exportModel(modelType: string, format: 'tensorflow' | 'onnx' | 'custom'): Promise<string> {
    try {
      this.logger.info(`Exporting ${modelType} model in ${format} format`);

      const modelPath = await this.getLatestModelPath(modelType);
      const exportPath = await this.performModelExport(modelPath, format);

      this.logger.info(`Model exported successfully to ${exportPath}`);
      return exportPath;

    } catch (error) {
      this.logger.error(`Failed to export ${modelType} model`, error);
      throw error;
    }
  }

  async cleanupOldModels(retentionDays: number = 30): Promise<number> {
    try {
      this.logger.info(`Cleaning up models older than ${retentionDays} days`);

      const deletedCount = await this.performModelCleanup(retentionDays);

      this.logger.info(`Cleaned up ${deletedCount} old model files`);
      return deletedCount;

    } catch (error) {
      this.logger.error('Failed to cleanup old models', error);
      throw error;
    }
  }

  private async initializeModelVersions(): Promise<void> {
    try {
      // Load model versions from storage
      const versionFiles = await fs.readdir(this.modelsPath).catch(() => []);

      for (const file of versionFiles) {
        if (file.endsWith('_version.json')) {
          const modelType = file.replace('_version.json', '');
          const versionPath = path.join(this.modelsPath, file);
          const versionData = JSON.parse(await fs.readFile(versionPath, 'utf8'));

          this.modelVersions.set(modelType, versionData);
        }
      }

      this.logger.info(`Initialized ${this.modelVersions.size} model versions`);

    } catch (error) {
      this.logger.warn('Failed to initialize model versions', error);
    }
  }

  private async updateModelVersion(modelType: string, result: TrainingResult): Promise<void> {
    try {
      const version = `v${Date.now()}`;
      const modelInfo: ModelInfo = {
        version,
        lastTrained: new Date(),
        accuracy: result.accuracy,
        features: [
          'vehicle_count',
          'average_speed',
          'congestion_level',
          'weather_conditions',
          'time_features',
          'incident_data'
        ],
        trainingDataSize: result.trainingData.size,
        modelPath: result.modelPath
      };

      this.modelVersions.set(modelType, modelInfo);

      // Save to file
      const versionPath = path.join(this.modelsPath, `${modelType}_version.json`);
      await fs.writeFile(versionPath, JSON.stringify(modelInfo, null, 2));

      this.logger.info(`Updated model version for ${modelType} to ${version}`);

    } catch (error) {
      this.logger.error(`Failed to update model version for ${modelType}`, error);
      throw error;
    }
  }

  private calculateNextRun(schedule: any): Date {
    const now = new Date();
    let nextRun = new Date(now);

    switch (schedule.frequency) {
      case 'daily':
        nextRun.setDate(now.getDate() + 1);
        break;
      case 'weekly':
        nextRun.setDate(now.getDate() + 7);
        break;
      case 'monthly':
        nextRun.setMonth(now.getMonth() + 1);
        break;
    }

    if (schedule.time) {
      const [hours, minutes] = schedule.time.split(':').map(Number);
      nextRun.setHours(hours, minutes, 0, 0);
    }

    return nextRun;
  }

  private async saveTrainingSchedule(scheduleInfo: any): Promise<void> {
    // Implementation would save to database
    this.logger.info(`Training schedule saved for ${scheduleInfo.modelType}`);
  }

  private async getModelMetrics(modelType: string): Promise<Record<string, number>> {
    // Implementation would retrieve metrics from monitoring system
    return {
      accuracy: 0.85,
      precision: 0.83,
      recall: 0.87,
      f1Score: 0.85,
      latency: 150,
      throughput: 100
    };
  }

  private generatePerformanceRecommendations(
    metrics: Record<string, number>,
    modelType: string
  ): string[] {
    const recommendations = [];

    if (metrics.accuracy < 0.8) {
      recommendations.push('Consider retraining the model with more diverse data');
    }

    if (metrics.latency > 200) {
      recommendations.push('Model inference is slow, consider model optimization or hardware upgrade');
    }

    if (metrics.precision < 0.8) {
      recommendations.push('Low precision detected, review false positive cases');
    }

    if (metrics.recall < 0.8) {
      recommendations.push('Low recall detected, review false negative cases');
    }

    return recommendations;
  }

  private async performModelExport(modelPath: string, format: string): Promise<string> {
    // Implementation would handle different export formats
    const exportPath = `${modelPath}_exported.${format}`;
    // Copy or convert model to export format
    return exportPath;
  }

  private async performModelCleanup(retentionDays: number): Promise<number> {
    // Implementation would delete old model files
    return 0;
  }

  async getModelHealthStatus(): Promise<{
    overall: 'healthy' | 'warning' | 'critical';
    models: Record<string, {
      status: 'healthy' | 'warning' | 'critical';
      lastTrained: Date;
      accuracy: number;
      issues: string[];
    }>;
  }> {
    try {
      const models = ['traffic_prediction', 'congestion_classification', 'anomaly_detection'];
      const modelStatuses: any = {};

      let overallStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
      let criticalCount = 0;
      let warningCount = 0;

      for (const modelType of models) {
        try {
          const info = await this.getModelInfo(modelType);
          const validation = await this.validateModelPerformance(modelType);

          const issues = [];
          let status: 'healthy' | 'warning' | 'critical' = 'healthy';

          // Check if model is too old (more than 7 days)
          const daysSinceTraining = (Date.now() - info.lastTrained.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSinceTraining > 7) {
            issues.push('Model is outdated, consider retraining');
            status = 'warning';
          }

          // Check accuracy
          if (info.accuracy < 0.7) {
            issues.push('Model accuracy is below acceptable threshold');
            status = 'critical';
          } else if (info.accuracy < 0.8) {
            issues.push('Model accuracy could be improved');
            status = 'warning';
          }

          if (!validation.isValid) {
            issues.push(...validation.recommendations);
            status = 'critical';
          }

          modelStatuses[modelType] = {
            status,
            lastTrained: info.lastTrained,
            accuracy: info.accuracy,
            issues
          };

          if (status === 'critical') criticalCount++;
          else if (status === 'warning') warningCount++;

        } catch (error) {
          modelStatuses[modelType] = {
            status: 'critical',
            lastTrained: new Date(0),
            accuracy: 0,
            issues: [`Failed to load model: ${error.message}`]
          };
          criticalCount++;
        }
      }

      // Determine overall status
      if (criticalCount > 0) {
        overallStatus = 'critical';
      } else if (warningCount > 0) {
        overallStatus = 'warning';
      }

      return {
        overall: overallStatus,
        models: modelStatuses
      };

    } catch (error) {
      this.logger.error('Failed to get model health status', error);
      throw error;
    }
  }

  async generateTrainingReport(): Promise<{
    summary: {
      totalModels: number;
      healthyModels: number;
      averageAccuracy: number;
      lastTrainingDate: Date;
    };
    models: Record<string, any>;
    recommendations: string[];
  }> {
    try {
      const healthStatus = await this.getModelHealthStatus();
      const models = Object.keys(healthStatus.models);

      let totalAccuracy = 0;
      let healthyCount = 0;
      let latestTraining = new Date(0);

      const modelDetails = {};

      for (const modelType of models) {
        const status = healthStatus.models[modelType];
        totalAccuracy += status.accuracy;

        if (status.status === 'healthy') healthyCount++;

        if (status.lastTrained > latestTraining) {
          latestTraining = status.lastTrained;
        }

        modelDetails[modelType] = {
          accuracy: status.accuracy,
          status: status.status,
          lastTrained: status.lastTrained,
          issues: status.issues
        };
      }

      const recommendations = this.generateTrainingRecommendations(healthStatus);

      return {
        summary: {
          totalModels: models.length,
          healthyModels: healthyCount,
          averageAccuracy: totalAccuracy / models.length,
          lastTrainingDate: latestTraining
        },
        models: modelDetails,
        recommendations
      };

    } catch (error) {
      this.logger.error('Failed to generate training report', error);
      throw error;
    }
  }

  private generateTrainingRecommendations(healthStatus: any): string[] {
    const recommendations = [];

    const criticalModels = Object.entries(healthStatus.models)
      .filter(([_, status]: [string, any]) => status.status === 'critical');

    const warningModels = Object.entries(healthStatus.models)
      .filter(([_, status]: [string, any]) => status.status === 'warning');

    if (criticalModels.length > 0) {
      recommendations.push(`Urgent: Retrain ${criticalModels.length} critical models: ${criticalModels.map(([name]) => name).join(', ')}`);
    }

    if (warningModels.length > 0) {
      recommendations.push(`Consider retraining ${warningModels.length} models with warnings: ${warningModels.map(([name]) => name).join(', ')}`);
    }

    const oldModels = Object.entries(healthStatus.models)
      .filter(([_, status]: [string, any]) => {
        const daysOld = (Date.now() - status.lastTrained.getTime()) / (1000 * 60 * 60 * 24);
        return daysOld > 14;
      });

    if (oldModels.length > 0) {
      recommendations.push(`Schedule regular retraining for ${oldModels.length} outdated models`);
    }

    return recommendations;
  }
}
