import { Request, Response, NextFunction } from 'express';
import { Analytics, IAnalytics } from '../models/Analytics';
import { TrafficData } from '../models/TrafficData';
import { Prediction } from '../models/Prediction';
import { Incident } from '../models/Incident';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { generateAnalyticsReport } from '../services/analyticsEngine';
import { cacheGet, cacheSet } from '../services/cacheService';
import logger from '../utils/logger';

export const getAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    type,
    scope,
    entityId,
    startDate,
    endDate,
    limit = 20,
    offset = 0
  } = req.query;

  const query: any = { status: 'completed' };

  if (type) query.type = type;
  if (scope) query.scope = scope;
  if (entityId) query.entityId = entityId;
  if (startDate && endDate) {
    query['period.startDate'] = { $gte: new Date(startDate as string) };
    query['period.endDate'] = { $lte: new Date(endDate as string) };
  }

  const analytics = await Analytics.find(query)
    .sort({ 'period.startDate': -1 })
    .limit(parseInt(limit as string))
    .skip(parseInt(offset as string));

  const total = await Analytics.countDocuments(query);

  res.json({
    success: true,
    data: analytics,
    pagination: {
      total,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      hasMore: (parseInt(offset as string) + parseInt(limit as string)) < total
    }
  });
});

export const getAnalyticsById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const analytics = await Analytics.findById(id);

  if (!analytics) {
    return res.status(404).json({
      success: false,
      message: 'Analytics report not found',
      code: 'ANALYTICS_NOT_FOUND'
    });
  }

  res.json({
    success: true,
    data: analytics
  });
});

export const createAnalyticsReport = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    type,
    scope,
    entityId,
    startDate,
    endDate,
    granularity = 'hour'
  } = req.body;

  // Create analytics record with pending status
  const analytics = new Analytics({
    type,
    scope,
    entityId,
    period: {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      granularity
    },
    status: 'processing',
    metadata: {
      generatedBy: req.user?.id || 'system',
      generationTime: 0,
      dataSources: ['traffic_data', 'predictions', 'incidents'],
      quality: 0,
      version: '1.0.0'
    }
  });

  await analytics.save();

  // Start async report generation
  generateAnalyticsReportAsync(analytics._id.toString(), {
    type,
    scope,
    entityId,
    startDate,
    endDate,
    granularity
  });

  logger.info(`Analytics report generation started: ${type} for ${scope}`);

  res.status(201).json({
    success: true,
    message: 'Analytics report generation started',
    data: analytics
  });
});

export const generateAnalyticsReportAsync = async (analyticsId: string, params: any) => {
  try {
    const startTime = Date.now();

    // Generate analytics based on type and scope
    const reportData = await generateAnalyticsReport(params);

    const endTime = Date.now();
    const generationTime = endTime - startTime;

    // Update analytics record
    const analytics = await Analytics.findById(analyticsId);
    if (!analytics) {
      logger.error(`Analytics ${analyticsId} not found for update`);
      return;
    }

    analytics.metrics = reportData.metrics;
    analytics.trends = reportData.trends || [];
    analytics.insights = reportData.insights || [];
    analytics.comparisons = reportData.comparisons || {};
    analytics.metadata.generationTime = generationTime;
    analytics.metadata.quality = reportData.quality || 90;
    analytics.status = 'completed';

    // Add visualizations if available
    if (reportData.visualizations) {
      analytics.visualizations = reportData.visualizations;
    }

    // Add alerts if any thresholds are exceeded
    if (reportData.alerts) {
      analytics.alerts = reportData.alerts;
    }

    await analytics.save();

    logger.info(`Analytics report ${analyticsId} completed successfully`);

  } catch (error) {
    logger.error(`Analytics report generation failed for ${analyticsId}:`, error);

    // Update analytics with error status
    await Analytics.findByIdAndUpdate(analyticsId, {
      status: 'failed',
      error: error.message
    });
  }
};

