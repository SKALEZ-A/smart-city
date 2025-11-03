import { describe, it, beforeAll, afterAll, expect, jest } from '@jest/globals';
import supertest from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import Redis from 'ioredis-mock';
import { createApp } from '../../backend/src/index';
import { TrafficData } from '../../backend/src/models/TrafficData';
import { Intersection } from '../../backend/src/models/Intersection';
import { IoTDevice } from '../../backend/src/models/IoTDevice';
import { kafka } from '../../backend/src/config/kafka';
import { redis } from '../../backend/src/config/redis';

// Mock external services
jest.mock('../../backend/src/services/weatherService');
jest.mock('../../backend/src/services/geolocationService');
jest.mock('../../backend/src/services/routingService');
jest.mock('../../backend/src/services/notificationService');

// Mock AI engine
jest.mock('../../backend/src/ai/engine', () => ({
  TrafficPredictor: jest.fn().mockImplementation(() => ({
    predict: jest.fn().mockResolvedValue({
      congestion_level: 'medium',
      predicted_travel_time: 450,
      confidence: 0.85,
      factors: ['rush_hour', 'historical_pattern']
    }),
    train: jest.fn().mockResolvedValue({ accuracy: 0.92 })
  })),
  TrafficOptimizer: jest.fn().mockImplementation(() => ({
    optimizeSignalTiming: jest.fn().mockResolvedValue({
      intersection_id: 'intersection-001',
      green_light_duration: 45,
      red_light_duration: 30,
      expected_improvement: 15.5
    }),
    optimizeRoutes: jest.fn().mockResolvedValue([
      {
        route_id: 'route-001',
        alternative_routes: [
          { path: ['A', 'B', 'C'], estimated_time: 420 },
          { path: ['A', 'D', 'C'], estimated_time: 380 }
        ]
      }
    ])
  }))
}));

