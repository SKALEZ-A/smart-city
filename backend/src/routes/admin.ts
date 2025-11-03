import { Router } from 'express';
import { query, param, body, validationResult } from 'express-validator';
import { AdminController } from '../controllers/adminController';
import { authMiddleware } from '../middleware/auth';
import { rateLimiter } from '../middleware/rateLimiter';

const router = Router();
const adminController = new AdminController();

// Rate limiting for admin endpoints (stricter)
const adminRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: 'Too many admin requests, please try again later.'
});

/**
 * @swagger
 * /admin/dashboard:
 *   get:
 *     tags:
 *       - Admin
 *     summary: Get admin dashboard
 *     description: Retrieve comprehensive admin dashboard with system metrics and management data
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
 *     responses:
 *       200:
 *         description: Admin dashboard retrieved successfully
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
 *                     systemHealth:
 *                       type: object
 *                       properties:
 *                         overall:
 *                           type: number
 *                           minimum: 0
 *                           maximum: 100
 *                         services:
 *                           type: object
 *                           properties:
 *                             api:
 *                               type: object
 *                               properties:
 *                                 status:
 *                                   type: string
 *                                 uptime:
 *                                   type: number
 *                                 responseTime:
 *                                   type: number
 *                             database:
 *                               type: object
 *                               properties:
 *                                 status:
 *                                   type: string
 *                                 connections:
 *                                   type: number
 *                                 slowQueries:
 *                                   type: number
 *                             iot:
 *                               type: object
 *                               properties:
 *                                 status:
 *                                   type: string
 *                                 connectedDevices:
 *                                   type: number
 *                                 dataRate:
 *                                   type: number
 *                     userMetrics:
 *                       type: object
 *                       properties:
 *                         totalUsers:
 *                           type: integer
 *                         activeUsers:
 *                           type: integer
 *                         newUsers:
 *                           type: integer
 *                         userGrowth:
 *                           type: number
 *                     trafficMetrics:
 *                       type: object
 *                       properties:
 *                         totalIntersections:
 *                           type: integer
 *                         averageCongestion:
 *                           type: number
 *                         incidentsResolved:
 *                           type: integer
 *                         predictionAccuracy:
 *                           type: number
 *                     alerts:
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
 *                           message:
 *                             type: string
 *                           timestamp:
 *                             type: string
 *                             format: date-time
 *                           acknowledged:
 *                             type: boolean
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.get('/dashboard', [
  authMiddleware,
  adminRateLimit
], async (req, res, next) => {
  try {
    await adminController.getAdminDashboard(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags:
 *       - Admin
 *     summary: Get all users
 *     description: Retrieve all users with filtering and pagination (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [user, admin, traffic_manager]
 *         description: Filter by user role
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, suspended]
 *         description: Filter by user status
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search by name or email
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
 *         description: Number of users per page
 *     responses:
 *       200:
 *         description: Users retrieved successfully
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
 *                     $ref: '#/components/schemas/User'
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
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.get('/users', [
  authMiddleware,
  adminRateLimit,
  query('role').optional().isIn(['user', 'admin', 'traffic_manager']),
  query('status').optional().isIn(['active', 'inactive', 'suspended']),
  query('search').optional().isString(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt()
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

    await adminController.getAllUsers(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/users/{userId}:
 *   put:
 *     tags:
 *       - Admin
 *     summary: Update user
 *     description: Update user information and permissions (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *                 minLength: 2
 *               lastName:
 *                 type: string
 *                 minLength: 2
 *               email:
 *                 type: string
 *                 format: email
 *               role:
 *                 type: string
 *                 enum: [user, admin, traffic_manager]
 *               status:
 *                 type: string
 *                 enum: [active, inactive, suspended]
 *               phone:
 *                 type: string
 *               department:
 *                 type: string
 *     responses:
 *       200:
 *         description: User updated successfully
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
 *                   example: "User updated successfully"
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.put('/users/:userId', [
  authMiddleware,
  adminRateLimit,
  param('userId').isUUID().withMessage('Invalid user ID'),
  body('firstName').optional().isLength({ min: 2 }),
  body('lastName').optional().isLength({ min: 2 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('role').optional().isIn(['user', 'admin', 'traffic_manager']),
  body('status').optional().isIn(['active', 'inactive', 'suspended']),
  body('phone').optional().isMobilePhone('any'),
  body('department').optional().isString()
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

    await adminController.updateUser(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/users/{userId}/suspend:
 *   post:
 *     tags:
 *       - Admin
 *     summary: Suspend user
 *     description: Suspend a user account (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - reason
 *             properties:
 *               reason:
 *                 type: string
 *                 minLength: 10
 *                 maxLength: 500
 *                 description: Reason for suspension
 *               duration:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 365
 *                 description: Suspension duration in days
 *     responses:
 *       200:
 *         description: User suspended successfully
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
 *                   example: "User suspended successfully"
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.post('/users/:userId/suspend', [
  authMiddleware,
  adminRateLimit,
  param('userId').isUUID().withMessage('Invalid user ID'),
  body('reason').isLength({ min: 10, max: 500 }),
  body('duration').optional().isInt({ min: 1, max: 365 })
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

    await adminController.suspendUser(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/system-config:
 *   get:
 *     tags:
 *       - Admin
 *     summary: Get system configuration
 *     description: Retrieve current system configuration settings (admin only)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: System configuration retrieved successfully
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
 *                     traffic:
 *                       type: object
 *                       properties:
 *                         congestionThresholds:
 *                           type: object
 *                           properties:
 *                             low:
 *                               type: number
 *                             medium:
 *                               type: number
 *                             high:
 *                               type: number
 *                         predictionIntervals:
 *                           type: array
 *                           items:
 *                             type: integer
 *                         dataRetentionDays:
 *                           type: integer
 *                     iot:
 *                       type: object
 *                       properties:
 *                         heartbeatInterval:
 *                           type: integer
 *                         dataTransmissionInterval:
 *                           type: integer
 *                         alertThresholds:
 *                           type: object
 *                     security:
 *                       type: object
 *                       properties:
 *                         sessionTimeout:
 *                           type: integer
 *                         passwordPolicy:
 *                           type: object
 *                         rateLimits:
 *                           type: object
 *                     notifications:
 *                       type: object
 *                       properties:
 *                         emailEnabled:
 *                           type: boolean
 *                         smsEnabled:
 *                           type: boolean
 *                         webhookUrls:
 *                           type: array
 *                           items:
 *                             type: string
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.get('/system-config', [
  authMiddleware,
  adminRateLimit
], async (req, res, next) => {
  try {
    await adminController.getSystemConfig(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/system-config:
 *   put:
 *     tags:
 *       - Admin
 *     summary: Update system configuration
 *     description: Update system configuration settings (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               traffic:
 *                 type: object
 *                 properties:
 *                   congestionThresholds:
 *                     type: object
 *                     properties:
 *                       low:
 *                         type: number
 *                         minimum: 0
 *                         maximum: 50
 *                       medium:
 *                         type: number
 *                         minimum: 51
 *                         maximum: 75
 *                       high:
 *                         type: number
 *                         minimum: 76
 *                         maximum: 100
 *                   predictionIntervals:
 *                     type: array
 *                     items:
 *                       type: integer
 *                       minimum: 1
 *                       maximum: 720
 *                   dataRetentionDays:
 *                     type: integer
 *                     minimum: 1
 *                     maximum: 3650
 *               iot:
 *                 type: object
 *                 properties:
 *                   heartbeatInterval:
 *                     type: integer
 *                     minimum: 30
 *                     maximum: 3600
 *                   dataTransmissionInterval:
 *                     type: integer
 *                     minimum: 10
 *                     maximum: 3600
 *               security:
 *                 type: object
 *                 properties:
 *                   sessionTimeout:
 *                     type: integer
 *                     minimum: 300
 *                     maximum: 86400
 *               notifications:
 *                 type: object
 *                 properties:
 *                   emailEnabled:
 *                     type: boolean
 *                   smsEnabled:
 *                     type: boolean
 *     responses:
 *       200:
 *         description: System configuration updated successfully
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
 *                   example: "System configuration updated successfully"
 *                 data:
 *                   type: object
 *                   description: Updated configuration
 *       403:
 *         description: Insufficient permissions
 *       400:
 *         description: Invalid configuration parameters
 *       500:
 *         description: Internal server error
 */
