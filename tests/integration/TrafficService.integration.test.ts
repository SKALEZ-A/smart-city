// Traffic Service Integration Tests
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrafficService } from '../../../backend/src/services/TrafficService';
import { TrafficData } from '../../../backend/src/models/TrafficData';
import { Intersection } from '../../../backend/src/models/Intersection';
import { TrafficPrediction } from '../../../backend/src/models/TrafficPrediction';
import { TrafficIncident } from '../../../backend/src/models/TrafficIncident';
import { WeatherData } from '../../../backend/src/models/WeatherData';
import { CacheService } from '../../../backend/src/services/CacheService';
import { AIService } from '../../../backend/src/services/AIService';
import { IoTService } from '../../../backend/src/services/IoTService';
import { NotificationService } from '../../../backend/src/services/NotificationService';
import { EventEmitter2 } from '@nestjs/event-emitter';

describe('TrafficService (Integration)', () => {
  let service: TrafficService;
  let trafficDataRepository: Repository<TrafficData>;
  let intersectionRepository: Repository<Intersection>;
  let predictionRepository: Repository<TrafficPrediction>;
  let incidentRepository: Repository<TrafficIncident>;
  let weatherRepository: Repository<WeatherData>;
  let cacheService: CacheService;
  let aiService: AIService;
  let iotService: IoTService;
  let notificationService: NotificationService;
  let eventEmitter: EventEmitter2;

  const mockIntersection: Intersection = {
    id: 'int-001',
    name: 'Main St & 1st Ave',
    location: { latitude: 40.7128, longitude: -74.0060 },
    type: 'signalized',
    lanes: 4,
    trafficVolume: 15000,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  const mockTrafficData: TrafficData = {
    id: 'td-001',
    intersectionId: 'int-001',
    timestamp: new Date(),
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
    signalStates: [],
    intersection: mockIntersection,
    weatherData: null,
    createdAt: new Date(),
    updatedAt: new Date()
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrafficService,
        {
          provide: getRepositoryToken(TrafficData),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              leftJoinAndSelect: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              offset: jest.fn().mockReturnThis(),
              getMany: jest.fn(),
              getRawOne: jest.fn(),
              select: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis()
            }))
          }
        },
        {
          provide: getRepositoryToken(Intersection),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              select: jest.fn().mockReturnThis(),
              leftJoin: jest.fn().mockReturnThis(),
              groupBy: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              getRawOne: jest.fn()
            }))
          }
        },
        {
          provide: getRepositoryToken(TrafficPrediction),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              select: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              orderBy: jest.fn().mockReturnThis(),
              limit: jest.fn().mockReturnThis(),
              getRawOne: jest.fn()
            }))
          }
        },
        {
          provide: getRepositoryToken(TrafficIncident),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              select: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              getRawOne: jest.fn()
            }))
          }
        },
        {
          provide: getRepositoryToken(WeatherData),
          useValue: {
            find: jest.fn()
          }
        },
        {
          provide: CacheService,
          useValue: {
            get: jest.fn(),
            set: jest.fn(),
            delete: jest.fn(),
            getKeys: jest.fn()
          }
        },
        {
          provide: AIService,
          useValue: {
            generatePredictions: jest.fn(),
            detectAnomaly: jest.fn(),
            optimizeSignals: jest.fn(),
            calculateRoutes: jest.fn(),
            updateModelWithIncident: jest.fn()
          }
        },
        {
          provide: IoTService,
          useValue: {
            sendSignalCommands: jest.fn()
          }
        },
        {
          provide: NotificationService,
          useValue: {
            sendIncidentAlert: jest.fn(),
            sendAnomalyAlert: jest.fn()
          }
        },
        {
          provide: EventEmitter2,
          useValue: {
            emit: jest.fn()
          }
        }
      ]
    }).compile();

    service = module.get<TrafficService>(TrafficService);
    trafficDataRepository = module.get<Repository<TrafficData>>(getRepositoryToken(TrafficData));
    intersectionRepository = module.get<Repository<Intersection>>(getRepositoryToken(Intersection));
    predictionRepository = module.get<Repository<TrafficPrediction>>(getRepositoryToken(TrafficPrediction));
    incidentRepository = module.get<Repository<TrafficIncident>>(getRepositoryToken(TrafficIncident));
    weatherRepository = module.get<Repository<WeatherData>>(getRepositoryToken(WeatherData));
    cacheService = module.get<CacheService>(CacheService);
    aiService = module.get<AIService>(AIService);
    iotService = module.get<IoTService>(IoTService);
    notificationService = module.get<NotificationService>(NotificationService);
    eventEmitter = module.get<EventEmitter2>(EventEmitter2);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Traffic Data Retrieval', () => {
    it('should retrieve traffic data with filters', async () => {
      const mockData = [mockTrafficData];
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockData)
      };

      trafficDataRepository.createQueryBuilder = jest.fn().mockReturnValue(queryBuilder);
      cacheService.get = jest.fn().mockResolvedValue(null);

      const result = await service.getTrafficData({
        intersectionIds: ['int-001'],
        limit: 10
      });

      expect(result).toEqual(mockData);
      expect(queryBuilder.andWhere).toHaveBeenCalledWith('td.intersectionId IN (:...intersectionIds)', {
        intersectionIds: ['int-001']
      });
    });

    it('should return cached data when available', async () => {
      const cachedData = [mockTrafficData];
      cacheService.get = jest.fn().mockResolvedValue(cachedData);

      const result = await service.getTrafficData();

      expect(result).toEqual(cachedData);
      expect(trafficDataRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it('should cache query results', async () => {
      const mockData = [mockTrafficData];
      const queryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        offset: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(mockData)
      };

      trafficDataRepository.createQueryBuilder = jest.fn().mockReturnValue(queryBuilder);
      cacheService.get = jest.fn().mockResolvedValue(null);

      await service.getTrafficData({ limit: 10 });

      expect(cacheService.set).toHaveBeenCalled();
    });
  });

  describe('Traffic Data Creation', () => {
    it('should create new traffic data record', async () => {
      const newData = { ...mockTrafficData };
      delete newData.id;

      trafficDataRepository.create = jest.fn().mockReturnValue(mockTrafficData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(mockTrafficData);

      const result = await service.createTrafficData(newData);

      expect(result).toEqual(mockTrafficData);
      expect(trafficDataRepository.create).toHaveBeenCalledWith(newData);
      expect(trafficDataRepository.save).toHaveBeenCalledWith(mockTrafficData);
      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.data.created', mockTrafficData);
    });

    it('should invalidate cache after creating new data', async () => {
      trafficDataRepository.create = jest.fn().mockReturnValue(mockTrafficData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(mockTrafficData);
      cacheService.getKeys = jest.fn().mockResolvedValue(['traffic_data_key1', 'traffic_data_key2']);

      await service.createTrafficData(mockTrafficData);

      expect(cacheService.getKeys).toHaveBeenCalledWith('traffic_*');
      expect(cacheService.delete).toHaveBeenCalledTimes(2);
    });

    it('should check for anomalies after creating data', async () => {
      trafficDataRepository.create = jest.fn().mockReturnValue(mockTrafficData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(mockTrafficData);
      aiService.detectAnomaly = jest.fn().mockResolvedValue(true);

      await service.createTrafficData(mockTrafficData);

      expect(aiService.detectAnomaly).toHaveBeenCalledWith(mockTrafficData);
      expect(notificationService.sendAnomalyAlert).toHaveBeenCalledWith(mockTrafficData);
      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.anomaly.detected', mockTrafficData);
    });
  });

  describe('Traffic Statistics', () => {
    it('should calculate traffic statistics', async () => {
      const mockStats = {
        totalVehicles: 1000,
        averageSpeed: 45.5,
        averageCongestion: 0.3,
        totalVehicles: '1000',
        averageSpeed: '45.5',
        averageCongestion: '0.3'
      };

      const queryBuilder = {
        select: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue(mockStats)
      };

      trafficDataRepository.createQueryBuilder = jest.fn().mockReturnValue(queryBuilder);
      cacheService.get = jest.fn().mockResolvedValue(null);

      const result = await service.getTrafficStats();

      expect(result.totalVehicles).toBe(1000);
      expect(result.averageSpeed).toBe(45.5);
      expect(result.averageCongestion).toBe(0.3);
      expect(cacheService.set).toHaveBeenCalled();
    });

    it('should return cached statistics when available', async () => {
      const cachedStats = {
        totalVehicles: 1000,
        averageSpeed: 45.5,
        averageCongestion: 0.3,
        peakHour: { hour: 8, vehicleCount: 200 },
        busiestIntersection: { id: 'int-001', name: 'Main St', vehicleCount: 500 },
        incidentCount: 5,
        averageResponseTime: 300
      };

      cacheService.get = jest.fn().mockResolvedValue(cachedStats);

      const result = await service.getTrafficStats();

      expect(result).toEqual(cachedStats);
      expect(trafficDataRepository.createQueryBuilder).not.toHaveBeenCalled();
    });
  });

  describe('Congestion Analysis', () => {
    it('should analyze congestion patterns', async () => {
      const mockData = [mockTrafficData];
      service.getTrafficData = jest.fn().mockResolvedValue(mockData);

      const result = await service.analyzeCongestion();

      expect(result).toHaveProperty('level');
      expect(result).toHaveProperty('hotspots');
      expect(result).toHaveProperty('trends');
      expect(result).toHaveProperty('recommendations');
    });

    it('should identify congestion hotspots', async () => {
      const mockData = Array(10).fill(null).map((_, i) => ({
        ...mockTrafficData,
        id: `td-${i}`,
        intersectionId: i < 5 ? 'int-001' : 'int-002',
        congestionLevel: i < 3 ? 'severe' : 'medium'
      }));

      service.getTrafficData = jest.fn().mockResolvedValue(mockData);

      const result = await service.analyzeCongestion();

      expect(result.hotspots).toBeDefined();
      expect(Array.isArray(result.hotspots)).toBe(true);
    });

    it('should generate congestion recommendations', async () => {
      const mockData = [{
        ...mockTrafficData,
        congestionLevel: 'severe'
      }];

      service.getTrafficData = jest.fn().mockResolvedValue(mockData);

      const result = await service.analyzeCongestion();

      expect(result.recommendations).toBeDefined();
      expect(Array.isArray(result.recommendations)).toBe(true);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });
  });

  describe('Traffic Predictions', () => {
    it('should retrieve existing predictions', async () => {
      const mockPredictions = [{
        id: 'pred-001',
        intersectionId: 'int-001',
        timestamp: new Date(),
        predictionHorizon: 60
      }];

      predictionRepository.find = jest.fn().mockResolvedValue(mockPredictions);

      const result = await service.getPredictions('int-001', 60);

      expect(result).toEqual(mockPredictions);
      expect(predictionRepository.find).toHaveBeenCalledWith({
        where: {
          intersectionId: 'int-001',
          predictionHorizon: 60
        },
        order: { timestamp: 'DESC' },
        take: 10
      });
    });

    it('should generate new predictions when none exist', async () => {
      const mockNewPredictions = [{
        id: 'pred-new-001',
        intersectionId: 'int-001',
        timestamp: new Date(),
        predictionHorizon: 60
      }];

      predictionRepository.find = jest.fn().mockResolvedValue([]);
      aiService.generatePredictions = jest.fn().mockResolvedValue(mockNewPredictions);
      predictionRepository.save = jest.fn().mockResolvedValue(mockNewPredictions);

      const result = await service.getPredictions('int-001', 60);

      expect(result).toEqual(mockNewPredictions);
      expect(aiService.generatePredictions).toHaveBeenCalledWith('int-001', 60);
      expect(predictionRepository.save).toHaveBeenCalledWith(mockNewPredictions);
    });
  });

  describe('Incident Reporting', () => {
    it('should report traffic incident', async () => {
      const incidentData = {
        intersectionId: 'int-001',
        type: 'accident',
        severity: 'high',
        description: 'Major accident at intersection'
      };

      const mockIncident = {
        ...incidentData,
        id: 'incident-001',
        startTime: new Date(),
        status: 'active'
      };

      incidentRepository.create = jest.fn().mockReturnValue(mockIncident);
      incidentRepository.save = jest.fn().mockResolvedValue(mockIncident);

      const result = await service.reportIncident(incidentData);

      expect(result).toEqual(mockIncident);
      expect(notificationService.sendIncidentAlert).toHaveBeenCalledWith(mockIncident);
      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.incident.created', mockIncident);
    });

    it('should optimize signals for high-severity incidents', async () => {
      const incidentData = {
        intersectionId: 'int-001',
        type: 'accident',
        severity: 'critical',
        description: 'Critical incident requiring immediate response'
      };

      const mockIncident = {
        ...incidentData,
        id: 'incident-001',
        startTime: new Date(),
        status: 'active'
      };

      incidentRepository.create = jest.fn().mockReturnValue(mockIncident);
      incidentRepository.save = jest.fn().mockResolvedValue(mockIncident);

      await service.reportIncident(incidentData);

      expect(aiService.updateModelWithIncident).toHaveBeenCalledWith(mockIncident);
    });
  });

  describe('Signal Optimization', () => {
    it('should optimize traffic signals', async () => {
      const mockCurrentData = [mockTrafficData];
      const mockOptimization = {
        cycleLength: 120,
        greenTimes: { north: 45, south: 35, east: 25, west: 15 },
        efficiency: 0.85
      };

      service.getTrafficData = jest.fn().mockResolvedValue(mockCurrentData);
      aiService.optimizeSignals = jest.fn().mockResolvedValue(mockOptimization);

      const result = await service.optimizeSignals('int-001');

      expect(result).toEqual(mockOptimization);
      expect(service.getTrafficData).toHaveBeenCalledWith({
        intersectionIds: ['int-001'],
        limit: 100
      });
      expect(aiService.optimizeSignals).toHaveBeenCalledWith(mockCurrentData);
      expect(iotService.sendSignalCommands).toHaveBeenCalledWith('int-001', mockOptimization);
    });
  });

  describe('Route Recommendations', () => {
    it('should get route recommendations', async () => {
      const origin = '40.7128,-74.0060';
      const destination = '40.7589,-73.9851';
      const mockRoutes = [
        {
          distance: 8000,
          duration: 900,
          polyline: 'encoded_polyline',
          congestionLevel: 'medium'
        }
      ];

      aiService.calculateRoutes = jest.fn().mockResolvedValue(mockRoutes);

      const result = await service.getRouteRecommendations(origin, destination);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('estimatedDuration');
      expect(result[0]).toHaveProperty('environmentalImpact');
      expect(aiService.calculateRoutes).toHaveBeenCalledWith(origin, destination, undefined);
    });

    it('should sort routes by duration', async () => {
      const origin = '40.7128,-74.0060';
      const destination = '40.7589,-73.9851';
      const mockRoutes = [
        {
          distance: 10000,
          duration: 1200,
          polyline: 'route1',
          congestionLevel: 'high'
        },
        {
          distance: 8000,
          duration: 900,
          polyline: 'route2',
          congestionLevel: 'medium'
        }
      ];

      aiService.calculateRoutes = jest.fn().mockResolvedValue(mockRoutes);

      const result = await service.getRouteRecommendations(origin, destination);

      expect(result[0].estimatedDuration).toBeLessThan(result[1].estimatedDuration);
    });
  });

  describe('Error Handling', () => {
    it('should handle database errors gracefully', async () => {
      trafficDataRepository.createQueryBuilder = jest.fn().mockImplementation(() => {
        throw new Error('Database connection failed');
      });

      await expect(service.getTrafficData()).rejects.toThrow('Database connection failed');
    });

    it('should handle AI service errors', async () => {
      aiService.generatePredictions = jest.fn().mockRejectedValue(new Error('AI service unavailable'));

      predictionRepository.find = jest.fn().mockResolvedValue([]);

      await expect(service.getPredictions('int-001')).rejects.toThrow('AI service unavailable');
    });

    it('should handle IoT service errors', async () => {
      const mockCurrentData = [mockTrafficData];
      service.getTrafficData = jest.fn().mockResolvedValue(mockCurrentData);
      aiService.optimizeSignals = jest.fn().mockResolvedValue({});
      iotService.sendSignalCommands = jest.fn().mockRejectedValue(new Error('IoT device offline'));

      await expect(service.optimizeSignals('int-001')).rejects.toThrow('IoT device offline');
    });
  });

  describe('Event Emission', () => {
    it('should emit events for data creation', async () => {
      trafficDataRepository.create = jest.fn().mockReturnValue(mockTrafficData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(mockTrafficData);

      await service.createTrafficData(mockTrafficData);

      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.data.created', mockTrafficData);
    });

    it('should emit events for incidents', async () => {
      const incidentData = {
        intersectionId: 'int-001',
        type: 'accident',
        severity: 'high',
        description: 'Test incident'
      };

      const mockIncident = {
        ...incidentData,
        id: 'incident-001',
        startTime: new Date(),
        status: 'active'
      };

      incidentRepository.create = jest.fn().mockReturnValue(mockIncident);
      incidentRepository.save = jest.fn().mockResolvedValue(mockIncident);

      await service.reportIncident(incidentData);

      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.incident.created', mockIncident);
    });

    it('should emit events for anomalies', async () => {
      trafficDataRepository.create = jest.fn().mockReturnValue(mockTrafficData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(mockTrafficData);
      aiService.detectAnomaly = jest.fn().mockResolvedValue(true);

      await service.createTrafficData(mockTrafficData);

      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.anomaly.detected', mockTrafficData);
    });
  });

  describe('Bulk Operations', () => {
    it('should handle bulk data creation', async () => {
      const bulkData = Array(5).fill(null).map((_, i) => ({
        ...mockTrafficData,
        id: `td-bulk-${i}`,
        vehicleCount: 100 + i * 10
      }));

      trafficDataRepository.create = jest.fn().mockReturnValue(bulkData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(bulkData);

      const result = await service.bulkCreateTrafficData(bulkData);

      expect(result).toHaveLength(5);
      expect(eventEmitter.emit).toHaveBeenCalledWith('traffic.data.bulk_created', expect.any(Array));
    });

    it('should process bulk data in batches', async () => {
      const bulkData = Array(1500).fill(null).map((_, i) => ({
        ...mockTrafficData,
        id: `td-bulk-${i}`,
        vehicleCount: 100 + i
      }));

      trafficDataRepository.create = jest.fn().mockReturnValue(bulkData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(bulkData);

      await service.bulkCreateTrafficData(bulkData);

      // Should emit multiple batch events
      expect(eventEmitter.emit).toHaveBeenCalledWith('batchProcessed', expect.any(Object));
    });
  });

  describe('Performance and Monitoring', () => {
    it('should handle concurrent requests', async () => {
      const promises = Array(10).fill(null).map(() =>
        service.getTrafficData({ limit: 1 })
      );

      const results = await Promise.all(promises);

      expect(results).toHaveLength(10);
      results.forEach(result => {
        expect(Array.isArray(result)).toBe(true);
      });
    });

    it('should maintain cache consistency', async () => {
      // Create data
      trafficDataRepository.create = jest.fn().mockReturnValue(mockTrafficData);
      trafficDataRepository.save = jest.fn().mockResolvedValue(mockTrafficData);
      cacheService.getKeys = jest.fn().mockResolvedValue(['traffic_key1']);

      await service.createTrafficData(mockTrafficData);

      // Check that cache was invalidated
      expect(cacheService.getKeys).toHaveBeenCalledWith('traffic_*');
      expect(cacheService.delete).toHaveBeenCalled();
    });
  });
});
