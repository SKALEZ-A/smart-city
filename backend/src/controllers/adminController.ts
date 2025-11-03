import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User';
import { IoTDevice } from '../models/IoTDevice';
import { Analytics } from '../models/Analytics';
import { Incident } from '../models/Incident';
import { TrafficData } from '../models/TrafficData';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { getSystemHealth, getSystemMetrics } from '../services/monitoringService';
import { backupDatabase, restoreDatabase } from '../services/backupService';
import { clearCache, getCacheStats } from '../services/cacheService';
import logger from '../utils/logger';

export const getSystemDashboard = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dashboardData = {
    overview: {
      totalUsers: await User.countDocuments(),
      activeUsers: await User.countDocuments({ status: 'active' }),
      totalDevices: await IoTDevice.countDocuments(),
      operationalDevices: await IoTDevice.countDocuments({ 'status.operational': true }),
      activeIncidents: await Incident.countDocuments({ status: { $in: ['reported', 'confirmed', 'responding'] } }),
      totalTrafficDataPoints: await TrafficData.countDocuments(),
      systemHealth: await getSystemHealth()
    },
    recentActivity: {
      newUsers: await User.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('firstName lastName email createdAt'),
      recentIncidents: await Incident.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title severity status createdAt'),
      deviceAlerts: await IoTDevice.find({
        'maintenance.alerts.0': { $exists: true },
        'status.operational': true
      })
      .sort({ 'maintenance.alerts.0.triggeredAt': -1 })
      .limit(5)
      .select('deviceId type location maintenance.alerts')
    },
    performance: await getSystemMetrics(),
    alerts: await getSystemAlerts()
  };

  res.json({
    success: true,
    data: dashboardData,
    generatedAt: new Date()
  });
});

export const getUserManagement = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { page = 1, limit = 20, role, status, search } = req.query;

  const query: any = {};
  if (role) query.role = role;
  if (status) query.status = status;
  if (search) {
    query.$or = [
      { firstName: new RegExp(search as string, 'i') },
      { lastName: new RegExp(search as string, 'i') },
      { email: new RegExp(search as string, 'i') }
    ];
  }

  const users = await User.find(query)
    .select('-password -authentication.refreshTokens')
    .sort({ createdAt: -1 })
    .limit(parseInt(limit as string))
    .skip((parseInt(page as string) - 1) * parseInt(limit as string));

  const total = await User.countDocuments(query);

  // Get user statistics
  const stats = await User.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
        active: {
          $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
        }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      users,
      statistics: stats,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    }
  });
});

export const updateUserRole = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { role, permissions } = req.body;

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  // Prevent self-demotion for super admins
  if (userId === req.user?.id && role !== 'super_admin' && user.role === 'super_admin') {
    return res.status(400).json({
      success: false,
      message: 'Cannot change your own super admin role',
      code: 'CANNOT_DEMOTE_SELF'
    });
  }

  user.role = role;
  if (permissions) {
    user.permissions = permissions;
  } else {
    // Reset to default permissions for the role
    const { USER_PERMISSIONS } = await import('../models/User');
    user.permissions = USER_PERMISSIONS[role as keyof typeof USER_PERMISSIONS];
  }

  await user.save();

  logger.info(`User ${user.email} role changed to ${role} by ${req.user?.email}`);

  res.json({
    success: true,
    message: 'User role updated successfully',
    data: {
      userId,
      role,
      permissions: user.permissions
    }
  });
});

