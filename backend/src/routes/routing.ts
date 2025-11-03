import { Router } from 'express';
import { query, param, body, validationResult } from 'express-validator';
import { RoutingController } from '../controllers/routingController';
import { authMiddleware } from '../middleware/auth';
import { rateLimiter } from '../middleware/rateLimiter';

const router = Router();
const routingController = new RoutingController();

// Rate limiting for routing endpoints
const routingRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 requests per minute
  message: 'Too many routing requests, please try again later.'
});

/**
 * @swagger
 * /routing/directions:
 *   post:
 *     tags:
 *       - Routing
 *     summary: Get optimized directions
 *     description: Calculate optimized driving directions considering real-time traffic conditions and predictions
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
 *                   address:
 *                     type: string
 *                     description: Human-readable address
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
 *                   address:
 *                     type: string
 *                     description: Human-readable address
 *               waypoints:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     lat:
 *                       type: number
 *                       minimum: -90
 *                       maximum: 90
 *                     lng:
 *                       type: number
 *                       minimum: -180
 *                       maximum: 180
 *                     stopDuration:
 *                       type: integer
 *                       minimum: 0
 *                       description: Stop duration in minutes
 *                 maxItems: 10
 *                 description: Optional waypoints for multi-stop routes
 *               departureTime:
 *                 type: string
 *                 format: date-time
 *                 description: Planned departure time (defaults to now)
 *               arrivalTime:
 *                 type: string
 *                 format: date-time
 *                 description: Desired arrival time (alternative to departure time)
 *               preferences:
 *                 type: object
 *                 properties:
 *                   avoidHighways:
 *                     type: boolean
 *                     default: false
 *                   avoidTolls:
 *                     type: boolean
 *                     default: false
 *                   avoidFerries:
 *                     type: boolean
 *                     default: false
 *                   trafficWeight:
 *                     type: number
 *                     minimum: 0
 *                     maximum: 1
 *                     default: 0.8
 *                     description: Weight given to traffic conditions (0-1)
 *                   ecoFriendly:
 *                     type: boolean
 *                     default: false
 *                     description: Prefer routes with lower emissions
 *                   fastest:
 *                     type: boolean
 *                     default: true
 *                     description: Prioritize speed over other factors
 *               alternatives:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 3
 *                 default: 1
 *                 description: Number of alternative routes to return
 *               vehicle:
 *                 type: object
 *                 properties:
 *                   type:
 *                     type: string
 *                     enum: [car, truck, motorcycle, bicycle, pedestrian]
 *                     default: car
 *                   fuelType:
 *                     type: string
 *                     enum: [gasoline, diesel, electric, hybrid]
 *                     default: gasoline
 *                   emissions:
 *                     type: number
 *                     description: Vehicle emissions in g/km
 *     responses:
 *       200:
 *         description: Directions calculated successfully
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
 *                     routes:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           routeId:
 *                             type: string
 *                           summary:
 *                             type: object
 *                             properties:
 *                               distance:
 *                                 type: number
 *                                 description: Route distance in meters
 *                               duration:
 *                                 type: number
 *                                 description: Estimated duration in seconds
 *                               durationWithTraffic:
 *                                 type: number
 *                                 description: Duration with traffic in seconds
 *                               emissions:
 *                                 type: number
 *                                 description: Estimated CO2 emissions in grams
 *                           polyline:
 *                             type: string
 *                             description: Encoded polyline for map display
 *                           legs:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 distance:
 *                                   type: number
 *                                 duration:
 *                                   type: number
 *                                 steps:
 *                                   type: array
 *                                   items:
 *                                     type: object
 *                                     properties:
 *                                       instruction:
 *                                         type: string
 *                                       distance:
 *                                         type: number
 *                                       duration:
 *                                         type: number
 *                                       maneuver:
 *                                         type: string
 *                                       coordinates:
 *                                         type: object
 *                                         properties:
 *                                           lat:
 *                                             type: number
 *                                           lng:
 *                                             type: number
 *                           trafficConditions:
 *                             type: object
 *                             properties:
 *                               overallCongestion:
 *                                 type: string
 *                               congestionSegments:
 *                                 type: array
 *                                 items:
 *                                   type: object
 *                                   properties:
 *                                     startIndex:
 *                                       type: integer
 *                                     endIndex:
 *                                       type: integer
 *                                     level:
 *                                       type: string
 *                                     delay:
 *                                       type: number
 *                           incidents:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 id:
 *                                   type: string
 *                                 type:
 *                                   type: string
 *                                 severity:
 *                                   type: string
 *                                 description:
 *                                   type: string
 *                                 distance:
 *                                   type: number
 *                                 coordinates:
 *                                   type: object
 *                                   properties:
 *                                     lat:
 *                                       type: number
 *                                     lng:
 *                                       type: number
 *                           eta:
 *                             type: object
 *                             properties:
 *                               departure:
 *                                 type: string
 *                                 format: date-time
 *                               arrival:
 *                                 type: string
 *                                 format: date-time
 *                               confidence:
 *                                 type: number
 *                                 minimum: 0
 *                                 maximum: 100
 *                     metadata:
 *                       type: object
 *                       properties:
 *                         calculationTime:
 *                           type: number
 *                           description: Time taken to calculate routes in milliseconds
 *                         dataFreshness:
 *                           type: string
 *                           format: date-time
 *                           description: Timestamp of latest traffic data used
 *       400:
 *         description: Invalid request parameters
 *       500:
 *         description: Internal server error
 */
