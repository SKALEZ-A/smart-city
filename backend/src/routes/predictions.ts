import { Router } from 'express';
import { query, param, body, validationResult } from 'express-validator';
import { PredictionsController } from '../controllers/predictionsController';
import { authMiddleware } from '../middleware/auth';
import { rateLimiter } from '../middleware/rateLimiter';

const router = Router();
const predictionsController = new PredictionsController();

// Rate limiting for prediction endpoints
const predictionRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: 'Too many prediction requests, please try again later.'
});

/**
 * @swagger
 * /predictions/traffic/{intersectionId}:
 *   get:
 *     tags:
 *       - Predictions
 *     summary: Get traffic predictions for intersection
 *     description: Get real-time and forecasted traffic predictions for a specific intersection
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: intersectionId
 *         required: true
 *         schema:
 *           type: string
 *         description: Intersection ID
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 72
 *           default: 24
 *         description: Number of hours to predict ahead
 *       - in: query
 *         name: granularity
 *         schema:
 *           type: string
 *           enum: [15min, 30min, 1hour, 4hour]
 *           default: 1hour
 *         description: Time granularity for predictions
 *       - in: query
 *         name: includeHistorical
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include historical data for comparison
 *     responses:
 *       200:
 *         description: Traffic predictions retrieved successfully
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
 *                     intersectionId:
 *                       type: string
 *                     predictions:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           timestamp:
 *                             type: string
 *                             format: date-time
 *                           predictedCongestion:
 *                             type: number
 *                             minimum: 0
 *                             maximum: 100
 *                           predictedTravelTime:
 *                             type: number
 *                           confidence:
 *                             type: number
 *                             minimum: 0
 *                             maximum: 100
 *                           factors:
 *                             type: array
 *                             items:
 *                               type: string
 *                     historical:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/TrafficData'
 *       404:
 *         description: Intersection not found
 *       500:
 *         description: Internal server error
 */
