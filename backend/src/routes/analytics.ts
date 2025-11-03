import { Router } from 'express';
import { query, param, body, validationResult } from 'express-validator';
import { AnalyticsController } from '../controllers/analyticsController';
import { authMiddleware } from '../middleware/auth';
import { rateLimiter } from '../middleware/rateLimiter';

const router = Router();
const analyticsController = new AnalyticsController();

// Rate limiting for analytics endpoints
const analyticsRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 15, // 15 requests per minute
  message: 'Too many analytics requests, please try again later.'
});

/**
 * @swagger
 * /analytics/dashboard:
 *   get:
 *     tags:
 *       - Analytics
 *     summary: Get dashboard analytics
 *     description: Retrieve comprehensive dashboard analytics including traffic metrics, incidents, and performance indicators
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeRange
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d, 90d]
 *           default: 24h
 *         description: Time range for analytics
 *       - in: query
 *         name: intersectionId
 *         schema:
 *           type: string
 *         description: Filter by specific intersection ID
 *     responses:
 *       200:
 *         description: Dashboard analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                       properties:
 *                         totalIntersections:
 *                           type: integer
 *                         activeIncidents:
 *                           type: integer
 *                         averageCongestion:
 *                           type: number
 *                         totalVehicleCount:
 *                           type: integer
 *                         averageSpeed:
 *                           type: number
 *                     trafficMetrics:
 *                       type: object
 *                       properties:
 *                         congestionDistribution:
 *                           type: object
 *                           properties:
 *                             low:
 *                               type: integer
 *                             medium:
 *                               type: integer
 *                             high:
 *                               type: integer
 *                             severe:
 *                               type: integer
 *                         speedTrends:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *                               averageSpeed:
 *                                 type: number
 *                         vehicleFlow:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *                               vehicleCount:
 *                                 type: integer
 *                     incidentAnalytics:
 *                       type: object
 *                       properties:
 *                         byType:
 *                           type: object
 *                         bySeverity:
 *                           type: object
 *                         resolutionTimes:
 *                           type: object
 *                           properties:
 *                             average:
 *                               type: number
 *                             median:
 *                               type: number
 *                             p95:
 *                               type: number
 *                     performanceIndicators:
 *                       type: object
 *                       properties:
 *                         systemHealth:
 *                           type: number
 *                         predictionAccuracy:
 *                           type: number
 *                         responseTime:
 *                           type: number
 *                         uptime:
 *                           type: number
 *       500:
 *         description: Internal server error
 */
