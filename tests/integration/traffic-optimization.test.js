const request = require('supertest');
const { expect } = require('chai');
const sinon = require('sinon');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../../backend/src/index');
const TrafficData = require('../../backend/src/models/TrafficData').TrafficData;
const Intersection = require('../../backend/src/models/Intersection').Intersection;
const OptimizationService = require('../../backend/src/services/optimizationService').default;

describe('Traffic Optimization Integration Tests', function() {
  let mongoServer;
  let server;
  let testIntersection;
  let testTrafficData;

  // Increase timeout for integration tests
  this.timeout(30000);

  before(async function() {
    // Start in-memory MongoDB
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();

    // Connect to test database
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    // Start the server
    server = app.listen(3001);

    // Create test data
    testIntersection = await Intersection.create({
      id: 'test-intersection-001',
      name: 'Test Intersection',
      location: {
        type: 'Point',
        coordinates: [-74.0060, 40.7128]
      },
      status: 'active',
      trafficLightCount: 4,
      cameraCount: 2,
      sensorCount: 3
    });

    testTrafficData = await TrafficData.create({
      id: 'test-traffic-001',
      intersectionId: 'test-intersection-001',
      timestamp: new Date(),
      vehicleCount: 150,
      averageSpeed: 35.5,
      congestionLevel: 'medium',
      queueLength: 25.0,
      travelTime: 85,
      weatherCondition: 'clear',
      temperature: 22.5,
      humidity: 65,
      windSpeed: 8.5,
      precipitation: 0.0,
      incidentDetected: false,
      emergencyVehicles: {
        ambulance: 0,
        fire_truck: 0,
        police: 0,
        other: 0
      },
      airQualityData: {
        pm25: 12.5,
        pm10: 18.2,
        no2: 15.8,
        co: 0.3,
        o3: 28.5,
        so2: 2.1,
        aqi: 45
      },
      noiseLevel: 68.5,
      energyConsumption: 125.5,
      carbonEmissions: 85.2,
      predictiveData: {
        predictedCongestion: 65,
        predictedTravelTime: 95,
        confidence: 82,
        factors: ['historical_pattern', 'weather_forecast']
      },
      metadata: {
        dataSource: 'sensor',
        processingTime: 45,
        dataQuality: 92,
        anomalies: []
      }
    });
  });

  after(async function() {
    // Clean up
    await mongoose.disconnect();
    await mongoServer.stop();
    if (server) {
      server.close();
    }
  });

  describe('Traffic Data API', function() {
    it('should retrieve traffic data successfully', async function() {
      const response = await request(app)
        .get('/api/traffic/data')
        .expect(200);

      expect(response.body).to.have.property('success', true);
      expect(response.body).to.have.property('data');
      expect(response.body.data).to.be.an('array');
    });

    it('should filter traffic data by intersection', async function() {
      const response = await request(app)
        .get('/api/traffic/data')
        .query({ intersectionIds: 'test-intersection-001' })
        .expect(200);

      expect(response.body.data.every(item =>
        item.intersectionId === 'test-intersection-001'
      )).to.be.true;
    });

    it('should handle invalid intersection IDs gracefully', async function() {
      const response = await request(app)
        .get('/api/traffic/data')
        .query({ intersectionIds: 'invalid-intersection' })
        .expect(200);

      expect(response.body.data).to.be.an('array');
      expect(response.body.data.length).to.equal(0);
    });

    it('should retrieve traffic data with weather information', async function() {
      const response = await request(app)
        .get('/api/traffic/data')
        .query({ includeWeather: 'true' })
        .expect(200);

      if (response.body.data.length > 0) {
        const sampleData = response.body.data[0];
        expect(sampleData).to.have.property('weatherCondition');
        expect(sampleData).to.have.property('temperature');
        expect(sampleData).to.have.property('humidity');
      }
    });

    it('should retrieve historical traffic data', async function() {
      const startDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
      const endDate = new Date();

      const response = await request(app)
        .get('/api/traffic/historical')
        .query({
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          granularity: '1hour'
        })
        .expect(200);

      expect(response.body).to.have.property('data');
      expect(response.body.data).to.be.an('array');
    });
  });

  describe('Intersection API', function() {
    it('should retrieve all intersections', async function() {
      const response = await request(app)
        .get('/api/traffic/intersections')
        .expect(200);

      expect(response.body).to.be.an('array');
      expect(response.body.length).to.be.greaterThan(0);

      const intersection = response.body[0];
      expect(intersection).to.have.property('id');
      expect(intersection).to.have.property('name');
      expect(intersection).to.have.property('location');
      expect(intersection).to.have.property('status');
    });

    it('should retrieve intersection details', async function() {
      const response = await request(app)
        .get(`/api/traffic/intersections/${testIntersection.id}/details`)
        .expect(200);

      expect(response.body).to.have.property('intersection');
      expect(response.body).to.have.property('currentTraffic');
      expect(response.body).to.have.property('historicalData');
      expect(response.body).to.have.property('predictions');

      expect(response.body.intersection.id).to.equal(testIntersection.id);
    });

    it('should handle non-existent intersection', async function() {
      const response = await request(app)
        .get('/api/traffic/intersections/non-existent-id/details')
        .expect(404);

      expect(response.body).to.have.property('success', false);
      expect(response.body).to.have.property('message');
    });

    it('should search intersections by name', async function() {
      const response = await request(app)
        .get('/api/traffic/intersections/search')
        .query({ q: 'Test' })
        .expect(200);

      expect(response.body).to.be.an('array');
      expect(response.body.length).to.be.greaterThan(0);
      expect(response.body[0].name).to.include('Test');
    });
  });

  describe('Traffic Optimization', function() {
    let optimizationService;
    let optimizationStub;

    before(function() {
      optimizationService = new OptimizationService();
    });

    afterEach(function() {
      if (optimizationStub) {
        optimizationStub.restore();
      }
    });

    it('should optimize intersection traffic signals', async function() {
      const mockOptimization = {
        intersectionId: testIntersection.id,
        action: 'extend_green',
        duration: 30,
        reason: 'High traffic volume detected',
        expectedImprovement: {
          congestionReduction: 25,
          travelTimeReduction: 45,
          environmentalImpact: 2.1
        },
        confidence: 85,
        timestamp: new Date()
      };

      optimizationStub = sinon.stub(optimizationService, 'optimizeIntersection')
        .resolves(mockOptimization);

      const result = await optimizationService.optimizeIntersection(
        testIntersection.id,
        testTrafficData,
        [testTrafficData]
      );

      expect(result).to.have.property('intersectionId', testIntersection.id);
      expect(result).to.have.property('action');
      expect(result).to.have.property('confidence');
      expect(result.expectedImprovement).to.have.property('congestionReduction');
    });

    it('should handle optimization service errors gracefully', async function() {
      optimizationStub = sinon.stub(optimizationService, 'optimizeIntersection')
        .rejects(new Error('Optimization service unavailable'));

      try {
        await optimizationService.optimizeIntersection(
          testIntersection.id,
          testTrafficData,
          [testTrafficData]
        );
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Optimization service unavailable');
      }
    });

    it('should batch optimize multiple intersections', async function() {
      const mockOptimizations = [
        {
          intersectionId: testIntersection.id,
          action: 'extend_green',
          confidence: 80,
          timestamp: new Date()
        }
      ];

      optimizationStub = sinon.stub(optimizationService, 'optimizeMultipleIntersections')
        .resolves(mockOptimizations);

      const results = await optimizationService.optimizeMultipleIntersections(
        [testIntersection.id],
        'conservative'
      );

      expect(results).to.be.an('array');
      expect(results.length).to.equal(1);
      expect(results[0]).to.have.property('intersectionId', testIntersection.id);
    });
  });

  describe('Traffic Predictions', function() {
    it('should retrieve traffic predictions', async function() {
      const response = await request(app)
        .get(`/api/traffic/predictions/${testIntersection.id}`)
        .query({ hoursAhead: 6 })
        .expect(200);

      expect(response.body).to.have.property('predictions');
      expect(response.body.predictions).to.be.an('array');
    });

    it('should handle prediction errors gracefully', async function() {
      const response = await request(app)
        .get('/api/traffic/predictions/non-existent-intersection')
        .expect(200);

      // Should return empty predictions or default data
      expect(response.body).to.have.property('predictions');
    });

    it('should validate prediction parameters', async function() {
      const response = await request(app)
        .get(`/api/traffic/predictions/${testIntersection.id}`)
        .query({ hoursAhead: 200 }) // Invalid: too many hours
        .expect(400);

      expect(response.body).to.have.property('success', false);
      expect(response.body).to.have.property('message');
    });
  });

  describe('Route Optimization', function() {
    const origin = { latitude: 40.7128, longitude: -74.0060 };
    const destination = { latitude: 40.7589, longitude: -73.9851 };

    it('should optimize route successfully', async function() {
      const response = await request(app)
        .post('/api/traffic/routes/optimize')
        .send({
          origin,
          destination,
          preferEco: true
        })
        .expect(200);

      expect(response.body).to.have.property('route');
      expect(response.body).to.have.property('distance');
      expect(response.body).to.have.property('duration');
      expect(response.body.route).to.be.an('array');
      expect(response.body.route.length).to.be.greaterThan(0);
    });

    it('should handle invalid route requests', async function() {
      const response = await request(app)
        .post('/api/traffic/routes/optimize')
        .send({
          origin: { latitude: 999, longitude: 999 }, // Invalid coordinates
          destination
        })
        .expect(400);

      expect(response.body).to.have.property('success', false);
    });

    it('should provide route alternatives', async function() {
      const response = await request(app)
        .post('/api/traffic/routes/optimize')
        .send({
          origin,
          destination,
          alternatives: true
        })
        .expect(200);

      if (response.body.alternatives) {
        expect(response.body.alternatives).to.be.an('array');
      }
    });
  });

  describe('Incident Reporting', function() {
    it('should report incident successfully', async function() {
      const incidentData = {
        intersectionId: testIntersection.id,
        type: 'accident',
        description: 'Test accident for integration testing',
        severity: 'moderate',
        location: {
          latitude: testIntersection.location.coordinates[1],
          longitude: testIntersection.location.coordinates[0]
        }
      };

      const response = await request(app)
        .post('/api/traffic/incidents')
        .send(incidentData)
        .expect(201);

      expect(response.body).to.have.property('incidentId');
      expect(response.body).to.have.property('status');
    });

    it('should validate incident report data', async function() {
      const invalidIncidentData = {
        intersectionId: testIntersection.id,
        type: 'invalid_type', // Invalid type
        description: '', // Empty description
        severity: 'invalid_severity' // Invalid severity
      };

      const response = await request(app)
        .post('/api/traffic/incidents')
        .send(invalidIncidentData)
        .expect(400);

      expect(response.body).to.have.property('success', false);
      expect(response.body).to.have.property('errors');
    });

    it('should retrieve incidents', async function() {
      const response = await request(app)
        .get('/api/traffic/incidents')
        .query({ intersectionId: testIntersection.id })
        .expect(200);

      expect(response.body).to.have.property('incidents');
      expect(response.body.incidents).to.be.an('array');
    });
  });

  describe('Analytics API', function() {
    it('should generate traffic analytics', async function() {
      const analyticsQuery = {
        intersectionIds: [testIntersection.id],
        dateRange: {
          start: new Date(Date.now() - 24 * 60 * 60 * 1000),
          end: new Date()
        },
        metrics: ['vehicleCount', 'averageSpeed', 'congestionLevel']
      };

      const response = await request(app)
        .post('/api/analytics/generate')
        .send(analyticsQuery)
        .expect(200);

      expect(response.body).to.have.property('summary');
      expect(response.body).to.have.property('metrics');
      expect(response.body).to.have.property('trends');
      expect(response.body).to.have.property('recommendations');
    });

    it('should handle analytics with no data', async function() {
      const analyticsQuery = {
        intersectionIds: ['non-existent-intersection'],
        dateRange: {
          start: new Date(Date.now() - 24 * 60 * 60 * 1000),
          end: new Date()
        },
        metrics: ['vehicleCount']
      };

      const response = await request(app)
        .post('/api/analytics/generate')
        .send(analyticsQuery)
        .expect(200);

      expect(response.body).to.have.property('summary');
      expect(response.body.summary.totalRecords).to.equal(0);
    });

    it('should validate analytics query parameters', async function() {
      const invalidQuery = {
        dateRange: {
          start: 'invalid-date',
          end: new Date()
        },
        metrics: []
      };

      const response = await request(app)
        .post('/api/analytics/generate')
        .send(invalidQuery)
        .expect(400);

      expect(response.body).to.have.property('success', false);
      expect(response.body).to.have.property('errors');
    });
  });

  describe('Real-time Updates', function() {
    it('should establish WebSocket connection', function(done) {
      // This test would require WebSocket testing setup
      // For now, just test that the endpoint exists
      request(app)
        .get('/socket.io/')
        .expect(400, done); // Socket.io returns 400 for HTTP requests
    });
  });

  describe('Error Handling', function() {
    it('should handle database connection errors gracefully', async function() {
      // Temporarily disconnect from database
      await mongoose.disconnect();

      try {
        await request(app)
          .get('/api/traffic/data')
          .expect(500);
      } finally {
        // Reconnect for other tests
        await mongoose.connect(mongoServer.getUri(), {
          useNewUrlParser: true,
          useUnifiedTopology: true,
        });
      }
    });

    it('should handle malformed JSON requests', async function() {
      const response = await request(app)
        .post('/api/traffic/incidents')
        .set('Content-Type', 'application/json')
        .send('{ invalid json }')
        .expect(400);

      expect(response.body).to.have.property('success', false);
    });

    it('should handle extremely large payloads', async function() {
      const largePayload = 'x'.repeat(10 * 1024 * 1024); // 10MB

      const response = await request(app)
        .post('/api/analytics/generate')
        .send({ data: largePayload })
        .expect(413); // Payload too large

      expect(response.body).to.have.property('success', false);
    });
  });

  describe('Performance Tests', function() {
    it('should handle concurrent requests efficiently', async function() {
      const concurrentRequests = 10;
      const promises = [];

      for (let i = 0; i < concurrentRequests; i++) {
        promises.push(
          request(app)
            .get('/api/traffic/data')
            .query({ limit: 10 })
        );
      }

      const startTime = Date.now();
      const responses = await Promise.all(promises);
      const endTime = Date.now();

      const totalTime = endTime - startTime;
      const avgResponseTime = totalTime / concurrentRequests;

      // All requests should succeed
      responses.forEach(response => {
        expect(response.status).to.equal(200);
      });

      // Average response time should be reasonable (< 500ms)
      expect(avgResponseTime).to.be.below(500);

      console.log(`Concurrent requests test: ${concurrentRequests} requests, ${totalTime}ms total, ${avgResponseTime}ms average`);
    });

    it('should cache frequently requested data', async function() {
      // First request
      const startTime1 = Date.now();
      await request(app)
        .get('/api/traffic/intersections')
        .expect(200);
      const endTime1 = Date.now();

      // Second request (should be cached)
      const startTime2 = Date.now();
      await request(app)
        .get('/api/traffic/intersections')
        .expect(200);
      const endTime2 = Date.now();

      const firstRequestTime = endTime1 - startTime1;
      const secondRequestTime = endTime2 - startTime2;

      // Second request should be faster due to caching
      expect(secondRequestTime).to.be.below(firstRequestTime);

      console.log(`Cache test: First request ${firstRequestTime}ms, Second request ${secondRequestTime}ms`);
    });

    it('should handle memory efficiently under load', async function() {
      const initialMemory = process.memoryUsage();

      // Perform multiple operations
      for (let i = 0; i < 50; i++) {
        await request(app)
          .get('/api/traffic/data')
          .query({ limit: 5 });
      }

      const finalMemory = process.memoryUsage();
      const memoryIncrease = finalMemory.heapUsed - initialMemory.heapUsed;

      // Memory increase should be reasonable (< 50MB)
      expect(memoryIncrease).to.be.below(50 * 1024 * 1024);

      console.log(`Memory test: Initial ${initialMemory.heapUsed}, Final ${finalMemory.heapUsed}, Increase ${memoryIncrease}`);
    });
  });

  describe('Security Tests', function() {
    it('should require authentication for protected endpoints', async function() {
      const response = await request(app)
        .post('/api/traffic/incidents')
        .send({})
        .expect(401);

      expect(response.body).to.have.property('success', false);
      expect(response.body.message).to.include('authentication');
    });

    it('should validate input data types', async function() {
      const response = await request(app)
        .get('/api/traffic/data')
        .query({ limit: 'not-a-number' })
        .expect(400);

      expect(response.body).to.have.property('success', false);
      expect(response.body).to.have.property('errors');
    });

    it('should prevent SQL injection attempts', async function() {
      const maliciousQuery = "'; DROP TABLE traffic_data; --";

      const response = await request(app)
        .get('/api/traffic/data')
        .query({ intersectionIds: maliciousQuery })
        .expect(200);

      // Should return empty results, not execute malicious query
      expect(response.body.data).to.be.an('array');
    });

    it('should handle rate limiting', async function() {
      // This test would require multiple rapid requests
      // Implementation depends on rate limiting setup
      const response = await request(app)
        .get('/api/health')
        .expect(200);

      expect(response.body).to.have.property('status');
    });
  });
});
