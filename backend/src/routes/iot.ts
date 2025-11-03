import { Router } from 'express';
import { query, param, body, validationResult } from 'express-validator';
import { IoTController } from '../controllers/iotController';
import { authMiddleware } from '../middleware/auth';
import { rateLimiter } from '../middleware/rateLimiter';

const router = Router();
const iotController = new IoTController();

// Rate limiting for IoT endpoints
const iotRateLimit = rateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 requests per minute
  message: 'Too many IoT requests, please try again later.'
});

/**
 * @swagger
 * /iot/devices:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Get IoT devices
 *     description: Retrieve IoT devices with filtering and pagination
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive, maintenance, offline]
 *         description: Filter by device status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [traffic_sensor, air_quality_sensor, weather_station, camera, smart_signal, vms, environmental_monitor]
 *         description: Filter by device type
 *       - in: query
 *         name: intersectionId
 *         schema:
 *           type: string
 *         description: Filter by intersection ID
 *       - in: query
 *         name: protocol
 *         schema:
 *           type: string
 *           enum: [mqtt, coap, http, websocket, lora, sigfox, nb_iot]
 *         description: Filter by communication protocol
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
 *         description: Number of devices per page
 *     responses:
 *       200:
 *         description: IoT devices retrieved successfully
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
 *                     $ref: '#/components/schemas/IoTDevice'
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
 *       500:
 *         description: Internal server error
 */