router.get('/traffic/:intersectionId', [
  authMiddleware,
  predictionRateLimit,
  param('intersectionId').isUUID().withMessage('Invalid intersection ID'),
  query('hours').optional().isInt({ min: 1, max: 72 }).toInt(),
  query('granularity').optional().isIn(['15min', '30min', '1hour', '4hour']),
  query('includeHistorical').optional().isBoolean().toBoolean()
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

    await predictionsController.getTrafficPredictions(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /predictions/congestion-heatmap:
 *   get:
 *     tags:
 *       - Predictions
 *     summary: Get congestion heatmap predictions
 *     description: Get predicted congestion levels across all intersections for heatmap visualization
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timestamp
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Specific timestamp to predict (defaults to now + 1 hour)
 *       - in: query
 *         name: includeRealtime
 *         schema:
 *           type: boolean
 *           default: true
 *         description: Include current real-time data
 *     responses:
 *       200:
 *         description: Congestion heatmap predictions retrieved successfully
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
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                     predictions:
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
 *                           congestionLevel:
 *                             type: string
 *                             enum: [low, medium, high, severe]
 *                           congestionScore:
 *                             type: number
 *                             minimum: 0
 *                             maximum: 100
 *                           confidence:
 *                             type: number
 *                             minimum: 0
 *                             maximum: 100
 *                     realtime:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           intersectionId:
 *                             type: string
 *                           congestionLevel:
 *                             type: string
 *       500:
 *         description: Internal server error
 */
router.get('/congestion-heatmap', [
  authMiddleware,
  predictionRateLimit,
  query('timestamp').optional().isISO8601(),
  query('includeRealtime').optional().isBoolean().toBoolean()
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

    await predictionsController.getCongestionHeatmap(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /predictions/route-optimization:
 *   post:
 *     tags:
 *       - Predictions
 *     summary: Get optimized route with predictions
 *     description: Calculate the optimal route between two points considering traffic predictions
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - origin
 *               - destination
 *             properties:
 *               origin:
 *                 type: object
 *                 required:
 *                   - lat
 *                   - lng
 *                 properties:
 *                   lat:
 *                     type: number
 *                     minimum: -90
 *                     maximum: 90
 *                   lng:
 *                     type: number
 *                     minimum: -180
 *                     maximum: 180
 *               destination:
 *                 type: object
 *                 required:
 *                   - lat
 *                   - lng
 *                 properties:
 *                   lat:
 *                     type: number
 *                     minimum: -90
 *                     maximum: 90
 *                   lng:
 *                     type: number
 *                     minimum: -180
 *                     maximum: 180
 *               departureTime:
 *                 type: string
 *                 format: date-time
 *                 description: Planned departure time (defaults to now)
 *               preferences:
 *                 type: object
 *                 properties:
 *                   avoidHighways:
 *                     type: boolean
 *                     default: false
 *                   avoidTolls:
 *                     type: boolean
 *                     default: false
 *                   trafficWeight:
 *                     type: number
 *                     minimum: 0
 *                     maximum: 1
 *                     default: 0.8
 *                     description: Weight given to traffic conditions (0-1)
 *     responses:
 *       200:
 *         description: Optimized route calculated successfully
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
 *                     route:
 *                       type: object
 *                       properties:
 *                         distance:
 *                           type: number
 *                           description: Route distance in meters
 *                         duration:
 *                           type: number
 *                           description: Estimated duration in seconds
 *                         durationWithTraffic:
 *                           type: number
 *                           description: Duration with traffic predictions in seconds
 *                         polyline:
 *                           type: string
 *                           description: Encoded polyline for map display
 *                         steps:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               instruction:
 *                                 type: string
 *                               distance:
 *                                 type: number
 *                               duration:
 *                                 type: number
 *                     alternatives:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           distance:
 *                             type: number
 *                           duration:
 *                             type: number
 *                           durationWithTraffic:
 *                             type: number
 *                     trafficInsights:
 *                       type: object
 *                       properties:
 *                         averageCongestion:
 *                           type: number
 *                         worstSegment:
 *                           type: string
 *                         recommendedDeparture:
 *                           type: string
 *                           format: date-time
 *       400:
 *         description: Invalid request parameters
 *       500:
 *         description: Internal server error
 */
router.post('/route-optimization', [
  authMiddleware,
  predictionRateLimit,
  body('origin').isObject(),
  body('origin.lat').isFloat({ min: -90, max: 90 }),
  body('origin.lng').isFloat({ min: -180, max: 180 }),
  body('destination').isObject(),
  body('destination.lat').isFloat({ min: -90, max: 90 }),
  body('destination.lng').isFloat({ min: -180, max: 180 }),
  body('departureTime').optional().isISO8601(),
  body('preferences').optional().isObject(),
  body('preferences.avoidHighways').optional().isBoolean(),
  body('preferences.avoidTolls').optional().isBoolean(),
  body('preferences.trafficWeight').optional().isFloat({ min: 0, max: 1 })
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

    await predictionsController.getOptimizedRoute(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /predictions/incident-impact:
 *   get:
 *     tags:
 *       - Predictions
 *     summary: Predict incident impact
 *     description: Predict the impact of traffic incidents on surrounding areas
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: incidentId
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID to analyze
 *       - in: query
 *         name: radius
 *         schema:
 *           type: number
 *           minimum: 0.1
 *           maximum: 10
 *           default: 2
 *         description: Impact radius in kilometers
 *       - in: query
 *         name: duration
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 480
 *           default: 60
 *         description: Incident duration in minutes
 *     responses:
 *       200:
 *         description: Incident impact prediction retrieved successfully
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
 *                     incidentId:
 *                       type: string
 *                     impactRadius:
 *                       type: number
 *                     affectedIntersections:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           intersectionId:
 *                             type: string
 *                           distance:
 *                             type: number
 *                           predictedDelay:
 *                             type: number
 *                           congestionIncrease:
 *                             type: number
 *                     alternativeRoutes:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           routeId:
 *                             type: string
 *                           description:
 *                             type: string
 *                           capacity:
 *                             type: number
 *                     estimatedClearTime:
 *                       type: string
 *                       format: date-time
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: string
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.get('/incident-impact', [
  authMiddleware,
  predictionRateLimit,
  query('incidentId').isUUID().withMessage('Invalid incident ID'),
  query('radius').optional().isFloat({ min: 0.1, max: 10 }).toFloat(),
  query('duration').optional().isInt({ min: 1, max: 480 }).toInt()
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

    await predictionsController.predictIncidentImpact(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /predictions/weather-impact:
 *   get:
 *     tags:
 *       - Predictions
 *     summary: Predict weather impact on traffic
 *     description: Predict how weather conditions will affect traffic patterns
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: location
 *         schema:
 *           type: object
 *           required:
 *             - lat
 *             - lng
 *           properties:
 *             lat:
 *               type: number
 *               minimum: -90
 *               maximum: 90
 *             lng:
 *               type: number
 *               minimum: -180
 *               maximum: 180
 *         description: Location coordinates
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 48
 *           default: 24
 *         description: Number of hours to predict
 *     responses:
 *       200:
 *         description: Weather impact predictions retrieved successfully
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
 *                     location:
 *                       type: object
 *                       properties:
 *                         lat:
 *                           type: number
 *                         lng:
 *                           type: number
 *                     forecasts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           timestamp:
 *                             type: string
 *                             format: date-time
 *                           weatherCondition:
 *                             type: string
 *                           temperature:
 *                             type: number
 *                           visibility:
 *                             type: number
 *                           precipitation:
 *                             type: number
 *                           windSpeed:
 *                             type: number
 *                           trafficImpact:
 *                             type: object
 *                             properties:
 *                               congestionIncrease:
 *                                 type: number
 *                               speedReduction:
 *                                 type: number
 *                               accidentRisk:
 *                                 type: number
 *       400:
 *         description: Invalid location parameters
 *       500:
 *         description: Internal server error
 */
router.get('/weather-impact', [
  authMiddleware,
  predictionRateLimit,
  query('location').isObject(),
  query('location.lat').isFloat({ min: -90, max: 90 }),
  query('location.lng').isFloat({ min: -180, max: 180 }),
  query('hours').optional().isInt({ min: 1, max: 48 }).toInt()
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

    await predictionsController.predictWeatherImpact(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /predictions/parking-availability:
 *   get:
 *     tags:
 *       - Predictions
 *     summary: Predict parking availability
 *     description: Predict parking space availability in different areas
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: area
 *         schema:
 *           type: object
 *           required:
 *             - lat
 *             - lng
 *             - radius
 *           properties:
 *             lat:
 *               type: number
 *               minimum: -90
 *               maximum: 90
 *             lng:
 *               type: number
 *               minimum: -180
 *               maximum: 180
 *             radius:
 *               type: number
 *               minimum: 0.1
 *               maximum: 5
 *         description: Search area coordinates and radius in km
 *       - in: query
 *         name: timestamp
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Specific time to check availability (defaults to now)
 *     responses:
 *       200:
 *         description: Parking availability predictions retrieved successfully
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
 *                     area:
 *                       type: object
 *                       properties:
 *                         lat:
 *                           type: number
 *                         lng:
 *                           type: number
 *                         radius:
 *                           type: number
 *                     timestamp:
 *                       type: string
 *                       format: date-time
 *                     parkingZones:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           zoneId:
 *                             type: string
 *                           name:
 *                             type: string
 *                           coordinates:
 *                             type: object
 *                             properties:
 *                               lat:
 *                                 type: number
 *                               lng:
 *                                 type: number
 *                           totalSpaces:
 *                             type: number
 *                           availableSpaces:
 *                             type: number
 *                           occupancyRate:
 *                             type: number
 *                           predictedAvailability:
 *                             type: number
 *                           confidence:
 *                             type: number
 *                           pricePerHour:
 *                             type: number
 *                     recommendations:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           zoneId:
 *                             type: string
 *                           priority:
 *                             type: number
 *                           reason:
 *                             type: string
 *       400:
 *         description: Invalid area parameters
 *       500:
 *         description: Internal server error
 */
router.get('/parking-availability', [
  authMiddleware,
  predictionRateLimit,
  query('area').isObject(),
  query('area.lat').isFloat({ min: -90, max: 90 }),
  query('area.lng').isFloat({ min: -180, max: 180 }),
  query('area.radius').isFloat({ min: 0.1, max: 5 }),
  query('timestamp').optional().isISO8601()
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

    await predictionsController.predictParkingAvailability(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /predictions/model-performance:
 *   get:
 *     tags:
 *       - Predictions
 *     summary: Get prediction model performance metrics
 *     description: Retrieve performance metrics for traffic prediction models
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: modelType
 *         schema:
 *           type: string
 *           enum: [congestion, travel_time, incident, weather, parking]
 *         description: Type of prediction model
 *       - in: query
 *         name: timeRange
 *         schema:
 *           type: string
 *           enum: [1h, 6h, 24h, 7d, 30d]
 *           default: 24h
 *         description: Time range for metrics
 *     responses:
 *       200:
 *         description: Model performance metrics retrieved successfully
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
 *                     modelType:
 *                       type: string
 *                     timeRange:
 *                       type: string
 *                     metrics:
 *                       type: object
 *                       properties:
 *                         accuracy:
 *                           type: number
 *                         precision:
 *                           type: number
 *                         recall:
 *                           type: number
 *                         f1Score:
 *                           type: number
 *                         meanAbsoluteError:
 *                           type: number
 *                         rootMeanSquaredError:
 *                           type: number
 *                     performance:
 *                       type: object
 *                       properties:
 *                         averagePredictionTime:
 *                           type: number
 *                         modelVersion:
 *                           type: string
 *                         lastTrained:
 *                           type: string
 *                           format: date-time
 *                         trainingDataSize:
 *                           type: number
 *       500:
 *         description: Internal server error
 */
router.get('/model-performance', [
  authMiddleware,
  query('modelType').optional().isIn(['congestion', 'travel_time', 'incident', 'weather', 'parking']),
  query('timeRange').optional().isIn(['1h', '6h', '24h', '7d', '30d'])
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

    await predictionsController.getModelPerformance(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
