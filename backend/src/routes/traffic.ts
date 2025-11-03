import { Router } from 'express';
import { trafficController } from '../controllers/trafficController';
import { body, param, query } from 'express-validator';

const router = Router();

/**
 * @swagger
 * /api/traffic/intersections:
 *   get:
 *     summary: Get all intersections
 *     tags: [Traffic]
 *     parameters:
 *       - in: query
 *         name: bbox
 *         schema:
 *           type: string
 *         description: Bounding box filter (minLng,minLat,maxLng,maxLat)
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [signalized, roundabout, stop_sign, yield, uncontrolled]
 *         description: Filter by intersection type
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of results to return
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Number of results to skip
 *     responses:
 *       200:
 *         description: List of intersections
 */
router.get('/intersections',
  [
    query('bbox').optional().isString(),
    query('type').optional().isIn(['signalized', 'roundabout', 'stop_sign', 'yield', 'uncontrolled']),
    query('limit').optional().isInt({ min: 1, max: 200 }),
    query('offset').optional().isInt({ min: 0 })
  ],
  trafficController.getIntersections
);

/**
 * @swagger
 * /api/traffic/intersections/{id}:
 *   get:
 *     summary: Get intersection by ID
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: includeHistory
 *         schema:
 *           type: boolean
 *           default: false
 *       - in: query
 *         name: hours
 *         schema:
 *           type: integer
 *           default: 24
 *     responses:
 *       200:
 *         description: Intersection details
 *       404:
 *         description: Intersection not found
 */
router.get('/intersections/:id',
  [
    param('id').isString().notEmpty(),
    query('includeHistory').optional().isBoolean(),
    query('hours').optional().isInt({ min: 1, max: 168 })
  ],
  trafficController.getIntersectionById
);

/**
 * @swagger
 * /api/traffic/intersections/{id}/status:
 *   get:
 *     summary: Get real-time traffic status for an intersection
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Current traffic status
 *       404:
 *         description: Intersection not found
 */
router.get('/intersections/:id/status',
  [param('id').isString().notEmpty()],
  trafficController.getIntersectionStatus
);

/**
 * @swagger
 * /api/traffic/intersections/{id}/history:
 *   get:
 *     summary: Get traffic history for an intersection
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *       - in: query
 *         name: granularity
 *         schema:
 *           type: string
 *           enum: [minute, hour, day]
 *           default: hour
 *       - in: query
 *         name: metrics
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *           default: ["vehicleCount", "averageSpeed", "congestionLevel"]
 *     responses:
 *       200:
 *         description: Traffic history data
 */
router.get('/intersections/:id/history',
  [
    param('id').isString().notEmpty(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('granularity').optional().isIn(['minute', 'hour', 'day']),
    query('metrics').optional().isArray()
  ],
  trafficController.getIntersectionHistory
);

/**
 * @swagger
 * /api/traffic/intersections/{id}/trends:
 *   get:
 *     summary: Get traffic trends and patterns
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: days
 *         schema:
 *           type: integer
 *           default: 7
 *           minimum: 1
 *           maximum: 90
 *     responses:
 *       200:
 *         description: Traffic trends and patterns
 */
router.get('/intersections/:id/trends',
  [
    param('id').isString().notEmpty(),
    query('days').optional().isInt({ min: 1, max: 90 })
  ],
  trafficController.getTrafficTrends
);

/**
 * @swagger
 * /api/traffic/intersections/{id}/anomalies:
 *   get:
 *     summary: Detect traffic anomalies
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Detected anomalies and incidents
 */
router.get('/intersections/:id/anomalies',
  [param('id').isString().notEmpty()],
  trafficController.detectAnomalies
);

/**
 * @swagger
 * /api/traffic/intersections/{id}/control:
 *   post:
 *     summary: Control traffic signals at an intersection
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               action:
 *                 type: string
 *                 enum: [optimize, set_phase, emergency]
 *                 description: Control action to perform
 *               phase:
 *                 type: string
 *                 description: Phase ID for set_phase action
 *               duration:
 *                 type: integer
 *                 description: Duration in seconds
 *               emergency:
 *                 type: boolean
 *                 default: false
 *                 description: Emergency vehicle priority
 *             required:
 *               - action
 *     responses:
 *       200:
 *         description: Control action executed successfully
 *       400:
 *         description: Invalid request parameters
 *       404:
 *         description: Intersection not found
 */
router.post('/intersections/:id/control',
  [
    param('id').isString().notEmpty(),
    body('action').isIn(['optimize', 'set_phase', 'emergency']),
    body('phase').optional().isString(),
    body('duration').optional().isInt({ min: 1, max: 300 }),
    body('emergency').optional().isBoolean()
  ],
  trafficController.controlIntersection
);

/**
 * @swagger
 * /api/traffic/intersections/{id}:
 *   put:
 *     summary: Update intersection configuration
 *     tags: [Traffic]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               signalTiming:
 *                 type: object
 *                 properties:
 *                   cycleLength:
 *                     type: integer
 *                   phases:
 *                     type: array
 *                     items:
 *                       type: object
 *               adaptiveSettings:
 *                 type: object
 *               maintenanceSchedule:
 *                 type: array
 *               performanceMetrics:
 *                 type: object
 *     responses:
 *       200:
 *         description: Intersection updated successfully
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Intersection not found
 */
router.put('/intersections/:id',
  [
    param('id').isString().notEmpty(),
    body('signalTiming').optional(),
    body('adaptiveSettings').optional(),
    body('maintenanceSchedule').optional(),
    body('performanceMetrics').optional()
  ],
  trafficController.updateIntersection
);

/**
 * @swagger
 * /api/traffic/congestion-map:
 *   get:
 *     summary: Get city-wide congestion map
 *     tags: [Traffic]
 *     parameters:
 *       - in: query
 *         name: bbox
 *         schema:
 *           type: string
 *         description: Bounding box filter (minLng,minLat,maxLng,maxLat)
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *           enum: [low, medium, high, severe]
 *         description: Minimum congestion severity to include
 *     responses:
 *       200:
 *         description: City-wide congestion map
 */
router.get('/congestion-map',
  [
    query('bbox').optional().isString(),
    query('severity').optional().isIn(['low', 'medium', 'high', 'severe'])
  ],
  trafficController.getCongestionMap
);

export { router as trafficRoutes };