router.post('/directions', [
  authMiddleware,
  routingRateLimit,
  body('origin').isObject(),
  body('origin.lat').isFloat({ min: -90, max: 90 }),
  body('origin.lng').isFloat({ min: -180, max: 180 }),
  body('destination').isObject(),
  body('destination.lat').isFloat({ min: -90, max: 90 }),
  body('destination.lng').isFloat({ min: -180, max: 180 }),
  body('waypoints').optional().isArray({ max: 10 }),
  body('waypoints.*.lat').optional().isFloat({ min: -90, max: 90 }),
  body('waypoints.*.lng').optional().isFloat({ min: -180, max: 180 }),
  body('waypoints.*.stopDuration').optional().isInt({ min: 0 }),
  body('departureTime').optional().isISO8601(),
  body('arrivalTime').optional().isISO8601(),
  body('preferences').optional().isObject(),
  body('preferences.trafficWeight').optional().isFloat({ min: 0, max: 1 }),
  body('alternatives').optional().isInt({ min: 1, max: 3 }),
  body('vehicle').optional().isObject(),
  body('vehicle.type').optional().isIn(['car', 'truck', 'motorcycle', 'bicycle', 'pedestrian']),
  body('vehicle.fuelType').optional().isIn(['gasoline', 'diesel', 'electric', 'hybrid'])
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

    await routingController.getDirections(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /routing/matrix:
 *   post:
 *     tags:
 *       - Routing
 *     summary: Calculate distance matrix
 *     description: Calculate travel times and distances between multiple origin-destination pairs
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - origins
 *               - destinations
 *             properties:
 *               origins:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 25
 *                 items:
 *                   type: object
 *                   required:
 *                     - lat
 *                     - lng
 *                   properties:
 *                     lat:
 *                       type: number
 *                       minimum: -90
 *                       maximum: 90
 *                     lng:
 *                       type: number
 *                       minimum: -180
 *                       maximum: 180
 *               destinations:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 25
 *                 items:
 *                   type: object
 *                   required:
 *                     - lat
 *                     - lng
 *                   properties:
 *                     lat:
 *                       type: number
 *                       minimum: -90
 *                       maximum: 90
 *                     lng:
 *                       type: number
 *                       minimum: -180
 *                       maximum: 180
 *               departureTime:
 *                 type: string
 *                 format: date-time
 *                 description: Departure time for calculations (defaults to now)
 *               transportationMode:
 *                 type: string
 *                 enum: [driving, walking, bicycling, transit]
 *                 default: driving
 *               avoid:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [highways, tolls, ferries]
 *                 description: Features to avoid
 *     responses:
 *       200:
 *         description: Distance matrix calculated successfully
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
 *                     origins:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           lat:
 *                             type: number
 *                           lng:
 *                             type: number
 *                     destinations:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           lat:
 *                             type: number
 *                           lng:
 *                             type: number
 *                     rows:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           elements:
 *                             type: array
 *                             items:
 *                               type: object
 *                               properties:
 *                                 status:
 *                                   type: string
 *                                   enum: [OK, NOT_FOUND, ZERO_RESULTS]
 *                                 duration:
 *                                   type: object
 *                                   properties:
 *                                     value:
 *                                       type: integer
 *                                       description: Duration in seconds
 *                                     text:
 *                                       type: string
 *                                       description: Human-readable duration
 *                                 durationInTraffic:
 *                                   type: object
 *                                   properties:
 *                                     value:
 *                                       type: integer
 *                                       description: Duration with traffic in seconds
 *                                     text:
 *                                       type: string
 *                                       description: Human-readable duration with traffic
 *                                 distance:
 *                                   type: object
 *                                   properties:
 *                                     value:
 *                                       type: integer
 *                                       description: Distance in meters
 *                                     text:
 *                                       type: string
 *                                       description: Human-readable distance
 *       400:
 *         description: Invalid request parameters
 *       500:
 *         description: Internal server error
 */
router.post('/matrix', [
  authMiddleware,
  routingRateLimit,
  body('origins').isArray({ min: 1, max: 25 }),
  body('origins.*.lat').isFloat({ min: -90, max: 90 }),
  body('origins.*.lng').isFloat({ min: -180, max: 180 }),
  body('destinations').isArray({ min: 1, max: 25 }),
  body('destinations.*.lat').isFloat({ min: -90, max: 90 }),
  body('destinations.*.lng').isFloat({ min: -180, max: 180 }),
  body('departureTime').optional().isISO8601(),
  body('transportationMode').optional().isIn(['driving', 'walking', 'bicycling', 'transit']),
  body('avoid').optional().isArray(),
  body('avoid.*').optional().isIn(['highways', 'tolls', 'ferries'])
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

    await routingController.calculateMatrix(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /routing/optimized-route:
 *   post:
 *     tags:
 *       - Routing
 *     summary: Get AI-optimized route
 *     description: Calculate route using AI optimization considering multiple factors including traffic, emissions, and user preferences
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
 *               optimizationCriteria:
 *                 type: object
 *                 properties:
 *                   time:
 *                     type: number
 *                     minimum: 0
 *                     maximum: 1
 *                     default: 0.8
 *                     description: Weight for travel time (0-1)
 *                   emissions:
 *                     type: number
 *                     minimum: 0
 *                     maximum: 1
 *                     default: 0.1
 *                     description: Weight for emissions reduction (0-1)
 *                   safety:
 *                     type: number
 *                     minimum: 0
 *                     maximum: 1
 *                     default: 0.1
 *                     description: Weight for safety considerations (0-1)
 *                   cost:
 *                     type: number
 *                     minimum: 0
 *                     maximum: 1
 *                     default: 0.0
 *                     description: Weight for cost optimization (0-1)
 *               constraints:
 *                 type: object
 *                 properties:
 *                   maxDuration:
 *                     type: integer
 *                     description: Maximum acceptable duration in seconds
 *                   maxEmissions:
 *                     type: number
 *                     description: Maximum acceptable emissions in grams
 *                   avoidIncidents:
 *                     type: boolean
 *                     default: true
 *                     description: Avoid routes with active incidents
 *               vehicle:
 *                 type: object
 *                 properties:
 *                   type:
 *                     type: string
 *                     enum: [car, truck, motorcycle, bicycle, pedestrian]
 *                     default: car
 *                   fuelEfficiency:
 *                     type: number
 *                     description: Fuel efficiency in L/100km or kWh/100km
 *                   fuelType:
 *                     type: string
 *                     enum: [gasoline, diesel, electric, hybrid]
 *                     default: gasoline
 *     responses:
 *       200:
 *         description: AI-optimized route calculated successfully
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
 *                         routeId:
 *                           type: string
 *                         optimizationScore:
 *                           type: number
 *                           description: Overall optimization score (0-100)
 *                         scores:
 *                           type: object
 *                           properties:
 *                             timeScore:
 *                               type: number
 *                             emissionsScore:
 *                               type: number
 *                             safetyScore:
 *                               type: number
 *                             costScore:
 *                               type: number
 *                         summary:
 *                           type: object
 *                           properties:
 *                             distance:
 *                               type: number
 *                               description: Route distance in meters
 *                             duration:
 *                               type: number
 *                               description: Estimated duration in seconds
 *                             emissions:
 *                               type: number
 *                               description: Estimated CO2 emissions in grams
 *                             safetyRating:
 *                               type: number
 *                               description: Safety rating (0-100)
 *                             costEstimate:
 *                               type: number
 *                               description: Estimated cost
 *                         polyline:
 *                           type: string
 *                           description: Encoded polyline for map display
 *                         waypoints:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               lat:
 *                                 type: number
 *                               lng:
 *                                 type: number
 *                               type:
 *                                 type: string
 *                                 enum: [intersection, waypoint, incident_avoidance]
 *                         alternatives:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               routeId:
 *                                 type: string
 *                               optimizationScore:
 *                                 type: number
 *                               summary:
 *                                 type: object
 *                                 properties:
 *                                   distance:
 *                                     type: number
 *                                   duration:
 *                                     type: number
 *                                   emissions:
 *                                     type: number
 *                     metadata:
 *                       type: object
 *                       properties:
 *                         calculationTime:
 *                           type: number
 *                           description: Time taken to calculate route in milliseconds
 *                         dataFreshness:
 *                           type: string
 *                           format: date-time
 *                           description: Timestamp of latest data used
 *                         aiModelVersion:
 *                           type: string
 *                           description: Version of AI model used for optimization
 *       400:
 *         description: Invalid request parameters
 *       500:
 *         description: Internal server error
 */
router.post('/optimized-route', [
  authMiddleware,
  routingRateLimit,
  body('origin').isObject(),
  body('origin.lat').isFloat({ min: -90, max: 90 }),
  body('origin.lng').isFloat({ min: -180, max: 180 }),
  body('destination').isObject(),
  body('destination.lat').isFloat({ min: -90, max: 90 }),
  body('destination.lng').isFloat({ min: -180, max: 180 }),
  body('optimizationCriteria').optional().isObject(),
  body('optimizationCriteria.time').optional().isFloat({ min: 0, max: 1 }),
  body('optimizationCriteria.emissions').optional().isFloat({ min: 0, max: 1 }),
  body('optimizationCriteria.safety').optional().isFloat({ min: 0, max: 1 }),
  body('optimizationCriteria.cost').optional().isFloat({ min: 0, max: 1 }),
  body('constraints').optional().isObject(),
  body('constraints.maxDuration').optional().isInt(),
  body('constraints.maxEmissions').optional().isFloat(),
  body('vehicle').optional().isObject(),
  body('vehicle.type').optional().isIn(['car', 'truck', 'motorcycle', 'bicycle', 'pedestrian']),
  body('vehicle.fuelType').optional().isIn(['gasoline', 'diesel', 'electric', 'hybrid'])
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

    await routingController.getOptimizedRoute(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /routing/realtime-navigation/{routeId}:
 *   get:
 *     tags:
 *       - Routing
 *     summary: Get real-time navigation updates
 *     description: Get real-time updates for an active navigation session
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: routeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Active route session ID
 *       - in: query
 *         name: currentLocation
 *         required: true
 *         schema:
 *           type: object
 *           properties:
 *             lat:
 *               type: number
 *               minimum: -90
 *               maximum: 90
 *             lng:
 *               type: number
 *               minimum: -180
 *               maximum: 180
 *         description: Current user location
 *       - in: query
 *         name: includeTrafficUpdates
 *         schema:
 *           type: boolean
 *           default: true
 *         description: Include traffic condition updates
 *       - in: query
 *         name: includeIncidents
 *         schema:
 *           type: boolean
 *           default: true
 *         description: Include incident alerts
 *     responses:
 *       200:
 *         description: Navigation update retrieved successfully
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
 *                     routeId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [active, completed, rerouted, cancelled]
 *                     currentInstruction:
 *                       type: object
 *                       properties:
 *                         text:
 *                           type: string
 *                         distance:
 *                           type: number
 *                           description: Distance to maneuver in meters
 *                         time:
 *                           type: number
 *                           description: Time to maneuver in seconds
 *                         maneuver:
 *                           type: string
 *                         coordinates:
 *                           type: object
 *                           properties:
 *                             lat:
 *                               type: number
 *                             lng:
 *                               type: number
 *                     nextInstructions:
 *                       type: array
 *                       maxItems: 3
 *                       items:
 *                         type: object
 *                         properties:
 *                           text:
 *                             type: string
 *                           distance:
 *                             type: number
 *                           time:
 *                             type: number
 *                           maneuver:
 *                             type: string
 *                     progress:
 *                       type: object
 *                       properties:
 *                         distanceTraveled:
 *                           type: number
 *                           description: Distance traveled so far in meters
 *                         distanceRemaining:
 *                           type: number
 *                           description: Distance remaining in meters
 *                         timeRemaining:
 *                           type: number
 *                           description: Estimated time remaining in seconds
 *                         percentageComplete:
 *                           type: number
 *                           minimum: 0
 *                           maximum: 100
 *                     trafficUpdates:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           type:
 *                             type: string
 *                             enum: [congestion, incident, construction]
 *                           severity:
 *                             type: string
 *                           description:
 *                             type: string
 *                           distance:
 *                             type: number
 *                           coordinates:
 *                             type: object
 *                             properties:
 *                               lat:
 *                                 type: number
 *                               lng:
 *                                 type: number
 *                     incidents:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           type:
 *                             type: string
 *                           severity:
 *                             type: string
 *                           description:
 *                             type: string
 *                           distance:
 *                             type: number
 *                           impact:
 *                             type: string
 *                             enum: [none, minor, moderate, major, critical]
 *                     eta:
 *                       type: object
 *                       properties:
 *                         arrival:
 *                           type: string
 *                           format: date-time
 *                         delay:
 *                           type: number
 *                           description: Delay in seconds compared to original ETA
 *                         confidence:
 *                           type: number
 *                           minimum: 0
 *                           maximum: 100
 *                     reroute:
 *                       type: object
 *                       description: Only present if route needs to be updated
 *                       properties:
 *                         reason:
 *                           type: string
 *                         newRoute:
 *                           type: object
 *                           properties:
 *                             distance:
 *                               type: number
 *                             duration:
 *                               type: number
 *                             polyline:
 *                               type: string
 *       404:
 *         description: Route session not found
 *       500:
 *         description: Internal server error
 */
router.get('/realtime-navigation/:routeId', [
  authMiddleware,
  routingRateLimit,
  param('routeId').isUUID().withMessage('Invalid route ID'),
  query('currentLocation').isObject(),
  query('currentLocation.lat').isFloat({ min: -90, max: 90 }),
  query('currentLocation.lng').isFloat({ min: -180, max: 180 }),
  query('includeTrafficUpdates').optional().isBoolean(),
  query('includeIncidents').optional().isBoolean()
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

    await routingController.getRealtimeNavigation(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /routing/eco-routing:
 *   post:
 *     tags:
 *       - Routing
 *     summary: Calculate eco-friendly route
 *     description: Calculate route optimized for environmental impact minimization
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
 *               - vehicle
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
 *               vehicle:
 *                 type: object
 *                 required:
 *                   - type
 *                   - fuelType
 *                 properties:
 *                   type:
 *                     type: string
 *                     enum: [car, truck, motorcycle, bicycle, pedestrian]
 *                   fuelType:
 *                     type: string
 *                     enum: [gasoline, diesel, electric, hybrid]
 *                   fuelEfficiency:
 *                     type: number
 *                     description: Fuel efficiency (L/100km for combustion, kWh/100km for electric)
 *                   batteryCapacity:
 *                     type: number
 *                     description: Battery capacity in kWh (for electric vehicles)
 *               maxEmissionsIncrease:
 *                 type: number
 *                 default: 0.2
 *                 description: Maximum acceptable emissions increase vs fastest route (0-1)
 *               includeChargingStations:
 *                 type: boolean
 *                 default: false
 *                 description: Include electric vehicle charging stations in route
 *     responses:
 *       200:
 *         description: Eco-friendly route calculated successfully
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
 *                         summary:
 *                           type: object
 *                           properties:
 *                             distance:
 *                               type: number
 *                               description: Route distance in meters
 *                             duration:
 *                               type: number
 *                               description: Estimated duration in seconds
 *                             emissions:
 *                               type: number
 *                               description: CO2 emissions in grams
 *                             fuelConsumption:
 *                               type: number
 *                               description: Fuel consumption (liters or kWh)
 *                             cost:
 *                               type: number
 *                               description: Estimated cost
 *                             ecoScore:
 *                               type: number
 *                               minimum: 0
 *                               maximum: 100
 *                               description: Environmental impact score
 *                         polyline:
 *                           type: string
 *                           description: Encoded polyline for map display
 *                         environmentalBenefits:
 *                           type: object
 *                           properties:
 *                             emissionsReduction:
 *                               type: number
 *                               description: CO2 reduction vs fastest route in grams
 *                             fuelSavings:
 *                               type: number
 *                               description: Fuel savings vs fastest route
 *                             airQualityImpact:
 *                               type: string
 *                               enum: [excellent, good, moderate, poor]
 *                         chargingStations:
 *                           type: array
 *                           description: Electric vehicle charging stations along route (if requested)
 *                           items:
 *                             type: object
 *                             properties:
 *                               id:
 *                                 type: string
 *                               name:
 *                                 type: string
 *                               coordinates:
 *                                 type: object
 *                                 properties:
 *                                   lat:
 *                                     type: number
 *                                   lng:
 *                                     type: number
 *                               chargerTypes:
 *                                 type: array
 *                                 items:
 *                                   type: string
 *                               distance:
 *                                 type: number
 *                                 description: Distance from route in meters
 *                         alternatives:
 *                           type: array
 *                           items:
 *                             type: object
 *                             properties:
 *                               ecoScore:
 *                                 type: number
 *                               summary:
 *                                 type: object
 *                                 properties:
 *                                   distance:
 *                                     type: number
 *                                   duration:
 *                                     type: number
 *                                   emissions:
 *                                     type: number
 *       400:
 *         description: Invalid request parameters
 *       500:
 *         description: Internal server error
 */
router.post('/eco-routing', [
  authMiddleware,
  routingRateLimit,
  body('origin').isObject(),
  body('origin.lat').isFloat({ min: -90, max: 90 }),
  body('origin.lng').isFloat({ min: -180, max: 180 }),
  body('destination').isObject(),
  body('destination.lat').isFloat({ min: -90, max: 90 }),
  body('destination.lng').isFloat({ min: -180, max: 180 }),
  body('vehicle').isObject(),
  body('vehicle.type').isIn(['car', 'truck', 'motorcycle', 'bicycle', 'pedestrian']),
  body('vehicle.fuelType').isIn(['gasoline', 'diesel', 'electric', 'hybrid']),
  body('maxEmissionsIncrease').optional().isFloat({ min: 0, max: 1 }),
  body('includeChargingStations').optional().isBoolean()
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

    await routingController.getEcoRoute(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