describe('Traffic Optimization Integration Tests', () => {
  let app: Express.Application;
  let mongoServer: MongoMemoryServer;
  let redisMock: Redis;
  let request: supertest.SuperTest<supertest.Test>;

  const testData = {
    intersection: {
      id: 'intersection-001',
      name: 'Main & 1st Street',
      latitude: 40.7128,
      longitude: -74.0060,
      signal_type: 'traffic_light',
      lanes: 4,
      direction: 'north_south'
    },
    iotDevice: {
      id: 'device-001',
      type: 'traffic_sensor',
      intersection_id: 'intersection-001',
      status: 'active',
      last_seen: new Date(),
      battery_level: 85,
      firmware_version: '1.2.3'
    },
    trafficData: {
      intersection_id: 'intersection-001',
      timestamp: new Date(),
      vehicle_count: 45,
      average_speed: 35.2,
      congestion_level: 'medium',
      queue_length: 12,
      travel_time: 180,
      weather_condition: 'clear',
      visibility: 10000,
      temperature: 22.5,
      humidity: 65,
      wind_speed: 5.2,
      precipitation: 0,
      vehicle_types_cars: 38,
      vehicle_types_trucks: 3,
      vehicle_types_buses: 2,
      vehicle_types_motorcycles: 1,
      vehicle_types_bicycles: 1,
      vehicle_types_pedestrians: 0
    }
  };

  beforeAll(async () => {
    // Setup MongoDB Memory Server
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);

    // Setup Redis Mock
    redisMock = new Redis();

    // Setup Kafka Mock (simplified for testing)
    jest.spyOn(kafka, 'producer').mockReturnValue({
      send: jest.fn().mockResolvedValue(undefined),
      connect: jest.fn().mockResolvedValue(undefined),
      disconnect: jest.fn().mockResolvedValue(undefined)
    } as any);

    jest.spyOn(kafka, 'consumer').mockReturnValue({
      subscribe: jest.fn().mockResolvedValue(undefined),
      run: jest.fn().mockResolvedValue(undefined),
      connect: jest.fn().mockResolvedValue(undefined),
      disconnect: jest.fn().mockResolvedValue(undefined)
    } as any);

    // Create Express app
    app = createApp();
    request = supertest(app);

    // Seed test data
    await Intersection.create(testData.intersection);
    await IoTDevice.create(testData.iotDevice);
    await TrafficData.create(testData.trafficData);
  }, 30000);

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
    await redisMock.disconnect();
    jest.clearAllMocks();
  }, 30000);

  describe('Traffic Data Management', () => {
    it('should retrieve traffic data for an intersection', async () => {
      const response = await request
        .get('/api/traffic/intersection/intersection-001')
        .expect(200);

      expect(response.body).toHaveProperty('intersection_id', 'intersection-001');
      expect(response.body).toHaveProperty('vehicle_count');
      expect(response.body).toHaveProperty('congestion_level');
      expect(response.body).toHaveProperty('average_speed');
    });

    it('should create new traffic data entry', async () => {
      const newTrafficData = {
        ...testData.trafficData,
        timestamp: new Date(Date.now() + 300000), // 5 minutes later
        vehicle_count: 52
      };

      const response = await request
        .post('/api/traffic/data')
        .send(newTrafficData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('vehicle_count', 52);
    });

    it('should update traffic data', async () => {
      const updateData = {
        congestion_level: 'high',
        vehicle_count: 65
      };

      const response = await request
        .put('/api/traffic/data/intersection-001')
        .send(updateData)
        .expect(200);

      expect(response.body).toHaveProperty('congestion_level', 'high');
      expect(response.body).toHaveProperty('vehicle_count', 65);
    });

    it('should retrieve traffic data with time range', async () => {
      const startTime = new Date(Date.now() - 3600000); // 1 hour ago
      const endTime = new Date();

      const response = await request
        .get('/api/traffic/data')
        .query({
          intersection_id: 'intersection-001',
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString()
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0]).toHaveProperty('intersection_id', 'intersection-001');
    });
  });

  describe('Traffic Prediction Integration', () => {
    it('should generate traffic predictions', async () => {
      const response = await request
        .post('/api/predictions/traffic')
        .send({
          intersection_id: 'intersection-001',
          prediction_horizon: 6,
          include_factors: true
        })
        .expect(200);

      expect(response.body).toHaveProperty('intersection_id', 'intersection-001');
      expect(response.body).toHaveProperty('predictions');
      expect(response.body.predictions).toHaveLength(6);
      expect(response.body).toHaveProperty('confidence');
      expect(response.body).toHaveProperty('factors');
    });

    it('should retrieve prediction history', async () => {
      const response = await request
        .get('/api/predictions/history/intersection-001')
        .query({
          limit: 10,
          include_accuracy: true
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty('intersection_id', 'intersection-001');
        expect(response.body[0]).toHaveProperty('predicted_congestion');
        expect(response.body[0]).toHaveProperty('actual_congestion');
        expect(response.body[0]).toHaveProperty('accuracy');
      }
    });

    it('should update prediction model', async () => {
      const response = await request
        .post('/api/predictions/train')
        .send({
          intersection_id: 'intersection-001',
          training_data_period: '24h',
          model_parameters: {
            epochs: 50,
            batch_size: 32
          }
        })
        .expect(202); // Accepted for async processing

      expect(response.body).toHaveProperty('training_job_id');
      expect(response.body).toHaveProperty('status', 'queued');
      expect(response.body).toHaveProperty('estimated_completion_time');
    });
  });

  describe('Traffic Signal Optimization', () => {
    it('should optimize signal timing for intersection', async () => {
      const response = await request
        .post('/api/optimization/signals')
        .send({
          intersection_id: 'intersection-001',
          current_conditions: {
            congestion_level: 'high',
            vehicle_count: 65,
            emergency_vehicles: false
          },
          optimization_criteria: {
            minimize_congestion: true,
            prioritize_emergency: true,
            balance_flow: true
          }
        })
        .expect(200);

      expect(response.body).toHaveProperty('intersection_id', 'intersection-001');
      expect(response.body).toHaveProperty('optimized_timing');
      expect(response.body.optimized_timing).toHaveProperty('green_light_duration');
      expect(response.body.optimized_timing).toHaveProperty('red_light_duration');
      expect(response.body).toHaveProperty('expected_improvement');
    });

    it('should retrieve signal timing history', async () => {
      const response = await request
        .get('/api/optimization/signals/history/intersection-001')
        .query({
          start_date: new Date(Date.now() - 86400000).toISOString(), // 24 hours ago
          end_date: new Date().toISOString()
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty('intersection_id', 'intersection-001');
        expect(response.body[0]).toHaveProperty('timing_configuration');
        expect(response.body[0]).toHaveProperty('performance_metrics');
      }
    });

    it('should handle emergency vehicle priority', async () => {
      const response = await request
        .post('/api/optimization/emergency')
        .send({
          intersection_id: 'intersection-001',
          emergency_vehicle: {
            type: 'ambulance',
            priority_level: 'high',
            estimated_arrival: 120, // seconds
            direction: 'northbound'
          }
        })
        .expect(200);

      expect(response.body).toHaveProperty('emergency_signal_plan');
      expect(response.body.emergency_signal_plan).toHaveProperty('green_light_extended');
      expect(response.body.emergency_signal_plan).toHaveProperty('estimated_clear_time');
    });
  });

  describe('Route Optimization', () => {
    it('should calculate optimal routes', async () => {
      const response = await request
        .post('/api/routing/optimize')
        .send({
          origin: {
            latitude: 40.7128,
            longitude: -74.0060
          },
          destination: {
            latitude: 40.7589,
            longitude: -73.9851
          },
          preferences: {
            minimize_time: true,
            avoid_congestion: true,
            eco_friendly: false
          },
          alternatives: 3
        })
        .expect(200);

      expect(response.body).toHaveProperty('routes');
      expect(Array.isArray(response.body.routes)).toBe(true);
      expect(response.body.routes.length).toBeGreaterThan(0);
      expect(response.body.routes[0]).toHaveProperty('path');
      expect(response.body.routes[0]).toHaveProperty('estimated_time');
      expect(response.body.routes[0]).toHaveProperty('congestion_level');
    });

    it('should provide real-time route updates', async () => {
      const response = await request
        .get('/api/routing/realtime/route-001')
        .expect(200);

      expect(response.body).toHaveProperty('route_id', 'route-001');
      expect(response.body).toHaveProperty('current_status');
      expect(response.body).toHaveProperty('estimated_arrival');
      expect(response.body).toHaveProperty('traffic_updates');
    });

    it('should handle route rerouting due to incidents', async () => {
      // First create an incident
      await request
        .post('/api/incidents')
        .send({
          intersection_id: 'intersection-001',
          type: 'accident',
          severity: 'high',
          description: 'Multi-vehicle accident blocking lane',
          affected_lanes: ['northbound_lane_1', 'northbound_lane_2']
        })
        .expect(201);

      // Then request route optimization
      const response = await request
        .post('/api/routing/reroute')
        .send({
          original_route_id: 'route-001',
          incident_location: {
            latitude: 40.7128,
            longitude: -74.0060
          },
          rerouting_criteria: {
            avoid_incidents: true,
            minimize_delay: true
          }
        })
        .expect(200);

      expect(response.body).toHaveProperty('rerouted');
      expect(response.body).toHaveProperty('new_route');
      expect(response.body.new_route).toHaveProperty('alternative_path');
      expect(response.body.new_route).toHaveProperty('estimated_delay');
    });
  });

  describe('Incident Management', () => {
    it('should report new traffic incident', async () => {
      const incidentData = {
        intersection_id: 'intersection-001',
        type: 'road_work',
        severity: 'medium',
        description: 'Scheduled road maintenance',
        location: {
          latitude: 40.7128,
          longitude: -74.0060
        },
        affected_lanes: ['southbound'],
        estimated_duration: 7200, // 2 hours
        reported_by: 'maintenance_team'
      };

      const response = await request
        .post('/api/incidents')
        .send(incidentData)
        .expect(201);

      expect(response.body).toHaveProperty('_id');
      expect(response.body).toHaveProperty('incident_id');
      expect(response.body).toHaveProperty('status', 'reported');
      expect(response.body).toHaveProperty('created_at');
    });

    it('should retrieve active incidents', async () => {
      const response = await request
        .get('/api/incidents/active')
        .query({
          intersection_id: 'intersection-001',
          include_resolved: false
        })
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty('intersection_id');
        expect(response.body[0]).toHaveProperty('type');
        expect(response.body[0]).toHaveProperty('severity');
        expect(response.body[0]).toHaveProperty('status');
      }
    });

    it('should update incident status', async () => {
      // First get an existing incident
      const incidentsResponse = await request
        .get('/api/incidents')
        .query({ intersection_id: 'intersection-001', limit: 1 });

      if (incidentsResponse.body.length > 0) {
        const incidentId = incidentsResponse.body[0]._id;

        const updateResponse = await request
          .put(`/api/incidents/${incidentId}`)
          .send({
            status: 'in_progress',
            updated_by: 'traffic_control_center',
            notes: 'Maintenance crew on site'
          })
          .expect(200);

        expect(updateResponse.body).toHaveProperty('status', 'in_progress');
        expect(updateResponse.body).toHaveProperty('updated_at');
      }
    });
  });

  describe('Analytics and Reporting', () => {
    it('should generate traffic flow analytics', async () => {
      const response = await request
        .get('/api/analytics/traffic-flow')
        .query({
          intersection_id: 'intersection-001',
          time_range: '24h',
          granularity: '1h',
          metrics: ['vehicle_count', 'average_speed', 'congestion_level']
        })
        .expect(200);

      expect(response.body).toHaveProperty('intersection_id', 'intersection-001');
      expect(response.body).toHaveProperty('time_range');
      expect(response.body).toHaveProperty('data_points');
      expect(Array.isArray(response.body.data_points)).toBe(true);
      expect(response.body).toHaveProperty('summary_statistics');
    });

    it('should generate congestion analysis report', async () => {
      const response = await request
        .post('/api/analytics/congestion-report')
        .send({
          intersections: ['intersection-001'],
          time_period: {
            start: new Date(Date.now() - 604800000).toISOString(), // 7 days ago
            end: new Date().toISOString()
          },
          report_type: 'detailed',
          include_recommendations: true
        })
        .expect(200);

      expect(response.body).toHaveProperty('report_id');
      expect(response.body).toHaveProperty('generated_at');
      expect(response.body).toHaveProperty('congestion_analysis');
      expect(response.body).toHaveProperty('peak_hours');
      expect(response.body).toHaveProperty('bottlenecks');
      if (response.body.recommendations) {
        expect(Array.isArray(response.body.recommendations)).toBe(true);
      }
    });

    it('should retrieve environmental impact metrics', async () => {
      const response = await request
        .get('/api/analytics/environmental')
        .query({
          intersection_id: 'intersection-001',
          time_range: '7d',
          metrics: ['carbon_emissions', 'air_quality', 'noise_levels']
        })
        .expect(200);

      expect(response.body).toHaveProperty('intersection_id', 'intersection-001');
      expect(response.body).toHaveProperty('environmental_metrics');
      expect(response.body.environmental_metrics).toHaveProperty('carbon_emissions');
      expect(response.body.environmental_metrics).toHaveProperty('air_quality_index');
      expect(response.body.environmental_metrics).toHaveProperty('noise_levels');
    });
  });

  describe('IoT Device Management', () => {
    it('should retrieve IoT device status', async () => {
      const response = await request
        .get('/api/iot/devices/intersection-001')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      if (response.body.length > 0) {
        expect(response.body[0]).toHaveProperty('device_id');
        expect(response.body[0]).toHaveProperty('status');
        expect(response.body[0]).toHaveProperty('battery_level');
        expect(response.body[0]).toHaveProperty('last_seen');
      }
    });

    it('should update device configuration', async () => {
      const response = await request
        .put('/api/iot/devices/device-001/config')
        .send({
          sampling_interval: 30,
          data_retention_days: 30,
          alert_thresholds: {
            battery_low: 20,
            signal_weak: -80
          }
        })
        .expect(200);

      expect(response.body).toHaveProperty('device_id', 'device-001');
      expect(response.body).toHaveProperty('configuration_updated');
      expect(response.body).toHaveProperty('updated_at');
    });

    it('should handle device data ingestion', async () => {
      const sensorData = {
        device_id: 'device-001',
        timestamp: new Date().toISOString(),
        sensor_readings: {
          vehicle_count: 48,
          average_speed: 34.5,
          temperature: 23.1,
          humidity: 67,
          air_quality: {
            pm25: 12.5,
            pm10: 18.3,
            no2: 15.2
          }
        },
        device_status: {
          battery_level: 82,
          signal_strength: -65,
          temperature: 28.5
        }
      };

      const response = await request
        .post('/api/iot/data')
        .send(sensorData)
        .expect(201);

      expect(response.body).toHaveProperty('data_id');
      expect(response.body).toHaveProperty('processed');
      expect(response.body).toHaveProperty('stored_influx');
      expect(response.body).toHaveProperty('published_kafka');
    });
  });

  describe('Real-time Data Streaming', () => {
    it('should establish WebSocket connection for real-time updates', async () => {
      // This would typically test WebSocket connections
      // For now, we'll test the WebSocket endpoint availability
      const response = await request
        .get('/api/realtime/status')
        .expect(200);

      expect(response.body).toHaveProperty('websocket_enabled');
      expect(response.body).toHaveProperty('active_connections');
      expect(response.body).toHaveProperty('supported_channels');
    });

    it('should publish traffic updates to Kafka', async () => {
      const trafficUpdate = {
        intersection_id: 'intersection-001',
        event_type: 'congestion_update',
        data: {
          congestion_level: 'high',
          vehicle_count: 72,
          average_speed: 28.5
        },
        timestamp: new Date().toISOString()
      };

      const response = await request
        .post('/api/realtime/publish')
        .send(trafficUpdate)
        .expect(200);

      expect(response.body).toHaveProperty('published');
      expect(response.body).toHaveProperty('topic');
      expect(response.body).toHaveProperty('partition');
      expect(response.body).toHaveProperty('offset');
    });

    it('should handle real-time subscriptions', async () => {
      const subscription = {
        client_id: 'test-client-001',
        channels: ['traffic_updates', 'incident_alerts'],
        filters: {
          intersection_ids: ['intersection-001'],
          event_types: ['congestion_update', 'incident_report']
        }
      };

      const response = await request
        .post('/api/realtime/subscribe')
        .send(subscription)
        .expect(200);

      expect(response.body).toHaveProperty('subscription_id');
      expect(response.body).toHaveProperty('channels');
      expect(response.body).toHaveProperty('status', 'active');
    });
  });

  describe('System Health and Monitoring', () => {
    it('should check system health', async () => {
      const response = await request
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('services');
      expect(response.body.services).toHaveProperty('database');
      expect(response.body.services).toHaveProperty('redis');
      expect(response.body.services).toHaveProperty('kafka');
    });

    it('should retrieve system metrics', async () => {
      const response = await request
        .get('/metrics')
        .expect(200);

      // Prometheus metrics format
      expect(typeof response.text).toBe('string');
      expect(response.text).toContain('# HELP');
      expect(response.text).toContain('# TYPE');
    });

    it('should handle rate limiting', async () => {
      // Make multiple rapid requests to test rate limiting
      const promises = [];
      for (let i = 0; i < 15; i++) {
        promises.push(
          request
            .get('/api/traffic/intersection/intersection-001')
            .set('X-API-Key', 'test-key')
        );
      }

      const results = await Promise.all(promises);

      // Some requests should be rate limited (429 status)
      const rateLimited = results.some(result => result.status === 429);
      expect(rateLimited).toBe(true);
    });

    it('should handle authentication', async () => {
      const response = await request
        .get('/api/admin/system-status')
        .expect(401); // Unauthorized

      expect(response.body).toHaveProperty('error', 'Unauthorized');
    });
  });

  describe('Error Handling and Resilience', () => {
    it('should handle invalid intersection ID gracefully', async () => {
      const response = await request
        .get('/api/traffic/intersection/invalid-id')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('not found');
    });

    it('should validate input data', async () => {
      const invalidData = {
        intersection_id: 'intersection-001',
        vehicle_count: -5, // Invalid negative value
        congestion_level: 'invalid_level'
      };

      const response = await request
        .post('/api/traffic/data')
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('validation_errors');
    });

    it('should handle service unavailability gracefully', async () => {
      // Mock AI service failure
      const mockPredictor = require('../../backend/src/ai/engine').TrafficPredictor;
      mockPredictor.mockImplementationOnce(() => ({
        predict: jest.fn().mockRejectedValue(new Error('AI service unavailable'))
      }));

      const response = await request
        .post('/api/predictions/traffic')
        .send({
          intersection_id: 'intersection-001',
          prediction_horizon: 6
        })
        .expect(503); // Service Unavailable

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toContain('service unavailable');
    });

    it('should implement circuit breaker pattern', async () => {
      // Simulate multiple failures to trigger circuit breaker
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          request
            .post('/api/predictions/traffic')
            .send({
              intersection_id: 'intersection-001',
              prediction_horizon: 6
            })
            .catch(() => ({ status: 503 })) // Handle expected failures
        );
      }

      await Promise.all(promises);

      // Next request should be handled by circuit breaker
      const response = await request
        .post('/api/predictions/traffic')
        .send({
          intersection_id: 'intersection-001',
          prediction_horizon: 6
        })
        .catch(err => err.response);

      // Should either return 503 or be handled by fallback
      expect([503, 200]).toContain(response.status);
    });
  });

  describe('Performance and Load Testing', () => {
    it('should handle concurrent requests efficiently', async () => {
      const startTime = Date.now();

      const promises = [];
      for (let i = 0; i < 50; i++) {
        promises.push(
          request
            .get('/api/traffic/intersection/intersection-001')
            .timeout(5000)
        );
      }

      const results = await Promise.all(promises);
      const endTime = Date.now();

      const successCount = results.filter(r => r.status === 200).length;
      const avgResponseTime = (endTime - startTime) / results.length;

      expect(successCount).toBeGreaterThan(45); // At least 90% success rate
      expect(avgResponseTime).toBeLessThan(1000); // Less than 1 second average
    });

    it('should handle large data payloads', async () => {
      // Create a large batch of traffic data
      const batchData = [];
      for (let i = 0; i < 100; i++) {
        batchData.push({
          ...testData.trafficData,
          timestamp: new Date(Date.now() + i * 60000), // 1 minute intervals
          vehicle_count: Math.floor(Math.random() * 100) + 20
        });
      }

      const response = await request
        .post('/api/traffic/data/batch')
        .send({ data: batchData })
        .timeout(10000)
        .expect(201);

      expect(response.body).toHaveProperty('inserted_count', 100);
      expect(response.body).toHaveProperty('processing_time');
    });

    it('should maintain performance under sustained load', async () => {
      const testDuration = 30000; // 30 seconds
      const startTime = Date.now();
      let requestCount = 0;
      let errorCount = 0;

      while (Date.now() - startTime < testDuration) {
        try {
          await request
            .get('/api/traffic/intersection/intersection-001')
            .timeout(2000);
          requestCount++;
        } catch (error) {
          errorCount++;
        }

        // Small delay to avoid overwhelming
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      const successRate = requestCount / (requestCount + errorCount);

      expect(successRate).toBeGreaterThan(0.95); // 95% success rate
      expect(requestCount).toBeGreaterThan(100); // At least 100 successful requests
    });
  });
});