export const suspendUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { reason, duration } = req.body;

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found',
      code: 'USER_NOT_FOUND'
    });
  }

  if (user.role === 'super_admin') {
    return res.status(400).json({
      success: false,
      message: 'Cannot suspend super admin users',
      code: 'CANNOT_SUSPEND_SUPER_ADMIN'
    });
  }

  user.status = 'suspended';
  user.metadata.notes = `Suspended by ${req.user?.email} on ${new Date().toISOString()}. Reason: ${reason}`;

  if (duration) {
    // Set automatic reactivation
    setTimeout(async () => {
      await User.findByIdAndUpdate(userId, { status: 'active' });
      logger.info(`User ${user.email} automatically reactivated after suspension`);
    }, duration * 60 * 60 * 1000); // Convert hours to milliseconds
  }

  await user.save();

  logger.info(`User ${user.email} suspended by ${req.user?.email}. Reason: ${reason}`);

  res.json({
    success: true,
    message: 'User suspended successfully',
    data: {
      userId,
      status: 'suspended',
      reason,
      duration
    }
  });
});

export const getIoTDeviceManagement = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { page = 1, limit = 20, type, status, zone } = req.query;

  const query: any = {};
  if (type) query.type = type;
  if (status) query['connectivity.connectionStatus'] = status;
  if (zone) query['location.zone'] = zone;

  const devices = await IoTDevice.find(query)
    .sort({ 'connectivity.lastConnected': -1 })
    .limit(parseInt(limit as string))
    .skip((parseInt(page as string) - 1) * parseInt(limit as string));

  const total = await IoTDevice.countDocuments(query);

  // Get device statistics
  const stats = await IoTDevice.aggregate([
    {
      $group: {
        _id: '$type',
        count: { $sum: 1 },
        operational: {
          $sum: { $cond: [{ $eq: ['$status.operational', true] }, 1, 0] }
        },
        online: {
          $sum: { $cond: [{ $eq: ['$connectivity.connectionStatus', 'online'] }, 1, 0] }
        }
      }
    }
  ]);

  res.json({
    success: true,
    data: {
      devices,
      statistics: stats,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    }
  });
});

export const getSystemHealth = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const health = await getSystemHealth();

  res.json({
    success: true,
    data: health,
    timestamp: new Date()
  });
});

export const getSystemLogs = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { level = 'error', limit = 100, startDate, endDate } = req.query;

  // This would integrate with a logging service like Winston or ELK stack
  // For now, return mock data
  const logs = [
    {
      timestamp: new Date(),
      level: 'error',
      message: 'Database connection timeout',
      service: 'traffic-service',
      details: { error: 'Connection timeout after 30s' }
    },
    {
      timestamp: new Date(Date.now() - 3600000),
      level: 'warn',
      message: 'High memory usage detected',
      service: 'analytics-service',
      details: { memoryUsage: '85%' }
    }
  ];

  res.json({
    success: true,
    data: logs.slice(0, parseInt(limit as string)),
    filters: { level, limit, startDate, endDate }
  });
});

export const backupSystem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { type = 'full', includeLogs = true } = req.body;

  try {
    const backupResult = await backupDatabase(type, includeLogs);

    logger.info(`System backup initiated by ${req.user?.email}: ${type}`);

    res.json({
      success: true,
      message: 'System backup initiated successfully',
      data: backupResult
    });
  } catch (error) {
    logger.error('System backup failed:', error);
    res.status(500).json({
      success: false,
      message: 'System backup failed',
      code: 'BACKUP_FAILED'
    });
  }
});

export const restoreSystem = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { backupId, confirm = false } = req.body;

  if (!confirm) {
    return res.status(400).json({
      success: false,
      message: 'System restore requires explicit confirmation',
      code: 'CONFIRMATION_REQUIRED'
    });
  }

  try {
    const restoreResult = await restoreDatabase(backupId);

    logger.warn(`System restore performed by ${req.user?.email} from backup ${backupId}`);

    res.json({
      success: true,
      message: 'System restore completed successfully',
      data: restoreResult
    });
  } catch (error) {
    logger.error('System restore failed:', error);
    res.status(500).json({
      success: false,
      message: 'System restore failed',
      code: 'RESTORE_FAILED'
    });
  }
});