router.put('/system-config', [
  authMiddleware,
  adminRateLimit,
  body('traffic.congestionThresholds.low').optional().isFloat({ min: 0, max: 50 }),
  body('traffic.congestionThresholds.medium').optional().isFloat({ min: 51, max: 75 }),
  body('traffic.congestionThresholds.high').optional().isFloat({ min: 76, max: 100 }),
  body('traffic.predictionIntervals').optional().isArray(),
  body('traffic.predictionIntervals.*').optional().isInt({ min: 1, max: 720 }),
  body('traffic.dataRetentionDays').optional().isInt({ min: 1, max: 3650 }),
  body('iot.heartbeatInterval').optional().isInt({ min: 30, max: 3600 }),
  body('iot.dataTransmissionInterval').optional().isInt({ min: 10, max: 3600 }),
  body('security.sessionTimeout').optional().isInt({ min: 300, max: 86400 }),
  body('notifications.emailEnabled').optional().isBoolean(),
  body('notifications.smsEnabled').optional().isBoolean()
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

    await adminController.updateSystemConfig(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/logs:
 *   get:
 *     tags:
 *       - Admin
 *     summary: Get system logs
 *     description: Retrieve system logs with filtering (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: level
 *         schema:
 *           type: string
 *           enum: [error, warn, info, debug]
 *         description: Filter by log level
 *       - in: query
 *         name: service
 *         schema:
 *           type: string
 *           enum: [api, iot, ai, database, auth]
 *         description: Filter by service/component
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for logs
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for logs
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term in log messages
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
 *           minimum: 10
 *           maximum: 200
 *           default: 50
 *         description: Number of logs per page
 *     responses:
 *       200:
 *         description: System logs retrieved successfully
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
 *                       timestamp:
 *                         type: string
 *                         format: date-time
 *                       level:
 *                         type: string
 *                       service:
 *                         type: string
 *                       message:
 *                         type: string
 *                       metadata:
 *                         type: object
 *                         description: Additional log context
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
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.get('/logs', [
  authMiddleware,
  adminRateLimit,
  query('level').optional().isIn(['error', 'warn', 'info', 'debug']),
  query('service').optional().isIn(['api', 'iot', 'ai', 'database', 'auth']),
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('search').optional().isString(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 10, max: 200 }).toInt()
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

    await adminController.getSystemLogs(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/backup:
 *   post:
 *     tags:
 *       - Admin
 *     summary: Create system backup
 *     description: Create a backup of system data and configuration (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [full, incremental, config_only]
 *                 default: full
 *                 description: Type of backup to create
 *               includeData:
 *                 type: boolean
 *                 default: true
 *                 description: Include user and traffic data
 *               includeLogs:
 *                 type: boolean
 *                 default: false
 *                 description: Include system logs
 *               compression:
 *                 type: string
 *                 enum: [none, gzip, bzip2]
 *                 default: gzip
 *                 description: Compression method
 *               retention:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 365
 *                 default: 30
 *                 description: Retention period in days
 *     responses:
 *       201:
 *         description: Backup initiated successfully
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
 *                   example: "Backup initiated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     backupId:
 *                       type: string
 *                       description: Unique backup identifier
 *                     type:
 *                       type: string
 *                     estimatedSize:
 *                       type: string
 *                       description: Estimated backup size
 *                     estimatedCompletion:
 *                       type: string
 *                       format: date-time
 *                     downloadUrl:
 *                       type: string
 *                       format: uri
 *                       description: URL to download backup when complete
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.post('/backup', [
  authMiddleware,
  adminRateLimit,
  body('type').optional().isIn(['full', 'incremental', 'config_only']),
  body('includeData').optional().isBoolean(),
  body('includeLogs').optional().isBoolean(),
  body('compression').optional().isIn(['none', 'gzip', 'bzip2']),
  body('retention').optional().isInt({ min: 1, max: 365 })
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

    await adminController.createBackup(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/restore:
 *   post:
 *     tags:
 *       - Admin
 *     summary: Restore from backup
 *     description: Restore system from a backup file (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - backupId
 *             properties:
 *               backupId:
 *                 type: string
 *                 description: ID of the backup to restore from
 *               components:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [database, config, iot_devices, ai_models]
 *                 default: ["database", "config", "iot_devices", "ai_models"]
 *                 description: Components to restore
 *               dryRun:
 *                 type: boolean
 *                 default: false
 *                 description: Perform dry run without actual restoration
 *     responses:
 *       200:
 *         description: Restore initiated successfully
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
 *                   example: "Restore initiated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     restoreId:
 *                       type: string
 *                       description: Unique restore operation identifier
 *                     estimatedDuration:
 *                       type: integer
 *                       description: Estimated duration in minutes
 *                     components:
 *                       type: array
 *                       items:
 *                         type: string
 *                     dryRun:
 *                       type: boolean
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Backup not found
 *       500:
 *         description: Internal server error
 */
router.post('/restore', [
  authMiddleware,
  adminRateLimit,
  body('backupId').isUUID(),
  body('components').optional().isArray(),
  body('components.*').optional().isIn(['database', 'config', 'iot_devices', 'ai_models']),
  body('dryRun').optional().isBoolean()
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

    await adminController.restoreFromBackup(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /admin/metrics/export:
 *   post:
 *     tags:
 *       - Admin
 *     summary: Export system metrics
 *     description: Export comprehensive system metrics for analysis (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - timeRange
 *             properties:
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
 *               metrics:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [performance, usage, errors, traffic, iot]
 *                 default: ["performance", "usage", "errors"]
 *                 description: Types of metrics to export
 *               format:
 *                 type: string
 *                 enum: [json, csv, excel]
 *                 default: csv
 *                 description: Export format
 *               granularity:
 *                 type: string
 *                 enum: [minute, hour, day]
 *                 default: hour
 *                 description: Data granularity
 *     responses:
 *       200:
 *         description: Metrics export initiated successfully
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
 *                   example: "Metrics export initiated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     exportId:
 *                       type: string
 *                       description: Unique export identifier
 *                     format:
 *                       type: string
 *                     recordCount:
 *                       type: integer
 *                     downloadUrl:
 *                       type: string
 *                       format: uri
 *                       description: URL to download exported metrics
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.post('/metrics/export', [
  authMiddleware,
  adminRateLimit,
  body('timeRange').isObject(),
  body('timeRange.startDate').isISO8601(),
  body('timeRange.endDate').isISO8601(),
  body('metrics').optional().isArray(),
  body('metrics.*').optional().isIn(['performance', 'usage', 'errors', 'traffic', 'iot']),
  body('format').optional().isIn(['json', 'csv', 'excel']),
  body('granularity').optional().isIn(['minute', 'hour', 'day'])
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

    await adminController.exportMetrics(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