router.get('/dashboard', [
  authMiddleware,
  analyticsRateLimit,
  query('timeRange').optional().isIn(['1h', '6h', '24h', '7d', '30d', '90d']),
  query('intersectionId').optional().isUUID()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.getDashboardAnalytics(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/traffic-report:
 *   get:
 *     tags:
 *       - Analytics
 *     summary: Generate traffic report
 *     description: Generate detailed traffic analytics report for specified time period and areas
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for the report
 *       - in: query
 *         name: endDate
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for the report
 *       - in: query
 *         name: intersectionIds
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Specific intersection IDs to include (comma-separated)
 *       - in: query
 *         name: reportType
 *         schema:
 *           type: string
 *           enum: [summary, detailed, comparative]
 *           default: summary
 *         description: Type of report to generate
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, csv, pdf]
 *           default: json
 *         description: Report output format
 *     responses:
 *       200:
 *         description: Traffic report generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     reportId:
 *                       type: string
 *                     generatedAt:
 *                       type: string
 *                       format: date-time
 *                     period:
 *                       type: object
 *                       properties:
 *                         startDate:
 *                           type: string
 *                           format: date
 *                         endDate:
 *                           type: string
 *                           format: date
 *                     intersections:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           intersectionId:
 *                             type: string
 *                           metrics:
 *                             type: object
 *                             properties:
 *                               totalVehicles:
 *                                 type: integer
 *                               averageSpeed:
 *                                 type: number
 *                               congestionHours:
 *                                 type: number
 *                               incidents:
 *                                 type: integer
 *                     trends:
 *                       type: object
 *                       properties:
 *                         peakHours:
 *                           type: array
 *                           items:
 *                             type: string
 *                         congestionPatterns:
 *                           type: object
 *                         seasonalVariations:
 *                           type: object
 *       400:
 *         description: Invalid date range or parameters
 *       500:
 *         description: Internal server error
 */
router.get('/traffic-report', [
  authMiddleware,
  analyticsRateLimit,
  query('startDate').isISO8601(),
  query('endDate').isISO8601(),
  query('intersectionIds').optional().isArray(),
  query('reportType').optional().isIn(['summary', 'detailed', 'comparative']),
  query('format').optional().isIn(['json', 'csv', 'pdf'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.generateTrafficReport(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/incident-analysis:
 *   get:
 *     tags:
 *       - Analytics
 *     summary: Analyze incident patterns
 *     description: Analyze incident patterns, hotspots, and trends
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeRange
 *         schema:
 *           type: string
 *           enum: [7d, 30d, 90d, 1y]
 *           default: 30d
 *         description: Time range for analysis
 *       - in: query
 *         name: incidentTypes
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [accident, construction, breakdown, emergency, congestion, weather, other]
 *         description: Types of incidents to analyze
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filter by incident severity
 *     responses:
 *       200:
 *         description: Incident analysis retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     hotspots:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           intersectionId:
 *                             type: string
 *                           coordinates:
 *                             type: object
 *                             properties:
 *                               lat:
 *                                 type: number
 *                               lng:
 *                                 type: number
 *                           incidentCount:
 *                             type: integer
 *                           severity:
 *                             type: string
 *                           riskScore:
 *                             type: number
 *                     patterns:
 *                       type: object
 *                       properties:
 *                         byType:
 *                           type: object
 *                         byTimeOfDay:
 *                           type: object
 *                         byDayOfWeek:
 *                           type: object
 *                         byWeather:
 *                           type: object
 *                     trends:
 *                       type: object
 *                       properties:
 *                         totalIncidents:
 *                           type: integer
 *                         changeFromPreviousPeriod:
 *                           type: number
 *                         resolutionTime:
 *                           type: object
 *                           properties:
 *                             average:
 *                               type: number
 *                             improvement:
 *                               type: number
 *       500:
 *         description: Internal server error
 */
router.get('/incident-analysis', [
  authMiddleware,
  analyticsRateLimit,
  query('timeRange').optional().isIn(['7d', '30d', '90d', '1y']),
  query('incidentTypes').optional().isArray(),
  query('incidentTypes.*').optional().isIn(['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'weather', 'other']),
  query('severity').optional().isIn(['low', 'medium', 'high', 'critical'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.analyzeIncidentPatterns(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/performance-metrics:
 *   get:
 *     tags:
 *       - Analytics
 *     summary: Get system performance metrics
 *     description: Retrieve system performance metrics including prediction accuracy, response times, and resource utilization
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeRange
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d]
 *           default: 24h
 *         description: Time range for metrics
 *       - in: query
 *         name: metrics
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [prediction_accuracy, response_time, throughput, error_rate, resource_usage]
 *         description: Specific metrics to retrieve
 *     responses:
 *       200:
 *         description: Performance metrics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     timeRange:
 *                       type: string
 *                     predictionAccuracy:
 *                       type: object
 *                       properties:
 *                         overall:
 *                           type: number
 *                         byModel:
 *                           type: object
 *                         trend:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               timestamp:
 *                                 type: string
 *                                 format: date-time
 *                               accuracy:
 *                                 type: number
 *                     responseTime:
 *                       type: object
 *                       properties:
 *                         average:
 *                           type: number
 *                         p95:
 *                           type: number
 *                         p99:
 *                           type: number
 *                         byEndpoint:
 *                           type: object
 *                     throughput:
 *                       type: object
 *                       properties:
 *                         requestsPerSecond:
 *                           type: number
 *                         dataProcessedPerHour:
 *                           type: number
 *                         peakLoad:
 *                           type: string
 *                           format: date-time
 *                     errorRate:
 *                       type: object
 *                       properties:
 *                         overall:
 *                           type: number
 *                         byEndpoint:
 *                           type: object
 *                         topErrors:
 *                           type: array
 *                           items:
 *                             type: string
 *                     resourceUsage:
 *                       type: object
 *                       properties:
 *                         cpu:
 *                           type: number
 *                         memory:
 *                           type: number
 *                         storage:
 *                           type: number
 *                         network:
 *                           type: number
 *       500:
 *         description: Internal server error
 */
router.get('/performance-metrics', [
  authMiddleware,
  analyticsRateLimit,
  query('timeRange').optional().isIn(['1h', '6h', '24h', '7d', '30d']),
  query('metrics').optional().isArray(),
  query('metrics.*').optional().isIn(['prediction_accuracy', 'response_time', 'throughput', 'error_rate', 'resource_usage'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.getPerformanceMetrics(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/environmental-impact:
 *   get:
 *     tags:
 *       - Analytics
 *     summary: Analyze environmental impact
 *     description: Analyze environmental impact of traffic including emissions, noise, and air quality
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeRange
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d, 90d]
 *           default: 7d
 *         description: Time range for analysis
 *       - in: query
 *         name: intersectionId
 *         schema:
 *           type: string
 *         description: Specific intersection to analyze
 *       - in: query
 *         name: metrics
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [emissions, noise, air_quality, energy_consumption]
 *         description: Environmental metrics to include
 *     responses:
 *       200:
 *         description: Environmental impact analysis retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     timeRange:
 *                       type: string
 *                     emissions:
 *                       type: object
 *                       properties:
 *                         totalCO2:
 *                           type: number
 *                           description: Total CO2 emissions in kg
 *                         averagePerVehicle:
 *                           type: number
 *                           description: Average emissions per vehicle in kg
 *                         byIntersection:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               intersectionId:
 *                                 type: string
 *                               emissions:
 *                                 type: number
 *                         reductionPotential:
 *                           type: number
 *                           description: Potential emissions reduction percentage
 *                     noiseLevels:
 *                       type: object
 *                       properties:
 *                         average:
 *                           type: number
 *                           description: Average noise level in dB
 *                         peak:
 *                           type: number
 *                           description: Peak noise level in dB
 *                         byTimeOfDay:
 *                           type: object
 *                     airQuality:
 *                       type: object
 *                       properties:
 *                         averageAQI:
 *                           type: number
 *                         pollutants:
 *                           type: object
 *                           properties:
 *                             pm25:
 *                               type: number
 *                             pm10:
 *                               type: number
 *                             no2:
 *                               type: number
 *                             co:
 *                               type: number
 *                         hotspots:
 *                           type: array
 *                           items:
 *                             type: string
 *                             description: Intersection IDs with poor air quality
 *                     energyConsumption:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                           description: Total energy consumption in kWh
 *                         byIntersection:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               intersectionId:
 *                                 type: string
 *                               consumption:
 *                                 type: number
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: Recommendations for environmental improvement
 *       500:
 *         description: Internal server error
 */
router.get('/environmental-impact', [
  authMiddleware,
  analyticsRateLimit,
  query('timeRange').optional().isIn(['24h', '7d', '30d', '90d']),
  query('intersectionId').optional().isUUID(),
  query('metrics').optional().isArray(),
  query('metrics.*').optional().isIn(['emissions', 'noise', 'air_quality', 'energy_consumption'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.analyzeEnvironmentalImpact(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/comparative-analysis:
 *   post:
 *     tags:
 *       - Analytics
 *     summary: Perform comparative analysis
 *     description: Compare traffic metrics between different time periods, intersections, or scenarios
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - comparisonType
 *               - datasets
 *             properties:
 *               comparisonType:
 *                 type: string
 *                 enum: [time_periods, intersections, scenarios]
 *                 description: Type of comparison to perform
 *               datasets:
 *                 type: array
 *                 minItems: 2
 *                 maxItems: 4
 *                 items:
 *                   type: object
 *                   properties:
 *                     label:
 *                       type: string
 *                       description: Label for this dataset
 *                     timeRange:
 *                       type: object
 *                       properties:
 *                         startDate:
 *                           type: string
 *                           format: date
 *                         endDate:
 *                           type: string
 *                           format: date
 *                     intersectionIds:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: Intersection IDs to include
 *               metrics:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [congestion, speed, vehicle_count, incidents, emissions]
 *                 default: ["congestion", "speed", "vehicle_count"]
 *                 description: Metrics to compare
 *     responses:
 *       200:
 *         description: Comparative analysis completed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     comparisonType:
 *                       type: string
 *                     datasets:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           label:
 *                             type: string
 *                           metrics:
 *                             type: object
 *                             properties:
 *                               congestion:
 *                                 type: object
 *                                 properties:
 *                                   average:
 *                                     type: number
 *                                   trend:
 *                                     type: string
 *                                   percentageChange:
 *                                     type: number
 *                               speed:
 *                                 type: object
 *                                 properties:
 *                                   average:
 *                                     type: number
 *                                   trend:
 *                                     type: string
 *                                   percentageChange:
 *                                     type: number
 *                               vehicleCount:
 *                                 type: object
 *                                 properties:
 *                                   total:
 *                                     type: integer
 *                                   averagePerHour:
 *                                     type: number
 *                                   percentageChange:
 *                                     type: number
 *                               incidents:
 *                                 type: object
 *                                 properties:
 *                                   total:
 *                                     type: integer
 *                                   byType:
 *                                     type: object
 *                                   percentageChange:
 *                                     type: number
 *                               emissions:
 *                                 type: object
 *                                 properties:
 *                                   total:
 *                                     type: number
 *                                   averagePerVehicle:
 *                                     type: number
 *                                   percentageChange:
 *                                     type: number
 *                     insights:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: Key insights from the comparison
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: Recommendations based on the analysis
 *       400:
 *         description: Invalid comparison parameters
 *       500:
 *         description: Internal server error
 */
router.post('/comparative-analysis', [
  authMiddleware,
  analyticsRateLimit,
  body('comparisonType').isIn(['time_periods', 'intersections', 'scenarios']),
  body('datasets').isArray({ min: 2, max: 4 }),
  body('datasets.*.label').isString().notEmpty(),
  body('datasets.*.timeRange').optional().isObject(),
  body('datasets.*.timeRange.startDate').optional().isISO8601(),
  body('datasets.*.timeRange.endDate').optional().isISO8601(),
  body('datasets.*.intersectionIds').optional().isArray(),
  body('datasets.*.intersectionIds.*').optional().isUUID(),
  body('metrics').optional().isArray(),
  body('metrics.*').optional().isIn(['congestion', 'speed', 'vehicle_count', 'incidents', 'emissions'])
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.performComparativeAnalysis(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/export:
 *   post:
 *     tags:
 *       - Analytics
 *     summary: Export analytics data
 *     description: Export analytics data in various formats for external analysis
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - dataType
 *               - timeRange
 *             properties:
 *               dataType:
 *                 type: string
 *                 enum: [traffic_data, incidents, predictions, environmental]
 *                 description: Type of data to export
 *               timeRange:
 *                 type: object
 *                 required:
 *                   - startDate
 *                   - endDate
 *                 properties:
 *                   startDate:
 *                     type: string
 *                     format: date
 *                   endDate:
 *                     type: string
 *                     format: date
 *               format:
 *                 type: string
 *                 enum: [csv, json, excel, pdf]
 *                 default: csv
 *                 description: Export format
 *               filters:
 *                 type: object
 *                 properties:
 *                   intersectionIds:
 *                     type: array
 *                     items:
 *                       type: string
 *                   incidentTypes:
 *                     type: array
 *                     items:
 *                       type: string
 *                   severity:
 *                     type: string
 *               includeMetadata:
 *                 type: boolean
 *                 default: true
 *                 description: Include metadata in export
 *     responses:
 *       200:
 *         description: Data export initiated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     exportId:
 *                       type: string
 *                       description: Unique identifier for the export job
 *                     status:
 *                       type: string
 *                       enum: [queued, processing, completed, failed]
 *                       example: queued
 *                     downloadUrl:
 *                       type: string
 *                       format: uri
 *                       description: URL to download the exported file (available when completed)
 *                     estimatedCompletionTime:
 *                       type: string
 *                       format: date-time
 *                       description: Estimated time when export will be ready
 *                     recordCount:
 *                       type: integer
 *                       description: Number of records being exported
 *       400:
 *         description: Invalid export parameters
 *       500:
 *         description: Internal server error
 */
router.post('/export', [
  authMiddleware,
  analyticsRateLimit,
  body('dataType').isIn(['traffic_data', 'incidents', 'predictions', 'environmental']),
  body('timeRange').isObject(),
  body('timeRange.startDate').isISO8601(),
  body('timeRange.endDate').isISO8601(),
  body('format').optional().isIn(['csv', 'json', 'excel', 'pdf']),
  body('filters').optional().isObject(),
  body('filters.intersectionIds').optional().isArray(),
  body('filters.intersectionIds.*').optional().isUUID(),
  body('filters.incidentTypes').optional().isArray(),
  body('filters.severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('includeMetadata').optional().isBoolean()
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.exportAnalyticsData(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /analytics/export/{exportId}/status:
 *   get:
 *     tags:
 *       - Analytics
 *     summary: Check export status
 *     description: Check the status of a data export job
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: exportId
 *         required: true
 *         schema:
 *           type: string
 *         description: Export job ID
 *     responses:
 *       200:
 *         description: Export status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     exportId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [queued, processing, completed, failed]
 *                     progress:
 *                       type: number
 *                       minimum: 0
 *                       maximum: 100
 *                     downloadUrl:
 *                       type: string
 *                       format: uri
 *                     errorMessage:
 *                       type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     completedAt:
 *                       type: string
 *                       format: date-time
 *       404:
 *         description: Export job not found
 *       500:
 *         description: Internal server error
 */
router.get('/export/:exportId/status', [
  authMiddleware,
  analyticsRateLimit,
  param('exportId').isUUID().withMessage('Invalid export ID')
], async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    await analyticsController.getExportStatus(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
