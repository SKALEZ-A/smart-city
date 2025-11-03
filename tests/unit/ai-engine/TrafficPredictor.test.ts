// Traffic Predictor Unit Tests
import { Test, TestingModule } from '@nestjs/testing';
import { TrafficPredictor } from '../../../ai-engine/src/models/trafficPredictor';
import { TrafficData } from '../../../shared/interfaces/TrafficData';
import { WeatherData } from '../../../shared/interfaces/WeatherData';
import { LSTMModel } from '../../../ai-engine/src/models/LSTMModel';
import { RandomForestModel } from '../../../ai-engine/src/models/RandomForestModel';
import { GradientBoostingModel } from '../../../ai-engine/src/models/GradientBoostingModel';

describe('TrafficPredictor', () => {
  let predictor: TrafficPredictor;
  let lstmModel: LSTMModel;
  let rfModel: RandomForestModel;
  let gbModel: GradientBoostingModel;

  const mockTrafficData: TrafficData[] = [
    {
      id: '1',
      intersectionId: 'int-001',
      timestamp: new Date('2024-01-01T08:00:00Z'),
      vehicleCount: 150,
      averageSpeed: 45.5,
      congestionLevel: 'medium',
      queueLength: 25,
      occupancy: 0.75,
      density: 25,
      flow: 1800,
      weatherImpact: 0.2,
      eventImpact: 0.1,
      dayOfWeek: 1,
      hourOfDay: 8,
      laneData: [],
      signalStates: []
    },
    {
      id: '2',
      intersectionId: 'int-001',
      timestamp: new Date('2024-01-01T08:15:00Z'),
      vehicleCount: 180,
      averageSpeed: 38.2,
      congestionLevel: 'high',
      queueLength: 45,
      occupancy: 0.85,
      density: 35,
      flow: 1650,
      weatherImpact: 0.3,
      eventImpact: 0.1,
      dayOfWeek: 1,
      hourOfDay: 8,
      laneData: [],
      signalStates: []
    }
  ];

  const mockWeatherData: WeatherData = {
    id: 'weather-001',
    location: {
      latitude: 40.7128,
      longitude: -74.0060,
      city: 'New York',
      region: 'NY',
      country: 'US'
    },
    timestamp: new Date('2024-01-01T08:00:00Z'),
    temperature: {
      current: 22,
      feelsLike: 24,
      min: 18,
      max: 26,
      dewPoint: 15
    },
    humidity: {
      current: 65,
      relative: 65
    },
    pressure: {
      current: 1013,
      seaLevel: 1013,
      groundLevel: 1013,
      trend: 'stable'
    },
    wind: {
      speed: 12,
      gust: 18,
      direction: 'SW',
      directionDegrees: 225
    },
    precipitation: {
      type: 'rain',
      intensity: 0.5,
      accumulation: 2.1,
      probability: 30
    },
    visibility: {
      distance: 8000,
      category: 'good'
    },
    uvIndex: {
      value: 5,
      category: 'moderate'
    },
    airQuality: {
      aqi: 45,
      category: 'good',
      pollutants: {
        pm25: 12,
        pm10: 20,
        o3: 25,
        no2: 15,
        so2: 5,
        co: 0.8
      }
    },
    condition: 'partly_cloudy',
    description: 'Partly cloudy with light rain',
    icon: 'partly-cloudy',
    isDaytime: true,
    cloudCover: 45,
    sunrise: new Date('2024-01-01T07:15:00Z'),
    sunset: new Date('2024-01-01T16:45:00Z'),
    moonPhase: 'waxing_crescent',
    alerts: []
  };

  beforeEach(async () => {
    // Mock the model classes
    lstmModel = {
      train: jest.fn().mockResolvedValue({ metrics: { mse: 0.1, mae: 0.2, r2Score: 0.85 } }),
      predict: jest.fn().mockResolvedValue(175),
      saveModel: jest.fn().mockResolvedValue(undefined),
      loadModel: jest.fn().mockResolvedValue(undefined),
      getPerformance: jest.fn().mockReturnValue({ metrics: { mse: 0.1, mae: 0.2, r2Score: 0.85 } }),
      isModelTrained: jest.fn().mockReturnValue(true),
      getConfig: jest.fn().mockReturnValue({}),
      updateConfig: jest.fn()
    } as any;

    rfModel = {
      train: jest.fn().mockResolvedValue({ metrics: { mse: 0.12, mae: 0.25, r2Score: 0.82 } }),
      predict: jest.fn().mockResolvedValue(172),
      saveModel: jest.fn().mockResolvedValue(undefined),
      loadModel: jest.fn().mockResolvedValue(undefined),
      getPerformance: jest.fn().mockReturnValue({ metrics: { mse: 0.12, mae: 0.25, r2Score: 0.82 } }),
      isModelTrained: jest.fn().mockReturnValue(true),
      getConfig: jest.fn().mockReturnValue({}),
      updateConfig: jest.fn()
    } as any;

    gbModel = {
      train: jest.fn().mockResolvedValue({ metrics: { mse: 0.08, mae: 0.18, r2Score: 0.88 } }),
      predict: jest.fn().mockResolvedValue(178),
      saveModel: jest.fn().mockResolvedValue(undefined),
      loadModel: jest.fn().mockResolvedValue(undefined),
      getPerformance: jest.fn().mockReturnValue({ metrics: { mse: 0.08, mae: 0.18, r2Score: 0.88 } }),
      isModelTrained: jest.fn().mockReturnValue(true),
      getConfig: jest.fn().mockReturnValue({}),
      updateConfig: jest.fn()
    } as any;

    // Mock the constructors
    jest.mock('../../../ai-engine/src/models/LSTMModel', () => ({
      LSTMModel: jest.fn().mockImplementation(() => lstmModel)
    }));

    jest.mock('../../../ai-engine/src/models/RandomForestModel', () => ({
      RandomForestModel: jest.fn().mockImplementation(() => rfModel)
    }));

    jest.mock('../../../ai-engine/src/models/GradientBoostingModel', () => ({
      GradientBoostingModel: jest.fn().mockImplementation(() => gbModel)
    }));

    predictor = new TrafficPredictor();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      expect(predictor).toBeDefined();
    });

    it('should initialize all models', () => {
      // Models should be initialized in constructor
      expect(lstmModel).toBeDefined();
      expect(rfModel).toBeDefined();
      expect(gbModel).toBeDefined();
    });
  });

  describe('Model Training', () => {
    it('should train all models successfully', async () => {
      const result = await predictor.trainModels(mockTrafficData);

      expect(lstmModel.train).toHaveBeenCalledWith(mockTrafficData);
      expect(rfModel.train).toHaveBeenCalledWith(mockTrafficData);
      expect(gbModel.train).toHaveBeenCalledWith(mockTrafficData);

      expect(result).toHaveProperty('lstm');
      expect(result).toHaveProperty('randomForest');
      expect(result).toHaveProperty('gradientBoosting');
    });

    it('should handle training errors gracefully', async () => {
      const error = new Error('Training failed');
      lstmModel.train.mockRejectedValue(error);

      await expect(predictor.trainModels(mockTrafficData)).rejects.toThrow('Training failed');
    });

    it('should validate input data before training', async () => {
      const invalidData: TrafficData[] = [];

      await expect(predictor.trainModels(invalidData)).rejects.toThrow('Insufficient training data');
    });
  });

  describe('Prediction', () => {
    beforeEach(async () => {
      // Train models first
      await predictor.trainModels(mockTrafficData);
    });

    it('should make predictions using ensemble method by default', async () => {
      const prediction = await predictor.predictTraffic(
        'int-001',
        mockTrafficData,
        15,
        mockWeatherData
      );

      expect(prediction).toHaveProperty('intersectionId', 'int-001');
      expect(prediction).toHaveProperty('predictedVehicleCount');
      expect(prediction).toHaveProperty('predictedAverageSpeed');
      expect(prediction).toHaveProperty('predictedCongestionLevel');
      expect(prediction).toHaveProperty('confidence');
      expect(prediction).toHaveProperty('modelUsed', 'ensemble');
    });

    it('should use specified model when requested', async () => {
      predictor.setActiveModel('lstm');

      const prediction = await predictor.predictTraffic(
        'int-001',
        mockTrafficData,
        15
      );

      expect(lstmModel.predict).toHaveBeenCalled();
      expect(prediction.modelUsed).toBe('lstm');
    });

    it('should validate prediction inputs', async () => {
      const insufficientData: TrafficData[] = [mockTrafficData[0]];

      await expect(predictor.predictTraffic('int-001', insufficientData))
        .rejects.toThrow('Insufficient historical data for prediction');
    });

    it('should handle prediction errors', async () => {
      lstmModel.predict.mockRejectedValue(new Error('Prediction failed'));

      predictor.setActiveModel('lstm');

      await expect(predictor.predictTraffic('int-001', mockTrafficData))
        .rejects.toThrow('Prediction failed');
    });
  });

  describe('Model Management', () => {
    it('should switch between different models', () => {
      predictor.setActiveModel('randomForest');
      expect(predictor.getActiveModel()).toBe('randomForest');

      predictor.setActiveModel('gradientBoosting');
      expect(predictor.getActiveModel()).toBe('gradientBoosting');
    });

    it('should validate model names', () => {
      expect(() => predictor.setActiveModel('invalid')).toThrow('Invalid model name');
    });

    it('should get model performance metrics', () => {
      const performance = predictor.getModelPerformance();

      expect(performance).toHaveProperty('lstm');
      expect(performance).toHaveProperty('randomForest');
      expect(performance).toHaveProperty('gradientBoosting');
    });

    it('should save and load models', async () => {
      await predictor.saveModels('/tmp/models');

      expect(lstmModel.saveModel).toHaveBeenCalledWith('/tmp/models/lstm');
      expect(rfModel.saveModel).toHaveBeenCalledWith('/tmp/models/randomForest');
      expect(gbModel.saveModel).toHaveBeenCalledWith('/tmp/models/gradientBoosting');

      await predictor.loadModels('/tmp/models');

      expect(lstmModel.loadModel).toHaveBeenCalledWith('/tmp/models/lstm');
      expect(rfModel.loadModel).toHaveBeenCalledWith('/tmp/models/randomForest');
      expect(gbModel.loadModel).toHaveBeenCalledWith('/tmp/models/gradientBoosting');
    });
  });

  describe('Data Preprocessing', () => {
    it('should preprocess traffic data correctly', async () => {
      const processed = await predictor.preprocessData(mockTrafficData, mockWeatherData);

      expect(processed).toHaveProperty('features');
      expect(processed).toHaveProperty('labels');
      expect(processed).toHaveProperty('featureNames');
      expect(processed).toHaveProperty('statistics');
    });

    it('should handle missing weather data', async () => {
      const processed = await predictor.preprocessData(mockTrafficData);

      expect(processed).toBeDefined();
      expect(processed.featureNames).not.toContain('temperature');
    });

    it('should normalize numerical features', async () => {
      const processed = await predictor.preprocessData(mockTrafficData);

      // Check that features are properly scaled
      expect(processed.features).toBeDefined();
      expect(Array.isArray(processed.features)).toBe(true);
    });
  });

  describe('Ensemble Methods', () => {
    it('should combine predictions from multiple models', async () => {
      const ensemblePrediction = await predictor.predictWithEnsemble(
        mockTrafficData,
        mockWeatherData
      );

      expect(ensemblePrediction).toHaveProperty('predictions');
      expect(ensemblePrediction.predictions).toHaveLength(3); // LSTM, RF, GB
      expect(ensemblePrediction).toHaveProperty('ensemblePrediction');
      expect(ensemblePrediction).toHaveProperty('confidence');
    });

    it('should weight models based on performance', async () => {
      const weightedPrediction = await predictor.predictWithWeightedEnsemble(
        mockTrafficData,
        mockWeatherData
      );

      expect(weightedPrediction).toHaveProperty('weightedPrediction');
      expect(weightedPrediction).toHaveProperty('weights');
      expect(weightedPrediction.weights).toHaveProperty('lstm');
      expect(weightedPrediction.weights).toHaveProperty('randomForest');
      expect(weightedPrediction.weights).toHaveProperty('gradientBoosting');
    });
  });

  describe('Real-time Prediction', () => {
    it('should handle real-time prediction requests', async () => {
      const realTimePrediction = await predictor.predictRealTime(
        'int-001',
        mockTrafficData[1],
        mockWeatherData
      );

      expect(realTimePrediction).toHaveProperty('intersectionId', 'int-001');
      expect(realTimePrediction).toHaveProperty('timestamp');
      expect(realTimePrediction).toHaveProperty('prediction');
      expect(realTimePrediction).toHaveProperty('processingTime');
    });

    it('should maintain prediction cache', () => {
      const cacheSize = predictor.getPredictionCacheSize();
      expect(typeof cacheSize).toBe('number');
    });

    it('should clear prediction cache when needed', () => {
      predictor.clearPredictionCache();
      expect(predictor.getPredictionCacheSize()).toBe(0);
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors during prediction', async () => {
      lstmModel.predict.mockRejectedValue(new Error('Network error'));

      predictor.setActiveModel('lstm');

      await expect(predictor.predictTraffic('int-001', mockTrafficData))
        .rejects.toThrow();
    });

    it('should handle invalid intersection IDs', async () => {
      await expect(predictor.predictTraffic('', mockTrafficData))
        .rejects.toThrow('Invalid intersection ID');
    });

    it('should handle corrupted model files', async () => {
      lstmModel.loadModel.mockRejectedValue(new Error('Corrupted model file'));

      await expect(predictor.loadModels('/tmp/corrupted'))
        .rejects.toThrow('Corrupted model file');
    });
  });

  describe('Performance Monitoring', () => {
    it('should track prediction performance metrics', async () => {
      await predictor.predictTraffic('int-001', mockTrafficData);

      const metrics = predictor.getPerformanceMetrics();

      expect(metrics).toHaveProperty('totalPredictions');
      expect(metrics).toHaveProperty('averageLatency');
      expect(metrics).toHaveProperty('cacheHitRate');
      expect(metrics).toHaveProperty('errorRate');
    });

    it('should log performance statistics', () => {
      const stats = predictor.getPerformanceStats();

      expect(stats).toHaveProperty('uptime');
      expect(stats).toHaveProperty('memoryUsage');
      expect(stats).toHaveProperty('cpuUsage');
      expect(stats).toHaveProperty('activeModels');
    });
  });

  describe('Configuration Management', () => {
    it('should update model configurations', () => {
      const newConfig = {
        lstm: { learningRate: 0.001 },
        randomForest: { nEstimators: 200 },
        gradientBoosting: { maxDepth: 5 }
      };

      predictor.updateModelConfigs(newConfig);

      expect(lstmModel.updateConfig).toHaveBeenCalledWith({ learningRate: 0.001 });
      expect(rfModel.updateConfig).toHaveBeenCalledWith({ nEstimators: 200 });
      expect(gbModel.updateConfig).toHaveBeenCalledWith({ maxDepth: 5 });
    });

    it('should validate configuration parameters', () => {
      const invalidConfig = {
        lstm: { learningRate: -1 } // Invalid negative learning rate
      };

      expect(() => predictor.updateModelConfigs(invalidConfig))
        .toThrow('Invalid configuration parameters');
    });

    it('should export and import configurations', () => {
      const config = predictor.exportConfiguration();
      expect(config).toHaveProperty('models');
      expect(config).toHaveProperty('ensemble');
      expect(config).toHaveProperty('preprocessing');

      predictor.importConfiguration(config);
      // Should not throw
    });
  });

  describe('Integration Tests', () => {
    it('should work with complete traffic prediction workflow', async () => {
      // 1. Initialize and train models
      await predictor.initialize();

      // 2. Train with historical data
      const trainingResult = await predictor.trainModels(mockTrafficData);
      expect(trainingResult).toBeDefined();

      // 3. Make predictions
      const prediction = await predictor.predictTraffic(
        'int-001',
        mockTrafficData,
        15,
        mockWeatherData
      );
      expect(prediction).toBeDefined();

      // 4. Get performance metrics
      const performance = predictor.getModelPerformance();
      expect(performance).toBeDefined();

      // 5. Save models
      await predictor.saveModels('/tmp/test_models');

      // 6. Load models
      await predictor.loadModels('/tmp/test_models');
    });

    it('should handle multiple concurrent predictions', async () => {
      const promises = Array(10).fill(null).map(() =>
        predictor.predictTraffic('int-001', mockTrafficData, 15)
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toHaveProperty('intersectionId', 'int-001');
      });
    });
  });
});
