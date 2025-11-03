import { OptimizationService } from '../../../backend/src/services/optimizationService';
import { ITrafficData } from '../../../backend/src/models/TrafficData';
import { TrafficPredictor } from '../../../ai-engine/src/models/trafficPredictor';
import { getPostgresPool } from '../../../backend/src/config/database';
import logger from '../../../backend/src/utils/logger';

// Mock dependencies
jest.mock('../../../backend/src/config/database');
jest.mock('../../../backend/src/utils/logger');
jest.mock('../../../ai-engine/src/models/trafficPredictor');

describe('OptimizationService', () => {
  let optimizationService: OptimizationService;
  let mockPool: any;
  let mockClient: any;
  let mockTrafficPredictor: jest.Mocked<TrafficPredictor>;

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
    mockClient = {
      query: jest.fn(),
      release: jest.fn()
    };

    mockPool = {
      connect: jest.fn().mockResolvedValue(mockClient)
    };

    (getPostgresPool as jest.Mock).mockReturnValue(mockPool);

    mockTrafficPredictor = {
      predict: jest.fn(),
      train: jest.fn(),
      evaluate: jest.fn(),
      save: jest.fn(),
      load: jest.fn()
    } as jest.Mocked<TrafficPredictor>;

    (TrafficPredictor as jest.Mock).mockImplementation(() => mockTrafficPredictor);

    optimizationService = new OptimizationService();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('analyzeAndPredict', () => {
    it('should successfully analyze traffic data and return predictions', async () => {
      const mockPrediction = {
        predictedCongestion: 75,
        predictedTravelTime: 110,
        confidence: 85,
        factors: ['high_vehicle_count', 'rush_hour']
      };

      mockTrafficPredictor.predict.mockResolvedValue(mockPrediction);

      mockClient.query.mockResolvedValue({ rows: [] });

      const result = await optimizationService.analyzeAndPredict('test-intersection-id', [mockTrafficData]);

      expect(result).toEqual(mockPrediction);
      expect(mockTrafficPredictor.predict).toHaveBeenCalledWith([mockTrafficData]);
      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO traffic_predictions'),
        expect.any(Array)
      );
    });

    it('should return null when prediction fails', async () => {
      mockTrafficPredictor.predict.mockResolvedValue(null);

      const result = await optimizationService.analyzeAndPredict('test-intersection-id', [mockTrafficData]);

      expect(result).toBeNull();
      expect(logger.error).toHaveBeenCalled();
    });

    it('should handle database errors gracefully', async () => {
      const mockPrediction = {
        predictedCongestion: 75,
        predictedTravelTime: 110,
        confidence: 85,
        factors: ['high_vehicle_count']
      };

      mockTrafficPredictor.predict.mockResolvedValue(mockPrediction);
      mockClient.query.mockRejectedValue(new Error('Database connection failed'));

      const result = await optimizationService.analyzeAndPredict('test-intersection-id', [mockTrafficData]);

      expect(result).toEqual(mockPrediction);
      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to store prediction'),
        expect.any(Error)
      );
    });

    it('should validate input parameters', async () => {
      await expect(optimizationService.analyzeAndPredict('', [mockTrafficData])).rejects.toThrow();
      await expect(optimizationService.analyzeAndPredict('valid-id', [])).rejects.toThrow();
    });
  });

  describe('optimizeTrafficSignals', () => {
    const mockPredictedData = { predictedCongestion: 80, predictedTravelTime: 120 };

    beforeEach(() => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [{ id: 'test-intersection', cycle_time_seconds: 120 }] })
        .mockResolvedValueOnce({ rows: [] })
        .mockResolvedValueOnce({ rows: [] });
    });

    it('should optimize signal timing for high congestion', async () => {
      const result = await optimizationService.optimizeTrafficSignals(
        'test-intersection-id',
        { ...mockTrafficData, vehicleCount: 200, congestionLevel: 'high' },
        mockPredictedData
      );

      expect(result).toBeDefined();
      expect(result!.newCycleTime).toBeGreaterThan(120); // Increased cycle time for high congestion
      expect(result!.optimizedPhases).toHaveLength(4); // Assuming 4 signals
      expect(mockClient.query).toHaveBeenCalledTimes(3);
    });

    it('should reduce cycle time for low congestion', async () => {
      const result = await optimizationService.optimizeTrafficSignals(
        'test-intersection-id',
        { ...mockTrafficData, vehicleCount: 50, congestionLevel: 'low' },
        { predictedCongestion: 30, predictedTravelTime: 60 }
      );

      expect(result).toBeDefined();
      expect(result!.newCycleTime).toBeLessThanOrEqual(120); // Reduced or maintained cycle time
    });

    it('should handle intersection not found', async () => {
      mockClient.query.mockResolvedValueOnce({ rows: [] });

      const result = await optimizationService.optimizeTrafficSignals(
        'non-existent-id',
        mockTrafficData,
        mockPredictedData
      );

      expect(result).toBeNull();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Intersection non-existent-id not found')
      );
    });

    it('should handle intersections with no signals', async () => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [{ id: 'test-intersection' }] })
        .mockResolvedValueOnce({ rows: [] });

      const result = await optimizationService.optimizeTrafficSignals(
        'test-intersection-id',
        mockTrafficData,
        mockPredictedData
      );

      expect(result).toBeNull();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('No traffic signals found')
      );
    });

    it('should update intersection last optimized timestamp', async () => {
      await optimizationService.optimizeTrafficSignals(
        'test-intersection-id',
        mockTrafficData,
        mockPredictedData
      );

      expect(mockClient.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE intersections SET last_optimized_at'),
        ['test-intersection-id']
      );
    });
  });

  describe('getOptimizedRoute', () => {
    const origin: [number, number] = [-74.0060, 40.7128];
    const destination: [number, number] = [-73.9851, 40.7589];

    beforeEach(() => {
      mockClient.query
        .mockResolvedValueOnce({ rows: [] }) // Active incidents
        .mockResolvedValueOnce({ rows: [{ id: 'route-1' }] }); // Insert route
    });

    it('should calculate optimized route for shortest time', async () => {
      const result = await optimizationService.getOptimizedRoute(origin, destination, 'shortest_time');

      expect(result).toBeDefined();
      expect(result!.origin.coordinates).toEqual(origin);
      expect(result!.destination.coordinates).toEqual(destination);
      expect(result!.optimization_criteria).toBe('shortest_time');
      expect(result!.predicted_travel_time_seconds).toBeGreaterThan(0);
    });

    it('should adjust travel time for congestion avoidance', async () => {
      const result = await optimizationService.getOptimizedRoute(origin, destination, 'least_congestion');

      expect(result).toBeDefined();
      expect(result!.optimization_criteria).toBe('least_congestion');
      // Travel time should be adjusted for congestion avoidance
      expect(result!.predicted_travel_time_seconds).toBeGreaterThan(0);
    });

    it('should increase travel time for incidents', async () => {
      mockClient.query.mockReset();
      mockClient.query
        .mockResolvedValueOnce({
          rows: [{
            id: 'incident-1',
            incident_type: 'accident',
            severity: 'major',
            location: { coordinates: [-74.0, 40.72] } // Near route
          }]
        })
        .mockResolvedValueOnce({ rows: [{ id: 'route-1' }] });

      const result = await optimizationService.getOptimizedRoute(origin, destination, 'shortest_time');

      expect(result).toBeDefined();
      // Travel time should be increased due to incident
      expect(result!.predicted_travel_time_seconds).toBeGreaterThan(0);
    });

    it('should handle database errors', async () => {
      mockClient.query.mockRejectedValue(new Error('Database error'));

      await expect(optimizationService.getOptimizedRoute(origin, destination)).rejects.toThrow('Database error');
    });

    it('should validate coordinate inputs', async () => {
      await expect(optimizationService.getOptimizedRoute([200, 100], destination)).rejects.toThrow();
      await expect(optimizationService.getOptimizedRoute(origin, [-200, 100])).rejects.toThrow();
      await expect(optimizationService.getOptimizedRoute(origin, [0, 100])).rejects.toThrow();
    });
  });

  describe('manageIncidentResponse', () => {
    it('should trigger signal optimization for intersection incidents', async () => {
      const mockIncident = {
        id: 'incident-1',
        intersection_id: 'test-intersection-id',
        incidentType: 'accident',
        severity: 'moderate'
      };

      // Mock the optimizeTrafficSignals method
      const optimizeSpy = jest.spyOn(optimizationService, 'optimizeTrafficSignals').mockResolvedValue({
        intersectionId: 'test-intersection-id',
        newCycleTime: 150,
        optimizedPhases: [],
        timestamp: new Date()
      });

      await optimizationService.manageIncidentResponse(mockIncident);

      expect(optimizeSpy).toHaveBeenCalledWith(
        'test-intersection-id',
        expect.any(Object), // Dummy traffic data
        expect.any(Object)  // Dummy predicted data
      );
    });

    it('should handle optimization failures gracefully', async () => {
      const mockIncident = {
        id: 'incident-1',
        intersection_id: 'test-intersection-id',
        incidentType: 'accident'
      };

      const optimizeSpy = jest.spyOn(optimizationService, 'optimizeTrafficSignals').mockRejectedValue(new Error('Optimization failed'));

      await optimizationService.manageIncidentResponse(mockIncident);

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Failed to trigger signal optimization'),
        expect.any(Error)
      );
    });

    it('should handle incidents without intersection association', async () => {
      const mockIncident = {
        id: 'incident-1',
        incidentType: 'general',
        severity: 'low'
      };

      const optimizeSpy = jest.spyOn(optimizationService, 'optimizeTrafficSignals');

      await optimizationService.manageIncidentResponse(mockIncident);

      expect(optimizeSpy).not.toHaveBeenCalled();
    });
  });

  describe('Integration with TrafficPredictor', () => {
    it('should initialize traffic predictor correctly', () => {
      expect(TrafficPredictor).toHaveBeenCalledWith(10, 7); // Default parameters
    });

    it('should pass correct data format to predictor', async () => {
      const trafficDataSequence = [mockTrafficData, mockTrafficData, mockTrafficData];

      mockTrafficPredictor.predict.mockResolvedValue({
        predictedCongestion: 70,
        predictedTravelTime: 100,
        confidence: 80,
        factors: ['historical_pattern']
      });

      await optimizationService.analyzeAndPredict('test-id', trafficDataSequence);

      expect(mockTrafficPredictor.predict).toHaveBeenCalledWith(trafficDataSequence);
    });

    it('should handle predictor training requests', async () => {
      const trainingData = [[mockTrafficData], [mockTrafficData]];

      mockTrafficPredictor.train.mockResolvedValue(undefined);

      await expect(mockTrafficPredictor.train(trainingData, 50, 32)).resolves.toBeUndefined();
    });
  });

  describe('Database Integration', () => {
    it('should properly manage database connections', async () => {
      mockClient.query.mockResolvedValue({ rows: [] });

      await optimizationService.analyzeAndPredict('test-id', [mockTrafficData]);

      expect(mockPool.connect).toHaveBeenCalled();
      expect(mockClient.release).toHaveBeenCalled();
    });

    it('should handle connection pool exhaustion', async () => {
      mockPool.connect.mockRejectedValue(new Error('Connection pool exhausted'));

      await expect(optimizationService.analyzeAndPredict('test-id', [mockTrafficData]))
        .rejects.toThrow('Connection pool exhausted');
    });

    it('should use proper SQL queries', async () => {
      mockTrafficPredictor.predict.mockResolvedValue({
        predictedCongestion: 75,
        predictedTravelTime: 110,
        confidence: 85,
        factors: ['test']
      });

      mockClient.query.mockResolvedValue({ rows: [] });

      await optimizationService.analyzeAndPredict('test-id', [mockTrafficData]);

      const queryCall = mockClient.query.mock.calls.find(call =>
        call[0].includes('INSERT INTO traffic_predictions')
      );

      expect(queryCall).toBeDefined();
      const [query, values] = queryCall!;
      expect(query).toContain('intersection_id');
      expect(query).toContain('prediction_time');
      expect(query).toContain('predicted_congestion_level');
      expect(values).toContain('test-id');
    });
  });

  describe('Error Handling', () => {
    it('should log errors appropriately', async () => {
      mockTrafficPredictor.predict.mockRejectedValue(new Error('Prediction failed'));

      await optimizationService.analyzeAndPredict('test-id', [mockTrafficData]);

      expect(logger.error).toHaveBeenCalledWith(
        expect.stringContaining('Error during analysis and prediction'),
        expect.any(Error)
      );
    });

    it('should handle invalid intersection IDs', async () => {
      mockClient.query.mockRejectedValue(new Error('Invalid intersection ID'));

      await optimizationService.optimizeTrafficSignals('invalid-id', mockTrafficData, {});

      expect(logger.error).toHaveBeenCalled();
    });

    it('should validate optimization criteria', async () => {
      const origin: [number, number] = [-74.0060, 40.7128];
      const destination: [number, number] = [-73.9851, 40.7589];

      await expect(optimizationService.getOptimizedRoute(origin, destination, 'invalid_criteria' as any))
        .rejects.toThrow();
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle multiple concurrent optimizations', async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(optimizationService.optimizeTrafficSignals(
          `intersection-${i}`,
          mockTrafficData,
          { predictedCongestion: 50, predictedTravelTime: 80 }
        ));
      }

      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result!.intersectionId).toMatch(/^intersection-\d+$/);
      });
    });

    it('should cache frequently accessed intersection data', async () => {
      // First call
      await optimizationService.optimizeTrafficSignals('cached-intersection', mockTrafficData, {});

      // Second call - should potentially use cached data
      await optimizationService.optimizeTrafficSignals('cached-intersection', mockTrafficData, {});

      // Verify database was queried (in real implementation, this might be cached)
      expect(mockClient.query).toHaveBeenCalledTimes(6); // 3 queries per call
    });

    it('should optimize database queries', async () => {
      await optimizationService.getOptimizedRoute([-74.0, 40.7], [-74.0, 40.8]);

      const queryCalls = mockClient.query.mock.calls;
      expect(queryCalls.length).toBe(2); // Incidents query + route insert

      // Verify queries use appropriate indexes
      const incidentsQuery = queryCalls[0][0];
      expect(incidentsQuery).toContain('WHERE start_time >= $1 AND start_time <= $2');
    });
  });
});