router.get('/devices', [
  authMiddleware,
  iotRateLimit,
  query('status').optional().isIn(['active', 'inactive', 'maintenance', 'offline']),
  query('type').optional().isIn(['traffic_sensor', 'air_quality_sensor', 'weather_station', 'camera', 'smart_signal', 'vms', 'environmental_monitor']),
  query('intersectionId').optional().isUUID(),
  query('protocol').optional().isIn(['mqtt', 'coap', 'http', 'websocket', 'lora', 'sigfox', 'nb_iot']),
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

    await iotController.getDevices(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/devices/{deviceId}:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Get device by ID
 *     description: Retrieve detailed information about a specific IoT device
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Device ID
 *     responses:
 *       200:
 *         description: Device retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/IoTDevice'
 *       404:
 *         description: Device not found
 *       500:
 *         description: Internal server error
 */
router.get('/devices/:deviceId', [
  authMiddleware,
  iotRateLimit,
  param('deviceId').isUUID().withMessage('Invalid device ID')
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

    await iotController.getDeviceById(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/devices/{deviceId}/data:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Get device sensor data
 *     description: Retrieve sensor data from a specific IoT device
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Device ID
 *       - in: query
 *         name: sensorType
 *         schema:
 *           type: string
 *           enum: [traffic, air_quality, weather, camera, signal_status, environmental]
 *         description: Filter by sensor type
 *       - in: query
 *         name: startTime
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start time for data retrieval
 *       - in: query
 *         name: endTime
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End time for data retrieval
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 1000
 *           default: 100
 *         description: Maximum number of data points to return
 *       - in: query
 *         name: aggregation
 *         schema:
 *           type: string
 *           enum: [raw, minute, hour, day]
 *           default: raw
 *         description: Data aggregation level
 *     responses:
 *       200:
 *         description: Device data retrieved successfully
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
 *                     deviceId:
 *                       type: string
 *                     sensorType:
 *                       type: string
 *                     timeRange:
 *                       type: object
 *                       properties:
 *                         start:
 *                           type: string
 *                           format: date-time
 *                         end:
 *                           type: string
 *                           format: date-time
 *                     data:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           timestamp:
 *                             type: string
 *                             format: date-time
 *                           sensorData:
 *                             type: object
 *                             description: Sensor-specific data
 *                           quality:
 *                             type: object
 *                             properties:
 *                               signalStrength:
 *                                 type: number
 *                               dataIntegrity:
 *                                 type: number
 *                               batteryLevel:
 *                                 type: number
 *                     metadata:
 *                       type: object
 *                       properties:
 *                         totalRecords:
 *                           type: integer
 *                         aggregation:
 *                           type: string
 *                         dataQuality:
 *                           type: number
 *       404:
 *         description: Device not found
 *       500:
 *         description: Internal server error
 */
router.get('/devices/:deviceId/data', [
  authMiddleware,
  iotRateLimit,
  param('deviceId').isUUID().withMessage('Invalid device ID'),
  query('sensorType').optional().isIn(['traffic', 'air_quality', 'weather', 'camera', 'signal_status', 'environmental']),
  query('startTime').optional().isISO8601(),
  query('endTime').optional().isISO8601(),
  query('limit').optional().isInt({ min: 1, max: 1000 }).toInt(),
  query('aggregation').optional().isIn(['raw', 'minute', 'hour', 'day'])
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

    await iotController.getDeviceData(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/devices/{deviceId}/control:
 *   post:
 *     tags:
 *       - IoT
 *     summary: Send command to device
 *     description: Send control command to an IoT device (admin/traffic manager only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Device ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - command
 *             properties:
 *               command:
 *                 type: string
 *                 enum: [restart, calibrate, update_firmware, change_config, emergency_stop, test_mode]
 *                 description: Command to send to the device
 *               parameters:
 *                 type: object
 *                 description: Command-specific parameters
 *               priority:
 *                 type: string
 *                 enum: [low, normal, high, critical]
 *                 default: normal
 *                 description: Command priority level
 *               timeout:
 *                 type: integer
 *                 minimum: 5
 *                 maximum: 300
 *                 default: 30
 *                 description: Command timeout in seconds
 *     responses:
 *       200:
 *         description: Command sent successfully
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
 *                   example: "Command sent successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     commandId:
 *                       type: string
 *                       description: Unique command identifier
 *                     status:
 *                       type: string
 *                       enum: [queued, sent, acknowledged, completed, failed, timeout]
 *                       example: sent
 *                     estimatedCompletion:
 *                       type: string
 *                       format: date-time
 *                       description: Estimated completion time
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         description: Device not found
 *       500:
 *         description: Internal server error
 */
router.post('/devices/:deviceId/control', [
  authMiddleware,
  iotRateLimit,
  param('deviceId').isUUID().withMessage('Invalid device ID'),
  body('command').isIn(['restart', 'calibrate', 'update_firmware', 'change_config', 'emergency_stop', 'test_mode']),
  body('parameters').optional().isObject(),
  body('priority').optional().isIn(['low', 'normal', 'high', 'critical']),
  body('timeout').optional().isInt({ min: 5, max: 300 })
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

    await iotController.sendDeviceCommand(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/devices/{deviceId}/status:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Get device status
 *     description: Get real-time status and health information for a device
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: deviceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Device ID
 *     responses:
 *       200:
 *         description: Device status retrieved successfully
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
 *                     deviceId:
 *                       type: string
 *                     status:
 *                       type: string
 *                       enum: [online, offline, maintenance, error]
 *                     connectivity:
 *                       type: object
 *                       properties:
 *                         protocol:
 *                           type: string
 *                         signalStrength:
 *                           type: number
 *                         lastSeen:
 *                           type: string
 *                           format: date-time
 *                         uptime:
 *                           type: number
 *                           description: Uptime in seconds
 *                     health:
 *                       type: object
 *                       properties:
 *                         batteryLevel:
 *                           type: number
 *                           minimum: 0
 *                           maximum: 100
 *                         temperature:
 *                           type: number
 *                         memoryUsage:
 *                           type: number
 *                         cpuUsage:
 *                           type: number
 *                         errorCount:
 *                           type: integer
 *                         lastMaintenance:
 *                           type: string
 *                           format: date-time
 *                     sensors:
 *                       type: object
 *                       description: Status of individual sensors
 *                     alerts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           type:
 *                             type: string
 *                           severity:
 *                             type: string
 *                           message:
 *                             type: string
 *                           timestamp:
 *                             type: string
 *                             format: date-time
 *       404:
 *         description: Device not found
 *       500:
 *         description: Internal server error
 */
router.get('/devices/:deviceId/status', [
  authMiddleware,
  iotRateLimit,
  param('deviceId').isUUID().withMessage('Invalid device ID')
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

    await iotController.getDeviceStatus(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/devices/bulk-control:
 *   post:
 *     tags:
 *       - IoT
 *     summary: Send commands to multiple devices
 *     description: Send control commands to multiple IoT devices simultaneously (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deviceIds
 *               - command
 *             properties:
 *               deviceIds:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 50
 *                 items:
 *                   type: string
 *                 description: Array of device IDs to control
 *               command:
 *                 type: string
 *                 enum: [restart, calibrate, update_firmware, change_config, emergency_stop]
 *                 description: Command to send to all devices
 *               parameters:
 *                 type: object
 *                 description: Command-specific parameters
 *               priority:
 *                 type: string
 *                 enum: [low, normal, high, critical]
 *                 default: normal
 *                 description: Command priority level
 *               stagger:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 60
 *                 default: 5
 *                 description: Delay between commands in seconds
 *     responses:
 *       200:
 *         description: Bulk command initiated successfully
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
 *                   example: "Bulk command initiated successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     batchId:
 *                       type: string
 *                       description: Unique batch identifier
 *                     totalDevices:
 *                       type: integer
 *                     commandsSent:
 *                       type: integer
 *                     estimatedCompletion:
 *                       type: string
 *                       format: date-time
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.post('/devices/bulk-control', [
  authMiddleware,
  iotRateLimit,
  body('deviceIds').isArray({ min: 1, max: 50 }),
  body('deviceIds.*').isUUID(),
  body('command').isIn(['restart', 'calibrate', 'update_firmware', 'change_config', 'emergency_stop']),
  body('parameters').optional().isObject(),
  body('priority').optional().isIn(['low', 'normal', 'high', 'critical']),
  body('stagger').optional().isInt({ min: 0, max: 60 })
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

    await iotController.bulkDeviceControl(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/network-status:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Get IoT network status
 *     description: Get overall status of the IoT network and device connectivity
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Network status retrieved successfully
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
 *                     totalDevices:
 *                       type: integer
 *                     onlineDevices:
 *                       type: integer
 *                     offlineDevices:
 *                       type: integer
 *                     maintenanceDevices:
 *                       type: integer
 *                     networkHealth:
 *                       type: number
 *                       minimum: 0
 *                       maximum: 100
 *                       description: Overall network health percentage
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
 *                             health:
 *                               type: number
 *                         coap:
 *                           type: object
 *                           properties:
 *                             connected:
 *                               type: integer
 *                             total:
 *                               type: integer
 *                             health:
 *                               type: number
 *                         lora:
 *                           type: object
 *                           properties:
 *                             connected:
 *                               type: integer
 *                             total:
 *                               type: integer
 *                             health:
 *                               type: number
 *                     dataFlow:
 *                       type: object
 *                       properties:
 *                         messagesPerSecond:
 *                           type: number
 *                         dataVolumePerHour:
 *                           type: number
 *                         averageLatency:
 *                           type: number
 *                     alerts:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           level:
 *                             type: string
 *                             enum: [info, warning, error, critical]
 *                           message:
 *                             type: string
 *                           affectedDevices:
 *                             type: integer
 *                           timestamp:
 *                             type: string
 *                             format: date-time
 *       500:
 *         description: Internal server error
 */
router.get('/network-status', [
  authMiddleware,
  iotRateLimit
], async (req, res, next) => {
  try {
    await iotController.getNetworkStatus(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/sensor-data/stream:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Stream real-time sensor data
 *     description: Establish WebSocket connection for real-time sensor data streaming
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: deviceIds
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *         description: Device IDs to stream data from (comma-separated)
 *       - in: query
 *         name: sensorTypes
 *         schema:
 *           type: array
 *           items:
 *             type: string
 *             enum: [traffic, air_quality, weather, camera, signal_status, environmental]
 *         description: Sensor types to stream (comma-separated)
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [json, msgpack]
 *           default: json
 *         description: Data format for streaming
 *     responses:
 *       200:
 *         description: WebSocket connection established for data streaming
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
 *                   example: "WebSocket connection established"
 *                 data:
 *                   type: object
 *                   properties:
 *                     streamId:
 *                       type: string
 *                     websocketUrl:
 *                       type: string
 *                     activeStreams:
 *                       type: integer
 *       400:
 *         description: Invalid streaming parameters
 *       500:
 *         description: Internal server error
 */
router.get('/sensor-data/stream', [
  authMiddleware,
  iotRateLimit,
  query('deviceIds').optional().isArray(),
  query('deviceIds.*').optional().isUUID(),
  query('sensorTypes').optional().isArray(),
  query('sensorTypes.*').optional().isIn(['traffic', 'air_quality', 'weather', 'camera', 'signal_status', 'environmental']),
  query('format').optional().isIn(['json', 'msgpack'])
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

    await iotController.streamSensorData(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/firmware-updates:
 *   post:
 *     tags:
 *       - IoT
 *     summary: Schedule firmware update
 *     description: Schedule firmware update for IoT devices (admin only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - deviceIds
 *               - firmwareVersion
 *               - firmwareUrl
 *             properties:
 *               deviceIds:
 *                 type: array
 *                 minItems: 1
 *                 maxItems: 100
 *                 items:
 *                   type: string
 *                 description: Device IDs to update
 *               firmwareVersion:
 *                 type: string
 *                 description: Target firmware version
 *               firmwareUrl:
 *                 type: string
 *                 format: uri
 *                 description: URL to download firmware
 *               scheduleTime:
 *                 type: string
 *                 format: date-time
 *                 description: Scheduled update time (defaults to immediate)
 *               rollbackEnabled:
 *                 type: boolean
 *                 default: true
 *                 description: Enable automatic rollback on failure
 *               updateStrategy:
 *                 type: string
 *                 enum: [immediate, staggered, maintenance_window]
 *                 default: staggered
 *                 description: Update deployment strategy
 *     responses:
 *       201:
 *         description: Firmware update scheduled successfully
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
 *                   example: "Firmware update scheduled successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     updateId:
 *                       type: string
 *                       description: Unique update job identifier
 *                     scheduledDevices:
 *                       type: integer
 *                     scheduleTime:
 *                       type: string
 *                       format: date-time
 *                     estimatedCompletion:
 *                       type: string
 *                       format: date-time
 *       403:
 *         description: Insufficient permissions
 *       500:
 *         description: Internal server error
 */
router.post('/firmware-updates', [
  authMiddleware,
  iotRateLimit,
  body('deviceIds').isArray({ min: 1, max: 100 }),
  body('deviceIds.*').isUUID(),
  body('firmwareVersion').isString().notEmpty(),
  body('firmwareUrl').isURL(),
  body('scheduleTime').optional().isISO8601(),
  body('rollbackEnabled').optional().isBoolean(),
  body('updateStrategy').optional().isIn(['immediate', 'staggered', 'maintenance_window'])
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

    await iotController.scheduleFirmwareUpdate(req, res);
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /iot/maintenance-schedules:
 *   get:
 *     tags:
 *       - IoT
 *     summary: Get maintenance schedules
 *     description: Retrieve maintenance schedules for IoT devices
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [scheduled, in_progress, completed, overdue]
 *         description: Filter by maintenance status
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [preventive, corrective, predictive]
 *         description: Filter by maintenance type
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
 *           maximum: 50
 *           default: 20
 *         description: Number of schedules per page
 *     responses:
 *       200:
 *         description: Maintenance schedules retrieved successfully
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
 *                       deviceId:
 *                         type: string
 *                       type:
 *                         type: string
 *                         enum: [preventive, corrective, predictive]
 *                       status:
 *                         type: string
 *                         enum: [scheduled, in_progress, completed, overdue]
 *                       scheduledDate:
 *                         type: string
 *                         format: date-time
 *                       description:
 *                         type: string
 *                       priority:
 *                         type: string
 *                         enum: [low, medium, high, critical]
 *                       assignedTo:
 *                         type: string
 *                       estimatedDuration:
 *                         type: integer
 *                         description: Duration in minutes
 *                       parts:
 *                         type: array
 *                         items:
 *                           type: string
 *                         description: Required parts/materials
 *       500:
 *         description: Internal server error
 */
router.get('/maintenance-schedules', [
  authMiddleware,
  iotRateLimit,
  query('status').optional().isIn(['scheduled', 'in_progress', 'completed', 'overdue']),
  query('type').optional().isIn(['preventive', 'corrective', 'predictive']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 50 }).toInt()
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

    await iotController.getMaintenanceSchedules(req, res);
  } catch (error) {
    next(error);
  }
});

export default router;
