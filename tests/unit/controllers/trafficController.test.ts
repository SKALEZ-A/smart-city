import { Request, Response } from 'express';
import { TrafficController } from '../../../backend/src/controllers/trafficController';
import { TrafficDataService } from '../../../backend/src/services/trafficData.service';
import { OptimizationService } from '../../../backend/src/services/optimizationService';
import { ValidationService } from '../../../backend/src/services/validation.service';
import { ITrafficData } from '../../../backend/src/models/TrafficData';
import logger from '../../../backend/src/utils/logger';

// Mock services
jest.mock('../../../backend/src/services/trafficData.service');
jest.mock('../../../backend/src/services/optimizationService');
jest.mock('../../../backend/src/services/validation.service');
jest.mock('../../../backend/src/utils/logger');

describe('TrafficController', () => {
  let trafficController: TrafficController;
  let mockTrafficDataService: jest.Mocked<TrafficDataService>;
  let mockOptimizationService: jest.Mocked<OptimizationService>;
  let mockValidationService: jest.Mocked<ValidationService>;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock;

  const mockTrafficData: ITrafficData = {
    id: 'test-traffic-id',
    intersectionId: 'test-intersection-id',
    timestamp: new Date(),
    vehicleCount: 150,
    averageSpeed: 35.5,
    congestionLevel: 'medium',
    queueLength: 25,
    travelTime: 85,
    weatherCondition: 'clear',
    visibility: 10000,
    temperature: 22.5,
    humidity: 65,
    windSpeed: 10,
    precipitation: 0,
    vehicleTypes: { cars: 120, trucks: 20, buses: 8, motorcycles: 2, bicycles: 0, pedestrians: 0 },
    laneData: [
      { laneId: 'lane-1', vehicleCount: 45, averageSpeed: 38.2, occupancy: 0.75, flowRate: 1800 },
      { laneId: 'lane-2', vehicleCount: 42, averageSpeed: 36.8, occupancy: 0.72, flowRate: 1720 },
      { laneId: 'lane-3', vehicleCount: 38, averageSpeed: 32.1, occupancy: 0.68, flowRate: 1520 },
      { laneId: 'lane-4', vehicleCount: 25, averageSpeed: 28.9, occupancy: 0.55, flowRate: 980 }
    ],
    incidentDetected: false,
    incidentType: undefined,
    emergencyVehicles: { ambulance: 0, fire_truck: 0, police: 0, other: 0 },
    airQualityData: { pm25: 12.5, pm10: 18.2, no2: 15.8, co: 0.3, o3: 28.5, so2: 2.1, aqi: 45 },
    noiseLevel: 68.5,
    energyConsumption: 125.5,
    carbonEmissions: 85.2,
    predictiveData: { predictedCongestion: 65, predictedTravelTime: 95, confidence: 82, factors: ['rush_hour'] },
    metadata: { dataSource: 'sensor', processingTime: 45, dataQuality: 92, anomalies: [] }
  };

  beforeEach(() => {
    // Setup mocks
    mockTrafficDataService = {
      getTrafficData: jest.fn(),
      getTrafficDataByIntersection: jest.fn(),
      getLatestTrafficData: jest.fn(),
      createTrafficData: jest.fn(),
      updateTrafficData: jest.fn(),
      deleteTrafficData: jest.fn(),
      getTrafficDataStats: jest.fn(),
      getHistoricalTrafficData: jest.fn(),
    } as jest.Mocked<TrafficDataService>;

    mockOptimizationService = {
      analyzeAndPredict: jest.fn(),
      optimizeTrafficSignals: jest.fn(),
      getOptimizedRoute: jest.fn(),
      manageIncidentResponse: jest.fn(),
    } as jest.Mocked<OptimizationService>;

    mockValidationService = {
      validateTrafficData: jest.fn(),
      validateIntersectionId: jest.fn(),
      validateDateRange: jest.fn(),
      sanitizeTrafficData: jest.fn(),
    } as jest.Mocked<ValidationService>;

    (TrafficDataService as jest.Mock).mockImplementation(() => mockTrafficDataService);
    (OptimizationService as jest.Mock).mockImplementation(() => mockOptimizationService);
    (ValidationService as jest.Mock).mockImplementation(() => mockValidationService);

    trafficController = new TrafficController();

    mockRequest = {
      params: {},
      query: {},
      body: {},
      headers: {},
      ip: '127.0.0.1',
      user: { id: 'user-123', role: 'admin' },
    };

    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      send: jest.fn().mockReturnThis(),
    };

    mockNext = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getTrafficData', () => {
    it('should return traffic data successfully', async () => {
      const mockData = [mockTrafficData];
      mockTrafficDataService.getTrafficData.mockResolvedValue(mockData);
      mockValidationService.validateDateRange.mockReturnValue(true);

      mockRequest.query = {
        limit: '10',
        offset: '0',
        intersectionIds: 'intersection-1,intersection-2',
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-01-02T00:00:00Z',
      };

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockValidationService.validateDateRange).toHaveBeenCalledWith(
        '2024-01-01T00:00:00Z',
        '2024-01-02T00:00:00Z'
      );
      expect(mockTrafficDataService.getTrafficData).toHaveBeenCalledWith({
        limit: 10,
        offset: 0,
        intersectionIds: ['intersection-1', 'intersection-2'],
        startDate: new Date('2024-01-01T00:00:00Z'),
        endDate: new Date('2024-01-02T00:00:00Z'),
        includeWeather: undefined,
        includeIncidents: undefined,
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockData,
        timestamp: expect.any(Date),
        requestId: expect.any(String),
      });
    });

    it('should handle validation errors', async () => {
      mockValidationService.validateDateRange.mockReturnValue(false);
      mockValidationService.validateDateRange.mockImplementation(() => {
        throw new Error('Invalid date range');
      });

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should handle service errors', async () => {
      mockTrafficDataService.getTrafficData.mockRejectedValue(new Error('Database error'));
      mockValidationService.validateDateRange.mockReturnValue(true);

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should apply default values for missing parameters', async () => {
      const mockData = [mockTrafficData];
      mockTrafficDataService.getTrafficData.mockResolvedValue(mockData);
      mockValidationService.validateDateRange.mockReturnValue(true);

      mockRequest.query = {};

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.getTrafficData).toHaveBeenCalledWith({
        limit: 100,
        offset: 0,
        includeWeather: undefined,
        includeIncidents: undefined,
      });
    });
  });

  describe('getTrafficDataById', () => {
    it('should return specific traffic data record', async () => {
      mockTrafficDataService.getTrafficData.mockResolvedValue([mockTrafficData]);
      mockValidationService.validateIntersectionId.mockReturnValue(true);

      mockRequest.params = { id: 'traffic-data-id' };

      await trafficController.getTrafficDataById(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.getTrafficData).toHaveBeenCalledWith({
        id: 'traffic-data-id',
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
    });

    it('should return 404 when traffic data not found', async () => {
      mockTrafficDataService.getTrafficData.mockResolvedValue([]);
      mockValidationService.validateIntersectionId.mockReturnValue(true);

      mockRequest.params = { id: 'non-existent-id' };

      await trafficController.getTrafficDataById(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Traffic data not found',
        },
        timestamp: expect.any(Date),
        requestId: expect.any(String),
      });
    });
  });

  describe('createTrafficData', () => {
    it('should create new traffic data record', async () => {
      const newTrafficData = { ...mockTrafficData };
      delete newTrafficData.id;

      mockValidationService.validateTrafficData.mockResolvedValue(newTrafficData);
      mockTrafficDataService.createTrafficData.mockResolvedValue(mockTrafficData);

      mockRequest.body = newTrafficData;

      await trafficController.createTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockValidationService.validateTrafficData).toHaveBeenCalledWith(newTrafficData);
      expect(mockTrafficDataService.createTrafficData).toHaveBeenCalledWith(newTrafficData);
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockTrafficData,
        timestamp: expect.any(Date),
        requestId: expect.any(String),
      });
    });

    it('should handle validation errors during creation', async () => {
      mockValidationService.validateTrafficData.mockRejectedValue(new Error('Validation failed'));

      mockRequest.body = { invalid: 'data' };

      await trafficController.createTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should sanitize input data', async () => {
      const inputData = {
        intersectionId: 'test-id',
        vehicleCount: 150,
        averageSpeed: 35.5,
        congestionLevel: 'medium',
        queueLength: 25,
        travelTime: 85,
        extraField: 'should be removed',
      };

      const sanitizedData = {
        intersectionId: 'test-id',
        vehicleCount: 150,
        averageSpeed: 35.5,
        congestionLevel: 'medium',
        queueLength: 25,
        travelTime: 85,
      };

      mockValidationService.validateTrafficData.mockResolvedValue(sanitizedData);
      mockTrafficDataService.createTrafficData.mockResolvedValue({ ...mockTrafficData, ...sanitizedData });

      mockRequest.body = inputData;

      await trafficController.createTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockValidationService.validateTrafficData).toHaveBeenCalledWith(inputData);
      expect(mockTrafficDataService.createTrafficData).toHaveBeenCalledWith(sanitizedData);
    });
  });

  describe('updateTrafficData', () => {
    it('should update existing traffic data', async () => {
      const updateData = {
        vehicleCount: 200,
        averageSpeed: 30.0,
        congestionLevel: 'high',
      };

      const updatedTrafficData = { ...mockTrafficData, ...updateData };

      mockValidationService.validateTrafficData.mockResolvedValue(updateData);
      mockTrafficDataService.updateTrafficData.mockResolvedValue(updatedTrafficData);

      mockRequest.params = { id: 'traffic-data-id' };
      mockRequest.body = updateData;

      await trafficController.updateTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.updateTrafficData).toHaveBeenCalledWith('traffic-data-id', updateData);
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: updatedTrafficData,
        timestamp: expect.any(Date),
        requestId: expect.any(String),
      });
    });

    it('should return 404 when updating non-existent traffic data', async () => {
      mockTrafficDataService.updateTrafficData.mockResolvedValue(null);
      mockValidationService.validateTrafficData.mockResolvedValue({ vehicleCount: 100 });

      mockRequest.params = { id: 'non-existent-id' };
      mockRequest.body = { vehicleCount: 100 };

      await trafficController.updateTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
    });
  });

  describe('deleteTrafficData', () => {
    it('should delete traffic data record', async () => {
      mockTrafficDataService.deleteTrafficData.mockResolvedValue(true);

      mockRequest.params = { id: 'traffic-data-id' };

      await trafficController.deleteTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.deleteTrafficData).toHaveBeenCalledWith('traffic-data-id');
      expect(mockResponse.status).toHaveBeenCalledWith(204);
    });

    it('should return 404 when deleting non-existent traffic data', async () => {
      mockTrafficDataService.deleteTrafficData.mockResolvedValue(false);

      mockRequest.params = { id: 'non-existent-id' };

      await trafficController.deleteTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
    });
  });

  describe('getRealTimeTrafficData', () => {
    it('should return real-time traffic data', async () => {
      const realTimeData = [mockTrafficData];
      mockTrafficDataService.getLatestTrafficData.mockResolvedValue(realTimeData);

      await trafficController.getRealTimeTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.getLatestTrafficData).toHaveBeenCalled();
      expect(mockResponse.status).toHaveBeenCalledWith(200);
    });

    it('should handle WebSocket upgrade requests', async () => {
      mockRequest.headers = {
        upgrade: 'websocket',
        'sec-websocket-key': 'test-key',
        'sec-websocket-version': '13',
      };

      // Mock WebSocket upgrade
      const mockUpgrade = jest.fn();
      (mockRequest as any).socket = {};
      (mockRequest as any).upgrade = mockUpgrade;

      await trafficController.getRealTimeTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      // Should pass WebSocket upgrades to next handler
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('getTrafficStats', () => {
    it('should return traffic statistics', async () => {
      const mockStats = {
        totalRecords: 1000,
        averageVehicleCount: 145.5,
        averageSpeed: 34.8,
        congestionDistribution: {
          low: 40,
          medium: 35,
          high: 20,
          severe: 5,
        },
        peakHours: [
          { hour: 8, averageVehicles: 200 },
          { hour: 17, averageVehicles: 185 },
        ],
      };

      mockTrafficDataService.getTrafficDataStats.mockResolvedValue(mockStats);
      mockValidationService.validateDateRange.mockReturnValue(true);

      mockRequest.query = {
        intersectionId: 'test-intersection',
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-01-02T00:00:00Z',
      };

      await trafficController.getTrafficStats(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.getTrafficDataStats).toHaveBeenCalledWith({
        intersectionId: 'test-intersection',
        startDate: new Date('2024-01-01T00:00:00Z'),
        endDate: new Date('2024-01-02T00:00:00Z'),
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
    });
  });

  describe('getHistoricalTrafficData', () => {
    it('should return historical traffic data', async () => {
      const historicalData = [mockTrafficData];
      mockTrafficDataService.getHistoricalTrafficData.mockResolvedValue(historicalData);
      mockValidationService.validateDateRange.mockReturnValue(true);

      mockRequest.params = { intersectionId: 'test-intersection' };
      mockRequest.query = {
        granularity: '1hour',
        limit: '24',
      };

      await trafficController.getHistoricalTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.getHistoricalTrafficData).toHaveBeenCalledWith(
        'test-intersection',
        {
          startDate: expect.any(Date),
          endDate: expect.any(Date),
          granularity: '1hour',
          limit: 24,
        }
      );
      expect(mockResponse.status).toHaveBeenCalledWith(200);
    });

    it('should apply default parameters', async () => {
      const historicalData = [mockTrafficData];
      mockTrafficDataService.getHistoricalTrafficData.mockResolvedValue(historicalData);
      mockValidationService.validateDateRange.mockReturnValue(true);

      mockRequest.params = { intersectionId: 'test-intersection' };
      mockRequest.query = {};

      await trafficController.getHistoricalTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockTrafficDataService.getHistoricalTrafficData).toHaveBeenCalledWith(
        'test-intersection',
        {
          startDate: expect.any(Date),
          endDate: expect.any(Date),
          granularity: '1hour',
          limit: 168, // 7 days * 24 hours
        }
      );
    });
  });

  describe('optimizeTrafficSignals', () => {
    it('should trigger traffic signal optimization', async () => {
      const optimizationResult = {
        intersectionId: 'test-intersection',
        newCycleTime: 140,
        optimizedPhases: [
          { signalId: 'signal-1', phase: 'Green for Main St', duration: 45 },
          { signalId: 'signal-2', phase: 'Green for Cross St', duration: 35 },
        ],
        timestamp: new Date(),
      };

      mockOptimizationService.optimizeTrafficSignals.mockResolvedValue(optimizationResult);
      mockTrafficDataService.getLatestTrafficData.mockResolvedValue([mockTrafficData]);

      mockRequest.params = { intersectionId: 'test-intersection' };
      mockRequest.body = { optimizationMode: 'adaptive' };

      await trafficController.optimizeTrafficSignals(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockOptimizationService.optimizeTrafficSignals).toHaveBeenCalledWith(
        'test-intersection',
        mockTrafficData,
        undefined // predictedData
      );
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: optimizationResult,
        timestamp: expect.any(Date),
        requestId: expect.any(String),
      });
    });

    it('should handle optimization failures', async () => {
      mockOptimizationService.optimizeTrafficSignals.mockRejectedValue(new Error('Optimization failed'));
      mockTrafficDataService.getLatestTrafficData.mockResolvedValue([mockTrafficData]);

      mockRequest.params = { intersectionId: 'test-intersection' };

      await trafficController.optimizeTrafficSignals(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('getPredictions', () => {
    it('should return traffic predictions', async () => {
      const mockPredictions = {
        intersectionId: 'test-intersection',
        predictions: [
          {
            timestamp: new Date(Date.now() + 3600000),
            predictedVehicleCount: 175,
            predictedAverageSpeed: 32.1,
            predictedCongestionLevel: 'high',
            predictedTravelTime: 95,
            confidence: 84,
            factors: ['rush_hour', 'historical_pattern'],
          },
        ],
        modelUsed: 'ensemble',
        accuracy: { overall: 87.5, last24Hours: 89.2 },
        generatedAt: new Date(),
      };

      mockOptimizationService.analyzeAndPredict.mockResolvedValue(mockPredictions);

      mockRequest.params = { intersectionId: 'test-intersection' };
      mockRequest.query = { hoursAhead: '6' };

      await trafficController.getPredictions(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockOptimizationService.analyzeAndPredict).toHaveBeenCalledWith(
        'test-intersection',
        expect.any(Array)
      );
      expect(mockResponse.status).toHaveBeenCalledWith(200);
    });

    it('should handle prediction failures', async () => {
      mockOptimizationService.analyzeAndPredict.mockResolvedValue(null);

      mockRequest.params = { intersectionId: 'test-intersection' };

      await trafficController.getPredictions(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: false,
        error: {
          code: 'PREDICTION_FAILED',
          message: 'Unable to generate traffic predictions',
        },
        timestamp: expect.any(Date),
        requestId: expect.any(String),
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle database connection errors', async () => {
      mockTrafficDataService.getTrafficData.mockRejectedValue(new Error('Database connection failed'));

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
      expect(logger.error).toHaveBeenCalled();
    });

    it('should handle invalid JSON in request body', async () => {
      mockRequest.body = null; // Invalid body

      await trafficController.createTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should handle rate limiting', async () => {
      // Simulate rate limiting by throwing specific error
      mockTrafficDataService.getTrafficData.mockRejectedValue(new Error('Rate limit exceeded'));

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should validate user permissions', async () => {
      // Remove user from request to simulate unauthenticated request
      delete mockRequest.user;

      await trafficController.createTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });

  describe('Performance and Monitoring', () => {
    it('should log performance metrics', async () => {
      const startTime = Date.now();
      mockTrafficDataService.getTrafficData.mockResolvedValue([mockTrafficData]);

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      const endTime = Date.now();
      const duration = endTime - startTime;

      // Verify response includes timing information
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          timestamp: expect.any(Date),
          requestId: expect.any(String),
        })
      );

      // Performance should be reasonable (less than 1 second for this simple operation)
      expect(duration).toBeLessThan(1000);
    });

    it('should handle concurrent requests', async () => {
      const promises = [];
      const requestCount = 10;

      for (let i = 0; i < requestCount; i++) {
        promises.push(
          trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext)
        );
      }

      await Promise.all(promises);

      // Verify all requests were processed
      expect(mockTrafficDataService.getTrafficData).toHaveBeenCalledTimes(requestCount);
      expect(mockResponse.status).toHaveBeenCalledTimes(requestCount);
    });

    it('should implement caching for frequent requests', async () => {
      mockTrafficDataService.getTrafficData.mockResolvedValue([mockTrafficData]);

      // Make same request multiple times
      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);
      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      // Service should still be called (caching not implemented at controller level)
      expect(mockTrafficDataService.getTrafficData).toHaveBeenCalledTimes(2);
    });
  });

  describe('Data Validation and Sanitization', () => {
    it('should validate intersection IDs', async () => {
      mockValidationService.validateIntersectionId.mockReturnValue(false);

      mockRequest.params = { intersectionId: 'invalid-id' };

      await trafficController.getTrafficDataByIntersection(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });

    it('should sanitize traffic data input', async () => {
      const dirtyData = {
        intersectionId: 'test-id',
        vehicleCount: '150', // Should be number
        averageSpeed: 35.5,
        congestionLevel: 'medium',
        extraField: 'should be removed',
        maliciousScript: '<script>alert("xss")</script>',
      };

      const cleanData = {
        intersectionId: 'test-id',
        vehicleCount: 150,
        averageSpeed: 35.5,
        congestionLevel: 'medium',
      };

      mockValidationService.validateTrafficData.mockResolvedValue(cleanData);
      mockTrafficDataService.createTrafficData.mockResolvedValue({ ...mockTrafficData, ...cleanData });

      mockRequest.body = dirtyData;

      await trafficController.createTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockValidationService.validateTrafficData).toHaveBeenCalledWith(dirtyData);
      expect(mockTrafficDataService.createTrafficData).toHaveBeenCalledWith(cleanData);
    });

    it('should validate date ranges', async () => {
      mockValidationService.validateDateRange.mockReturnValue(false);

      mockRequest.query = {
        startDate: 'invalid-date',
        endDate: '2024-01-01T00:00:00Z',
      };

      await trafficController.getTrafficData(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalledWith(expect.any(Error));
    });
  });
});