export const getTrafficAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId, startDate, endDate, metrics } = req.query;

  const cacheKey = `traffic_analytics:${intersectionId}:${startDate}:${endDate}:${metrics}`;
  const cachedData = await cacheGet(cacheKey);

  if (cachedData) {
    return res.json({
      success: true,
      data: cachedData,
      cached: true
    });
  }

  // Aggregate traffic data
  const pipeline = [
    {
      $match: {
        intersectionId: intersectionId as string,
        timestamp: {
          $gte: new Date(startDate as string),
          $lte: new Date(endDate as string)
        }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: '%Y-%m-%d %H:00:00',
            date: '$timestamp'
          }
        },
        vehicleCount: { $avg: '$vehicleCount' },
        averageSpeed: { $avg: '$averageSpeed' },
        congestionCount: {
          $sum: {
            $cond: [{ $in: ['$congestionLevel', ['high', 'severe']] }, 1, 0]
          }
        },
        totalRecords: { $sum: 1 }
      }
    },
    {
      $sort: { '_id': 1 }
    }
  ];

  const trafficAnalytics = await TrafficData.aggregate(pipeline);

  const result = {
    intersectionId,
    period: { startDate, endDate },
    data: trafficAnalytics,
    summary: {
      totalRecords: trafficAnalytics.reduce((sum, item) => sum + item.totalRecords, 0),
      averageVehicleCount: trafficAnalytics.reduce((sum, item) => sum + item.vehicleCount, 0) / trafficAnalytics.length,
      averageSpeed: trafficAnalytics.reduce((sum, item) => sum + item.averageSpeed, 0) / trafficAnalytics.length,
      congestionIncidents: trafficAnalytics.reduce((sum, item) => sum + item.congestionCount, 0)
    }
  };

  await cacheSet(cacheKey, result, 1800); // Cache for 30 minutes

  res.json({
    success: true,
    data: result,
    cached: false
  });
});

export const getPredictionAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId, startDate, endDate } = req.query;

  const cacheKey = `prediction_analytics:${intersectionId}:${startDate}:${endDate}`;
  const cachedData = await cacheGet(cacheKey);

  if (cachedData) {
    return res.json({
      success: true,
      data: cachedData,
      cached: true
    });
  }

  const analytics = await Prediction.getAverageAccuracy(
    intersectionId as string,
    undefined,
    Math.ceil((new Date(endDate as string).getTime() - new Date(startDate as string).getTime()) / (1000 * 60 * 60 * 24))
  );

  const trends = await Prediction.getPredictionTrends(intersectionId as string);

  const result = {
    intersectionId,
    period: { startDate, endDate },
    accuracy: analytics[0] || {
      averageAccuracy: 0,
      totalPredictions: 0
    },
    trends
  };

  await cacheSet(cacheKey, result, 1800);

  res.json({
    success: true,
    data: result,
    cached: false
  });
});

export const getIncidentAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate, zone } = req.query;

  const stats = await Incident.getIncidentStatistics(
    new Date(startDate as string),
    new Date(endDate as string)
  );

  res.json({
    success: true,
    data: stats,
    period: { startDate, endDate },
    zone: zone || 'all'
  });
});

export const getSystemPerformanceAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const performance = await Analytics.getPerformanceMetrics(
    new Date(startDate as string),
    new Date(endDate as string)
  );

  res.json({
    success: true,
    data: performance[0] || {
      averageUptime: 0,
      averageResponseTime: 0,
      averageErrorRate: 0,
      averageDataQuality: 0,
      totalAnalyticsGenerated: 0
    },
    period: { startDate, endDate }
  });
});

export const getAnalyticsSummary = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate, groupBy = 'type' } = req.query;

  const summary = await Analytics.getAnalyticsSummary(
    new Date(startDate as string),
    new Date(endDate as string),
    groupBy as string
  );

  res.json({
    success: true,
    data: summary,
    groupBy,
    period: { startDate, endDate }
  });
});

