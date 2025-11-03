import { Router } from 'express';
import { query, param, body, validationResult } from 'express-validator';
import { IncidentsController } from '../controllers/incidentsController';
import { authMiddleware } from '../middleware/auth';
import { rateLimiter } from '../middleware/rateLimiter';

const router = Router();
const incidentsController = new IncidentsController();

// Rate limiting for incident endpoints
const incidentRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // 20 requests per minute
  message: 'Too many incident requests, please try again later.'
});

/**
 * @swagger
 * /incidents:
 *   get:
 *     tags:
 *       - Incidents
 *     summary: Get incidents
 *     description: Retrieve traffic incidents with filtering and pagination
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, resolved, investigating]
 *         description: Filter by incident status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [accident, construction, breakdown, emergency, congestion, weather, other]
 *         description: Filter by incident type
 *       - in: query
 *         name: severity
 *         schema:
 *           type: string
 *           enum: [low, medium, high, critical]
 *         description: Filter by incident severity
 *       - in: query
 *         name: intersectionId
 *         schema:
 *           type: string
 *         description: Filter by intersection ID
 *       - in: query
 *         name: radius
 *         schema:
 *           type: number
 *           minimum: 0.1
 *           maximum: 50
 *         description: Search radius in kilometers from center point
 *       - in: query
 *         name: lat
 *         schema:
 *           type: number
 *           minimum: -90
 *           maximum: 90
 *         description: Center latitude for radius search
 *       - in: query
 *         name: lng
 *         schema:
 *           type: number
 *           minimum: -180
 *           maximum: 180
 *         description: Center longitude for radius search
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number for pagination
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Number of incidents per page
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, updatedAt, severity, priority]
 *           default: createdAt
 *         description: Sort field
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Sort order
 *     responses:
 *       200:
 *         description: Incidents retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Incident'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     pages:
 *                       type: integer
 *                     hasNext:
 *                       type: boolean
 *                     hasPrev:
 *                       type: boolean
 *       400:
 *         description: Invalid query parameters
 *       500:
 *         description: Internal server error
 */