export const clearSystemCache = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { pattern } = req.body;

  try {
    const result = await clearCache(pattern);

    logger.info(`Cache cleared by ${req.user?.email}: ${result.keysCleared} keys removed`);

    res.json({
      success: true,
      message: 'System cache cleared successfully',
      data: result
    });
  } catch (error) {
    logger.error('Cache clear failed:', error);
    res.status(500).json({
      success: false,
      message: 'Cache clear failed',
      code: 'CACHE_CLEAR_FAILED'
    });
  }
});

export const getCacheStatistics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const stats = await getCacheStats();

  res.json({
    success: true,
    data: stats
  });
});

export const getSystemConfiguration = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  // Get current system configuration
  const config = {
    database: {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      database: process.env.DB_NAME,
      ssl: process.env.DB_SSL === 'true'
    },
    redis: {
      host: process.env.REDIS_HOST,
      port: process.env.REDIS_PORT,
      password: process.env.REDIS_PASSWORD ? '[REDACTED]' : null
    },
    kafka: {
      brokers: process.env.KAFKA_BROKERS?.split(','),
      ssl: process.env.KAFKA_SSL === 'true'
    },
    ai: {
      modelPath: process.env.AI_MODEL_PATH,
      predictionEnabled: process.env.AI_PREDICTIONS_ENABLED === 'true',
      trainingEnabled: process.env.AI_TRAINING_ENABLED === 'true'
    },
    security: {
      jwtExpiration: process.env.JWT_EXPIRE,
      rateLimiting: process.env.RATE_LIMITING_ENABLED === 'true',
      corsOrigins: process.env.CORS_ORIGIN?.split(','),
      encryptionEnabled: process.env.ENCRYPTION_ENABLED === 'true'
    },
    monitoring: {
      metricsEnabled: process.env.METRICS_ENABLED === 'true',
      logLevel: process.env.LOG_LEVEL || 'info',
      alertsEnabled: process.env.ALERTS_ENABLED === 'true'
    }
  };

  res.json({
    success: true,
    data: config
  });
});

export const updateSystemConfiguration = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const updates = req.body;
  const { confirm = false } = req.body;

  if (!confirm) {
    return res.status(400).json({
      success: false,
      message: 'Configuration update requires explicit confirmation',
      code: 'CONFIRMATION_REQUIRED'
    });
  }

  // Validate configuration updates
  const allowedKeys = [
    'JWT_EXPIRE', 'RATE_LIMITING_ENABLED', 'CORS_ORIGIN',
    'AI_PREDICTIONS_ENABLED', 'AI_TRAINING_ENABLED',
    'METRICS_ENABLED', 'LOG_LEVEL', 'ALERTS_ENABLED'
  ];

  const invalidKeys = Object.keys(updates).filter(key => !allowedKeys.includes(key));
  if (invalidKeys.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid configuration keys',
      code: 'INVALID_CONFIG_KEYS',
      invalidKeys
    });
  }

  // Update environment variables (in production, this would update a config file)
  Object.entries(updates).forEach(([key, value]) => {
    process.env[key] = value as string;
  });

  logger.info(`System configuration updated by ${req.user?.email}:`, updates);

  res.json({
    success: true,
    message: 'System configuration updated successfully',
    data: updates
  });
});

export const getAnalyticsReports = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { type, status = 'completed', limit = 50 } = req.query;

  const query: any = { status };
  if (type) query.type = type;

  const reports = await Analytics.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit as string))
    .select('id type scope entityId status createdAt metadata');

  res.json({
    success: true,
    data: reports
  });
});

export const generateSystemReport = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { reportType, startDate, endDate, format = 'json' } = req.query;

  const report = await generateSystemReportData(reportType as string, startDate as string, endDate as string);

  if (format === 'csv') {
    // Convert to CSV format
    const csvData = Array.isArray(report.data) ? report.data : [report.data];
    const csvHeaders = Object.keys(csvData[0] || {}).join(',');
    const csvRows = csvData.map(row => Object.values(row).join(','));
    const csvContent = [csvHeaders, ...csvRows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="system_report_${reportType}.csv"`);
    res.send(csvContent);
  } else {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="system_report_${reportType}.json"`);
    res.json({
      success: true,
      data: report,
      generatedAt: new Date(),
      generatedBy: req.user?.email
    });
  }

  logger.info(`System report generated by ${req.user?.email}: ${reportType}`);
});