export const getRealtimeAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;

  // Get current traffic conditions
  const currentTraffic = await TrafficData.findOne({
    intersectionId,
    timestamp: {
      $gte: new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
    }
  }).sort({ timestamp: -1 });

  // Get active incidents
  const activeIncidents = await Incident.countDocuments({
    'location.intersectionId': intersectionId,
    status: { $in: ['reported', 'confirmed', 'responding'] }
  });

  // Get latest prediction
  const latestPrediction = await Prediction.findOne({
    intersectionId,
    status: 'completed',
    timestamp: { $gte: new Date() }
  }).sort({ createdAt: -1 });

  const analytics = {
    intersectionId,
    timestamp: new Date(),
    currentTraffic: currentTraffic ? {
      vehicleCount: currentTraffic.vehicleCount,
      averageSpeed: currentTraffic.averageSpeed,
      congestionLevel: currentTraffic.congestionLevel,
      lastUpdated: currentTraffic.timestamp
    } : null,
    activeIncidents,
    latestPrediction: latestPrediction ? {
      type: latestPrediction.predictionType,
      predictedValue: latestPrediction.predictedValue,
      confidence: latestPrediction.confidence,
      horizon: latestPrediction.predictionHorizon
    } : null,
    health: {
      trafficDataFresh: currentTraffic ? (Date.now() - currentTraffic.timestamp.getTime()) < 10 * 60 * 1000 : false,
      predictionsAvailable: !!latestPrediction,
      incidentLoad: activeIncidents > 5 ? 'high' : activeIncidents > 2 ? 'medium' : 'low'
    }
  };

  res.json({
    success: true,
    data: analytics
  });
});

export const exportAnalyticsReport = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { format = 'json' } = req.query;

  const analytics = await Analytics.findById(id);

  if (!analytics) {
    return res.status(404).json({
      success: false,
      message: 'Analytics report not found',
      code: 'ANALYTICS_NOT_FOUND'
    });
  }

  if (analytics.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Analytics report is not ready for export',
      code: 'REPORT_NOT_READY'
    });
  }

  if (format === 'csv') {
    // Convert metrics to CSV
    const metricsData = Object.entries(analytics.metrics || {}).map(([key, value]) => ({
      metric: key,
      value: value as number
    }));

    const csvHeaders = 'metric,value\n';
    const csvRows = metricsData.map(row => `${row.metric},${row.value}`).join('\n');
    const csvContent = csvHeaders + csvRows;

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="analytics_${id}.csv"`);
    res.send(csvContent);
  } else {
    // JSON export
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="analytics_${id}.json"`);
    res.json({
      success: true,
      data: analytics,
      exportedAt: new Date().toISOString()
    });
  }

  logger.info(`Analytics report ${id} exported by user ${req.user?.email}`);
});

export const deleteAnalyticsReport = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const analytics = await Analytics.findByIdAndDelete(id);

  if (!analytics) {
    return res.status(404).json({
      success: false,
      message: 'Analytics report not found',
      code: 'ANALYTICS_NOT_FOUND'
    });
  }

  logger.info(`Analytics report ${id} deleted by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Analytics report deleted successfully'
  });
});

export const getAnalyticsDashboard = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { scope = 'city', entityId } = req.query;

  // Get various analytics for dashboard
  const dashboardData = {
    summary: {
      totalIntersections: await TrafficData.distinct('intersectionId').then(ids => ids.length),
      activeIncidents: await Incident.countDocuments({ status: { $in: ['reported', 'confirmed', 'responding'] } }),
      averagePredictionAccuracy: await Prediction.aggregate([
        { $match: { status: 'validated' } },
        { $group: { _id: null, avgAccuracy: { $avg: '$accuracy' } } }
      ]).then(result => result[0]?.avgAccuracy || 0),
      systemUptime: 98.5 // This would come from monitoring system
    },
    recentActivity: {
      incidents: await Incident.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('title severity status createdAt'),
      predictions: await Prediction.find({ status: 'completed' })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('predictionType predictedValue confidence createdAt')
    },
    performance: {
      trafficEfficiency: 87.3,
      predictionAccuracy: 84.6,
      incidentResponseTime: 12.5, // minutes
      systemReliability: 99.2
    },
    alerts: await Analytics.find({
      'alerts.0': { $exists: true },
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('alerts title createdAt')
  };

  res.json({
    success: true,
    data: dashboardData,
    scope,
    entityId,
    generatedAt: new Date()
  });
});

export const acknowledgeAnalyticsAlert = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { alertIndex } = req.body;

  const analytics = await Analytics.findById(id);

  if (!analytics) {
    return res.status(404).json({
      success: false,
      message: 'Analytics report not found',
      code: 'ANALYTICS_NOT_FOUND'
    });
  }

  analytics.acknowledgeAlert(alertIndex, req.user?.id || 'system');
  await analytics.save();

  res.json({
    success: true,
    message: 'Alert acknowledged successfully'
  });
});
