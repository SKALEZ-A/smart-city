import { Router } from 'express';
import { HealthController } from '../controllers/healthController';

const router = Router();
const healthController = new HealthController();

/**
 * @swagger
 * /health:
 *   get:
 *     tags:
 *       - Health
 *     summary: Basic health check
 *     description: Check if the API is running and responsive
 *     responses:
 *       200:
 *         description: API is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   description: Server uptime in seconds
 *                 version:
 *                   type: string
 *                   description: API version
 *       503:
 *         description: Service is unhealthy
 */
router.get('/', async (req, res, next) => {
  try {
    await healthController.basicHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/detailed:
 *   get:
 *     tags:
 *       - Health
 *     summary: Detailed health check
 *     description: Comprehensive health check including all system components
 *     responses:
 *       200:
 *         description: All systems are healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   description: Server uptime in seconds
 *                 version:
 *                   type: string
 *                   description: API version
 *                 checks:
 *                   type: object
 *                   properties:
 *                     database:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                     redis:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                     kafka:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                     ai:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                     iot:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         connectedDevices:
 *                           type: integer
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *       503:
 *         description: One or more systems are unhealthy
 */
router.get('/detailed', async (req, res, next) => {
  try {
    await healthController.detailedHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/database:
 *   get:
 *     tags:
 *       - Health
 *     summary: Database health check
 *     description: Check database connectivity and performance
 *     responses:
 *       200:
 *         description: Database is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 database:
 *                   type: object
 *                   properties:
 *                     type:
 *                       type: string
 *                       example: "postgresql"
 *                     host:
 *                       type: string
 *                     port:
 *                       type: integer
 *                     name:
 *                       type: string
 *                     connectionCount:
 *                       type: integer
 *                     responseTime:
 *                       type: number
 *                     lastChecked:
 *                       type: string
 *                       format: date-time
 *       503:
 *         description: Database is unhealthy
 */
router.get('/database', async (req, res, next) => {
  try {
    await healthController.databaseHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/redis:
 *   get:
 *     tags:
 *       - Health
 *     summary: Redis health check
 *     description: Check Redis connectivity and performance
 *     responses:
 *       200:
 *         description: Redis is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 redis:
 *                   type: object
 *                   properties:
 *                     host:
 *                       type: string
 *                     port:
 *                       type: integer
 *                     connectedClients:
 *                       type: integer
 *                     usedMemory:
 *                       type: string
 *                     responseTime:
 *                       type: number
 *                     lastChecked:
 *                       type: string
 *                       format: date-time
 *       503:
 *         description: Redis is unhealthy
 */
router.get('/redis', async (req, res, next) => {
  try {
    await healthController.redisHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/kafka:
 *   get:
 *     tags:
 *       - Health
 *     summary: Kafka health check
 *     description: Check Kafka connectivity and message queue status
 *     responses:
 *       200:
 *         description: Kafka is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 kafka:
 *                   type: object
 *                   properties:
 *                     brokers:
 *                       type: array
 *                       items:
 *                         type: string
 *                     topics:
 *                       type: array
 *                       items:
 *                         type: string
 *                     consumerGroups:
 *                       type: array
 *                       items:
 *                         type: string
 *                     responseTime:
 *                       type: number
 *                     lastChecked:
 *                       type: string
 *                       format: date-time
 *       503:
 *         description: Kafka is unhealthy
 */
router.get('/kafka', async (req, res, next) => {
  try {
    await healthController.kafkaHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/ai:
 *   get:
 *     tags:
 *       - Health
 *     summary: AI engine health check
 *     description: Check AI engine status and model performance
 *     responses:
 *       200:
 *         description: AI engine is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 ai:
 *                   type: object
 *                   properties:
 *                     engineStatus:
 *                       type: string
 *                       enum: [running, stopped, error]
 *                     models:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                           status:
 *                             type: string
 *                           version:
 *                             type: string
 *                           accuracy:
 *                             type: number
 *                           lastUsed:
 *                             type: string
 *                             format: date-time
 *                     predictionQueue:
 *                       type: object
 *                       properties:
 *                         pending:
 *                           type: integer
 *                         processing:
 *                           type: integer
 *                         completed:
 *                           type: integer
 *                     responseTime:
 *                       type: number
 *                     lastChecked:
 *                       type: string
 *                       format: date-time
 *       503:
 *         description: AI engine is unhealthy
 */
router.get('/ai', async (req, res, next) => {
  try {
    await healthController.aiHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/iot:
 *   get:
 *     tags:
 *       - Health
 *     summary: IoT network health check
 *     description: Check IoT device connectivity and data flow
 *     responses:
 *       200:
 *         description: IoT network is healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 iot:
 *                   type: object
 *                   properties:
 *                     totalDevices:
 *                       type: integer
 *                     onlineDevices:
 *                       type: integer
 *                     offlineDevices:
 *                       type: integer
 *                     protocols:
 *                       type: object
 *                       properties:
 *                         mqtt:
 *                           type: object
 *                           properties:
 *                             connected:
 *                               type: integer
 *                             total:
 *                               type: integer
 *                         coap:
 *                           type: object
 *                           properties:
 *                             connected:
 *                               type: integer
 *                             total:
 *                               type: integer
 *                         lora:
 *                           type: object
 *                           properties:
 *                             connected:
 *                               type: integer
 *                             total:
 *                               type: integer
 *                     dataRate:
 *                       type: object
 *                       properties:
 *                         messagesPerSecond:
 *                           type: number
 *                         bytesPerSecond:
 *                           type: number
 *                     responseTime:
 *                       type: number
 *                     lastChecked:
 *                       type: string
 *                       format: date-time
 *       503:
 *         description: IoT network is unhealthy
 */
router.get('/iot', async (req, res, next) => {
  try {
    await healthController.iotHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/metrics:
 *   get:
 *     tags:
 *       - Health
 *     summary: System metrics
 *     description: Get detailed system performance metrics
 *     responses:
 *       200:
 *         description: Metrics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 system:
 *                   type: object
 *                   properties:
 *                     cpu:
 *                       type: object
 *                       properties:
 *                         usage:
 *                           type: number
 *                           description: CPU usage percentage
 *                         loadAverage:
 *                           type: array
 *                           items:
 *                             type: number
 *                     memory:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           description: Total memory in bytes
 *                         used:
 *                           type: integer
 *                           description: Used memory in bytes
 *                         free:
 *                           type: integer
 *                           description: Free memory in bytes
 *                         usagePercent:
 *                           type: number
 *                           description: Memory usage percentage
 *                     disk:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: integer
 *                           description: Total disk space in bytes
 *                         used:
 *                           type: integer
 *                           description: Used disk space in bytes
 *                         free:
 *                           type: integer
 *                           description: Free disk space in bytes
 *                         usagePercent:
 *                           type: number
 *                           description: Disk usage percentage
 *                     network:
 *                       type: object
 *                       properties:
 *                         bytesReceived:
 *                           type: integer
 *                         bytesSent:
 *                           type: integer
 *                         packetsReceived:
 *                           type: integer
 *                         packetsSent:
 *                           type: integer
 *                 application:
 *                   type: object
 *                   properties:
 *                     uptime:
 *                       type: number
 *                       description: Application uptime in seconds
 *                     version:
 *                       type: string
 *                     environment:
 *                       type: string
 *                     activeConnections:
 *                       type: integer
 *                     requestRate:
 *                       type: number
 *                       description: Requests per second
 *                     errorRate:
 *                       type: number
 *                       description: Error rate percentage
 *       503:
 *         description: System metrics unavailable
 */
router.get('/metrics', async (req, res, next) => {
  try {
    await healthController.systemMetrics(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/dependencies:
 *   get:
 *     tags:
 *       - Health
 *     summary: External dependencies health check
 *     description: Check health of external services and dependencies
 *     responses:
 *       200:
 *         description: All external dependencies are healthy
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "healthy"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 dependencies:
 *                   type: object
 *                   properties:
 *                     weather_api:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                         endpoint:
 *                           type: string
 *                     map_service:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                         endpoint:
 *                           type: string
 *                     notification_service:
 *                       type: object
 *                       properties:
 *                         status:
 *                           type: string
 *                           enum: [healthy, unhealthy]
 *                         responseTime:
 *                           type: number
 *                         lastChecked:
 *                           type: string
 *                           format: date-time
 *                         endpoint:
 *                           type: string
 *                     external_apis:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           name:
 *                             type: string
 *                           status:
 *                             type: string
 *                           responseTime:
 *                             type: number
 *                           lastChecked:
 *                             type: string
 *                             format: date-time
 *       503:
 *         description: One or more external dependencies are unhealthy
 */
router.get('/dependencies', async (req, res, next) => {
  try {
    await healthController.dependenciesHealthCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/readiness:
 *   get:
 *     tags:
 *       - Health
 *     summary: Readiness probe
 *     description: Check if the application is ready to serve traffic
 *     responses:
 *       200:
 *         description: Application is ready
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "ready"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 checks:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       name:
 *                         type: string
 *                       status:
 *                         type: string
 *                         enum: [ready, not_ready]
 *                       message:
 *                         type: string
 *       503:
 *         description: Application is not ready
 */
router.get('/readiness', async (req, res, next) => {
  try {
    await healthController.readinessCheck(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /health/liveness:
 *   get:
 *     tags:
 *       - Health
 *     summary: Liveness probe
 *     description: Check if the application is alive and responsive
 *     responses:
 *       200:
 *         description: Application is alive
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: "alive"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 uptime:
 *                   type: number
 *                   description: Application uptime in seconds
 *       503:
 *         description: Application is not alive
 */
router.get('/liveness', async (req, res, next) => {
  try {
    await healthController.livenessCheck(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