export const getSecurityAudit = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  // Get security-related data
  const audit = {
    failedLogins: await User.aggregate([
      { $match: { 'authentication.loginAttempts': { $gt: 0 } } },
      {
        $project: {
          email: 1,
          loginAttempts: '$authentication.loginAttempts',
          lastAttempt: '$authentication.lastLogin',
          lockUntil: '$authentication.lockUntil'
        }
      }
    ]),
    suspendedUsers: await User.countDocuments({ status: 'suspended' }),
    deviceVulnerabilities: await IoTDevice.countDocuments({
      'security.vulnerabilities.0': { $exists: true }
    }),
    activeIncidents: await Incident.countDocuments({
      status: { $in: ['reported', 'confirmed', 'responding'] },
      severity: 'critical'
    }),
    systemAlerts: await getSystemAlerts()
  };

  res.json({
    success: true,
    data: audit,
    period: { startDate, endDate }
  });
});

// Helper functions
async function getSystemAlerts(): Promise<any[]> {
  const alerts = [];

  // Check for offline devices
  const offlineDevices = await IoTDevice.countDocuments({
    'connectivity.connectionStatus': 'offline',
    'connectivity.lastConnected': { $lt: new Date(Date.now() - 30 * 60 * 1000) } // 30 minutes
  });

  if (offlineDevices > 0) {
    alerts.push({
      type: 'device_offline',
      severity: 'warning',
      message: `${offlineDevices} IoT devices are offline`,
      count: offlineDevices
    });
  }

  // Check for critical incidents
  const criticalIncidents = await Incident.countDocuments({
    status: { $in: ['reported', 'confirmed', 'responding'] },
    severity: 'critical'
  });

  if (criticalIncidents > 0) {
    alerts.push({
      type: 'critical_incidents',
      severity: 'error',
      message: `${criticalIncidents} critical incidents require attention`,
      count: criticalIncidents
    });
  }

  // Check system performance
  const metrics = await getSystemMetrics();
  if (metrics.memoryUsage > 90) {
    alerts.push({
      type: 'high_memory_usage',
      severity: 'warning',
      message: `High memory usage: ${metrics.memoryUsage}%`,
      value: metrics.memoryUsage
    });
  }

  return alerts;
}

async function generateSystemReportData(reportType: string, startDate: string, endDate: string) {
  const dateFilter = {
    $gte: new Date(startDate),
    $lte: new Date(endDate)
  };

  switch (reportType) {
    case 'user_activity':
      return {
        type: 'user_activity',
        data: await User.aggregate([
          { $match: { createdAt: dateFilter } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
              },
              registrations: { $sum: 1 },
              byRole: {
                $push: '$role'
              }
            }
          },
          { $sort: { '_id': 1 } }
        ])
      };

    case 'system_performance':
      return {
        type: 'system_performance',
        data: await Analytics.find({
          type: 'system',
          'period.startDate': dateFilter
        }).select('metrics createdAt')
      };

    case 'incident_summary':
      return {
        type: 'incident_summary',
        data: await Incident.aggregate([
          { $match: { createdAt: dateFilter } },
          {
            $group: {
              _id: '$incidentType',
              count: { $sum: 1 },
              bySeverity: {
                $push: '$severity'
              },
              averageResponseTime: { $avg: '$response.responseTime' }
            }
          }
        ])
      };

    default:
      return {
        type: 'general',
        data: {
          totalUsers: await User.countDocuments(),
          totalDevices: await IoTDevice.countDocuments(),
          totalIncidents: await Incident.countDocuments(),
          period: { startDate, endDate }
        }
      };
  }
}