router.get('/', [
  authMiddleware,
  incidentRateLimit,
  query('status').optional().isIn(['active', 'resolved', 'investigating']),
  query('type').optional().isIn(['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'weather', 'other']),
  query('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  query('intersectionId').optional().isUUID(),
  query('radius').optional().isFloat({ min: 0.1, max: 50 }).toFloat(),
  query('lat').optional().isFloat({ min: -90, max: 90 }).toFloat(),
  query('lng').optional().isFloat({ min: -180, max: 180 }).toFloat(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('sortBy').optional().isIn(['createdAt', 'updatedAt', 'severity', 'priority']),
  query('sortOrder').optional().isIn(['asc', 'desc'])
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

    await incidentsController.getIncidents(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}:
 *   get:
 *     tags:
 *       - Incidents
 *     summary: Get incident by ID
 *     description: Retrieve detailed information about a specific incident
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *     responses:
 *       200:
 *         description: Incident retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Incident'
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID')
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

    await incidentsController.getIncidentById(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents:
 *   post:
 *     tags:
 *       - Incidents
 *     summary: Create incident
 *     description: Report a new traffic incident
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - type
 *               - description
 *               - location
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [accident, construction, breakdown, emergency, congestion, weather, other]
 *                 description: Type of incident
 *               description:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 500
 *                 description: Detailed description of the incident
 *               location:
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
 *                   intersectionId:
 *                     type: string
 *                     description: Associated intersection ID
 *               severity:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *                 default: medium
 *                 description: Incident severity level
 *               affectedLanes:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: List of affected lane IDs
 *               estimatedDuration:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 1440
 *                 description: Estimated duration in minutes
 *               mediaUrls:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: uri
 *                 description: URLs to incident photos/videos
 *               witnessInfo:
 *                 type: object
 *                 properties:
 *                   name:
 *                     type: string
 *                   contact:
 *                     type: string
 *                   statement:
 *                     type: string
 *     responses:
 *       201:
 *         description: Incident created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Incident reported successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Incident'
 *       400:
 *         description: Invalid request data
 *       500:
 *         description: Internal server error
 */
router.post('/', [
  authMiddleware,
  incidentRateLimit,
  body('type').isIn(['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'weather', 'other']),
  body('description').isLength({ min: 10, max: 500 }),
  body('location').isObject(),
  body('location.lat').isFloat({ min: -90, max: 90 }),
  body('location.lng').isFloat({ min: -180, max: 180 }),
  body('location.intersectionId').optional().isUUID(),
  body('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('affectedLanes').optional().isArray(),
  body('estimatedDuration').optional().isInt({ min: 1, max: 1440 }),
  body('mediaUrls').optional().isArray(),
  body('mediaUrls.*').optional().isURL(),
  body('witnessInfo').optional().isObject()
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

    await incidentsController.createIncident(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}:
 *   put:
 *     tags:
 *       - Incidents
 *     summary: Update incident
 *     description: Update an existing incident (admin/traffic manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [accident, construction, breakdown, emergency, congestion, weather, other]
 *               description:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 500
 *               severity:
 *                 type: string
 *                 enum: [low, medium, high, critical]
 *               status:
 *                 type: string
 *                 enum: [active, resolved, investigating]
 *               location:
 *                 type: object
 *                 properties:
 *                   lat:
 *                     type: number
 *                     minimum: -90
 *                     maximum: 90
 *                   lng:
 *                     type: number
 *                     minimum: -180
 *                     maximum: 180
 *                   intersectionId:
 *                     type: string
 *               affectedLanes:
 *                 type: array
 *                 items:
 *                   type: string
 *               estimatedDuration:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 1440
 *               actualDuration:
 *                 type: integer
 *                 minimum: 0
 *               resolutionNotes:
 *                 type: string
 *                 maxLength: 1000
 *               assignedTo:
 *                 type: string
 *               priority:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *     responses:
 *       200:
 *         description: Incident updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Incident updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Incident'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.put('/:id', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID'),
  body('type').optional().isIn(['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'weather', 'other']),
  body('description').optional().isLength({ min: 10, max: 500 }),
  body('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('status').optional().isIn(['active', 'resolved', 'investigating']),
  body('location').optional().isObject(),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }),
  body('location.intersectionId').optional().isUUID(),
  body('affectedLanes').optional().isArray(),
  body('estimatedDuration').optional().isInt({ min: 1, max: 1440 }),
  body('actualDuration').optional().isInt({ min: 0 }),
  body('resolutionNotes').optional().isLength({ max: 1000 }),
  body('assignedTo').optional().isUUID(),
  body('priority').optional().isInt({ min: 1, max: 100 })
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

    await incidentsController.updateIncident(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}/resolve:
 *   patch:
 *     tags:
 *       - Incidents
 *     summary: Resolve incident
 *     description: Mark an incident as resolved
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - resolutionNotes
 *             properties:
 *               resolutionNotes:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 1000
 *                 description: Notes about how the incident was resolved
 *               actualDuration:
 *                 type: integer
 *                 minimum: 0
 *                 description: Actual duration in minutes
 *     responses:
 *       200:
 *         description: Incident resolved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Incident resolved successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Incident'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:id/resolve', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID'),
  body('resolutionNotes').isLength({ min: 10, max: 1000 }),
  body('actualDuration').optional().isInt({ min: 0 })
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

    await incidentsController.resolveIncident(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}/assign:
 *   patch:
 *     tags:
 *       - Incidents
 *     summary: Assign incident
 *     description: Assign an incident to a user (admin/traffic manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - assignedTo
 *             properties:
 *               assignedTo:
 *                 type: string
 *                 description: User ID to assign the incident to
 *               priority:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 description: Incident priority level
 *               notes:
 *                 type: string
 *                 maxLength: 500
 *                 description: Assignment notes
 *     responses:
 *       200:
 *         description: Incident assigned successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Incident assigned successfully"
 *                 data:
 *                   $ref: '#/components/schemas/Incident'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Incident or user not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:id/assign', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID'),
  body('assignedTo').isUUID(),
  body('priority').optional().isInt({ min: 1, max: 100 }),
  body('notes').optional().isLength({ max: 500 })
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

    await incidentsController.assignIncident(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}/comments:
 *   post:
 *     tags:
 *       - Incidents
 *     summary: Add comment to incident
 *     description: Add a comment to an incident
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - comment
 *             properties:
 *               comment:
 *                 type: string
 *                 minLength: 1
 *                 maxLength: 1000
 *                 description: Comment text
 *               isInternal:
 *                 type: boolean
 *                 default: false
 *                 description: Whether this is an internal comment (admin only)
 *     responses:
 *       201:
 *         description: Comment added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Comment added successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     comment:
 *                       type: string
 *                     author:
 *                       type: string
 *                     createdAt:
 *                       type: string
 *                       format: date-time
 *                     isInternal:
 *                       type: boolean
 *       403:
 *         description: Insufficient permissions for internal comment
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.post('/:id/comments', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID'),
  body('comment').isLength({ min: 1, max: 1000 }),
  body('isInternal').optional().isBoolean()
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

    await incidentsController.addComment(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}/comments:
 *   get:
 *     tags:
 *       - Incidents
 *     summary: Get incident comments
 *     description: Retrieve comments for an incident
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *       - in: query
 *         name: includeInternal
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Include internal comments (admin only)
 *     responses:
 *       200:
 *         description: Comments retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       comment:
 *                         type: string
 *                       author:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           firstName:
 *                             type: string
 *                           lastName:
 *                             type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 *                       isInternal:
 *                         type: boolean
 *       403:
 *         description: Insufficient permissions for internal comments
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id/comments', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID'),
  query('includeInternal').optional().isBoolean().toBoolean()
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

    await incidentsController.getComments(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/{id}/media:
 *   post:
 *     tags:
 *       - Incidents
 *     summary: Upload incident media
 *     description: Upload photos or videos related to an incident
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Incident ID
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: Media file to upload
 *               description:
 *                 type: string
 *                 maxLength: 200
 *                 description: Description of the media
 *     responses:
 *       201:
 *         description: Media uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Media uploaded successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     url:
 *                       type: string
 *                       format: uri
 *                     type:
 *                       type: string
 *                       enum: [image, video]
 *                     description:
 *                       type: string
 *                     uploadedAt:
 *                       type: string
 *                       format: date-time
 *       400:
 *         description: Invalid file or file too large
 *       404:
 *         description: Incident not found
 *       500:
 *         description: Internal server error
 */
router.post('/:id/media', [
  authMiddleware,
  incidentRateLimit,
  param('id').isUUID().withMessage('Invalid incident ID')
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

    await incidentsController.uploadMedia(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /incidents/bulk-update:
 *   patch:
 *     tags:
 *       - Incidents
 *     summary: Bulk update incidents
 *     description: Update multiple incidents at once (admin/traffic manager only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - incidentIds
 *               - updates
 *             properties:
 *               incidentIds:
 *                 type: array
 *                 items:
 *                   type: string
 *                 minItems: 1
 *                 maxItems: 50
 *                 description: Array of incident IDs to update
 *               updates:
 *                 type: object
 *                 properties:
 *                   status:
 *                     type: string
 *                     enum: [active, resolved, investigating]
 *                   severity:
 *                     type: string
 *                     enum: [low, medium, high, critical]
 *                   priority:
 *                     type: integer
 *                     minimum: 1
 *                     maximum: 100
 *                   assignedTo:
 *                     type: string
 *                     description: User ID to assign incidents to
 *     responses:
 *       200:
 *         description: Incidents updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Incidents updated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     updatedCount:
 *                       type: integer
 *                     failedUpdates:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           incidentId:
 *                             type: string
 *                           error:
 *                             type: string
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.patch('/bulk-update', [
  authMiddleware,
  incidentRateLimit,
  body('incidentIds').isArray({ min: 1, max: 50 }),
  body('incidentIds.*').isUUID(),
  body('updates').isObject(),
  body('updates.status').optional().isIn(['active', 'resolved', 'investigating']),
  body('updates.severity').optional().isIn(['low', 'medium', 'high', 'critical']),
  body('updates.priority').optional().isInt({ min: 1, max: 100 }),
  body('updates.assignedTo').optional().isUUID()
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

    await incidentsController.bulkUpdateIncidents(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
