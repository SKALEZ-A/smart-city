import { Request, Response, NextFunction } from 'express';
import { TrafficData, ITrafficData } from '../models/TrafficData';
import { Intersection } from '../models/Intersection';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { TrafficDataPostgres, TrafficDataInflux } from '../models/TrafficData';
import logger from '../utils/logger';
import { publishToKafka } from '../services/kafkaService';
import { cacheGet, cacheSet, cacheDelete } from '../services/cacheService';

export const getTrafficData = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    intersectionId,
    startDate,
    endDate,
    limit = 100,
    offset = 0,
    realtime = false
  } = req.query;

  let query: any = {};

  if (intersectionId) {
    query.intersectionId = intersectionId;
  }

  if (startDate && endDate) {
    query.timestamp = {
      $gte: new Date(startDate as string),
      $lte: new Date(endDate as string)
    };
  }

  // Try cache first for non-realtime data
  const cacheKey = `traffic:${JSON.stringify(query)}:${limit}:${offset}`;
  if (!realtime) {
    const cachedData = await cacheGet(cacheKey);
    if (cachedData) {
      return res.json({
        success: true,
        data: cachedData,
        cached: true
      });
    }
  }

  let trafficData;

  if (realtime) {
    // Get from PostgreSQL for recent data
    trafficData = await TrafficDataPostgres.getTrafficDataByIntersection(
      intersectionId as string,
      24 // Last 24 hours
    );
  } else {
    // Get from MongoDB for historical data
    trafficData = await TrafficData.find(query)
      .sort({ timestamp: -1 })
      .limit(parseInt(limit as string))
      .skip(parseInt(offset as string))
      .populate('intersectionId', 'name location');
  }

  // Cache the result for 5 minutes
  if (!realtime) {
    await cacheSet(cacheKey, trafficData, 300);
  }

  res.json({
    success: true,
    data: trafficData,
    cached: false,
    count: trafficData.length
  });
});

export const getTrafficDataByIntersection = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { hours = 24, realtime = false } = req.query;

  // Verify intersection exists
  const intersection = await Intersection.findById(intersectionId);
  if (!intersection) {
    return res.status(404).json({
      success: false,
      message: 'Intersection not found',
      code: 'INTERSECTION_NOT_FOUND'
    });
  }

  let trafficData;

  if (realtime) {
    // Get from PostgreSQL
    trafficData = await TrafficDataPostgres.getTrafficDataByIntersection(
      intersectionId,
      parseInt(hours as string)
    );
  } else {
    // Get from MongoDB with cache
    const cacheKey = `traffic:intersection:${intersectionId}:${hours}`;
    trafficData = await cacheGet(cacheKey);

    if (!trafficData) {
      trafficData = await TrafficData.find({
        intersectionId,
        timestamp: {
          $gte: new Date(Date.now() - parseInt(hours as string) * 60 * 60 * 1000)
        }
      })
      .sort({ timestamp: -1 })
      .populate('intersectionId', 'name location');

      await cacheSet(cacheKey, trafficData, 300); // Cache for 5 minutes
    }
  }

  res.json({
    success: true,
    data: {
      intersection: {
        id: intersection._id,
        name: intersection.name,
        location: intersection.location
      },
      trafficData,
      count: trafficData.length
    }
  });
});

export const createTrafficData = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const trafficData = req.body;

  // Validate intersection exists
  const intersection = await Intersection.findById(trafficData.intersectionId);
  if (!intersection) {
    return res.status(404).json({
      success: false,
      message: 'Intersection not found',
      code: 'INTERSECTION_NOT_FOUND'
    });
  }

  // Create traffic data record
  const newTrafficData = new TrafficData({
    ...trafficData,
    metadata: {
      dataSource: 'api',
      processingTime: 0,
      dataQuality: 95,
      ...trafficData.metadata
    }
  });

  await newTrafficData.save();

  // Store in PostgreSQL for real-time queries
  await TrafficDataPostgres.insertTrafficData(newTrafficData);

  // Store in InfluxDB for time-series analytics
  await TrafficDataInflux.writeTrafficMetrics(newTrafficData);

  // Publish to Kafka for real-time processing
  await publishToKafka('traffic-data', {
    type: 'traffic_data_created',
    data: newTrafficData
  });

  // Clear related caches
  await cacheDelete(`traffic:intersection:${trafficData.intersectionId}:*`);

  logger.info(`Traffic data created for intersection ${trafficData.intersectionId}`);

  res.status(201).json({
    success: true,
    message: 'Traffic data created successfully',
    data: newTrafficData
  });
});

export const updateTrafficData = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  const trafficData = await TrafficData.findByIdAndUpdate(
    id,
    {
      ...updates,
      'metadata.updatedBy': req.user?.id
    },
    { new: true, runValidators: true }
  );

  if (!trafficData) {
    return res.status(404).json({
      success: false,
      message: 'Traffic data not found',
      code: 'TRAFFIC_DATA_NOT_FOUND'
    });
  }

  // Update in PostgreSQL
  await TrafficDataPostgres.insertTrafficData(trafficData);

  // Clear caches
  await cacheDelete(`traffic:intersection:${trafficData.intersectionId}:*`);

  logger.info(`Traffic data ${id} updated`);

  res.json({
    success: true,
    message: 'Traffic data updated successfully',
    data: trafficData
  });
});

export const deleteTrafficData = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const trafficData = await TrafficData.findByIdAndDelete(id);

  if (!trafficData) {
    return res.status(404).json({
      success: false,
      message: 'Traffic data not found',
      code: 'TRAFFIC_DATA_NOT_FOUND'
    });
  }

  // Clear caches
  await cacheDelete(`traffic:intersection:${trafficData.intersectionId}:*`);

  logger.info(`Traffic data ${id} deleted`);

  res.json({
    success: true,
    message: 'Traffic data deleted successfully'
  });
});

export const getTrafficStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { timeRange = '1 hour', intersectionId } = req.query;

  let stats;

  if (intersectionId) {
    // Get stats for specific intersection
    stats = await TrafficDataPostgres.getCongestionStats(timeRange as string);
    stats = stats.filter(stat => stat.intersection_id === intersectionId);
  } else {
    // Get stats for all intersections
    stats = await TrafficDataPostgres.getCongestionStats(timeRange as string);
  }

  res.json({
    success: true,
    data: stats,
    timeRange
  });
});

export const getCongestionHeatmap = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { hours = 1 } = req.query;

  const heatmap = await TrafficDataInflux.getCongestionHeatmap(parseInt(hours as string));

  res.json({
    success: true,
    data: heatmap,
    hours: parseInt(hours as string)
  });
});

export const getTrafficTrends = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { days = 7 } = req.query;

  // Verify intersection exists
  const intersection = await Intersection.findById(intersectionId);
  if (!intersection) {
    return res.status(404).json({
      success: false,
      message: 'Intersection not found',
      code: 'INTERSECTION_NOT_FOUND'
    });
  }

  const trends = await TrafficDataPostgres.getTrafficTrends(intersectionId, parseInt(days as string));

  res.json({
    success: true,
    data: {
      intersection: {
        id: intersection._id,
        name: intersection.name
      },
      trends,
      period: `${days} days`
    }
  });
});

export const detectAnomalies = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;

  // Verify intersection exists
  const intersection = await Intersection.findById(intersectionId);
  if (!intersection) {
    return res.status(404).json({
      success: false,
      message: 'Intersection not found',
      code: 'INTERSECTION_NOT_FOUND'
    });
  }

  const anomalies = await TrafficDataPostgres.detectAnomalies(intersectionId);

  // Categorize anomalies by severity
  const categorizedAnomalies = {
    high: anomalies.filter(a => a.anomaly_type === 'speed_anomaly' || a.anomaly_type === 'vehicle_count_anomaly'),
    medium: anomalies.filter(a => a.anomaly_type === 'queue_anomaly'),
    low: anomalies.filter(a => a.anomaly_type === 'minor_anomaly')
  };

  res.json({
    success: true,
    data: {
      intersection: {
        id: intersection._id,
        name: intersection.name
      },
      anomalies: categorizedAnomalies,
      totalAnomalies: anomalies.length,
      timestamp: new Date()
    }
  });
});

export const getRealtimeTraffic = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;

  // Get latest traffic data from PostgreSQL
  const latestData = await TrafficDataPostgres.getTrafficDataByIntersection(intersectionId, 1);

  if (latestData.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'No recent traffic data available',
      code: 'NO_DATA'
    });
  }

  const currentData = latestData[0];

  // Calculate traffic status
  let status = 'normal';
  let recommendations = [];

  if (currentData.congestion_level === 'severe') {
    status = 'critical';
    recommendations = [
      'Consider diverting traffic to alternative routes',
      'Emergency vehicle priority may be needed',
      'Monitor for potential accidents'
    ];
  } else if (currentData.congestion_level === 'high') {
    status = 'congested';
    recommendations = [
      'Traffic signal optimization recommended',
      'Consider peak hour restrictions',
      'Monitor traffic flow closely'
    ];
  } else if (currentData.congestion_level === 'medium') {
    status = 'moderate';
    recommendations = [
      'Monitor traffic conditions',
      'Consider minor signal adjustments'
    ];
  }

  res.json({
    success: true,
    data: {
      intersectionId,
      currentData,
      status,
      recommendations,
      lastUpdated: currentData.timestamp,
      dataAge: Math.floor((Date.now() - new Date(currentData.timestamp).getTime()) / 1000) // seconds ago
    }
  });
});

export const getTrafficPredictions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { hours = 1 } = req.query;

  // Get predictions from AI service
  // This would integrate with the prediction service
  const predictions = await TrafficData.find({
    intersectionId,
    'predictiveData.predictedCongestion': { $exists: true },
    timestamp: {
      $gte: new Date(Date.now() - parseInt(hours as string) * 60 * 60 * 1000)
    }
  })
  .sort({ timestamp: -1 })
  .select('timestamp predictiveData')
  .limit(10);

  res.json({
    success: true,
    data: predictions,
    predictionHorizon: `${hours} hours`
  });
});

export const getTrafficAlerts = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;

  // Get recent alerts from traffic data
  const alerts = await TrafficData.find({
    intersectionId,
    $or: [
      { congestionLevel: { $in: ['high', 'severe'] } },
      { incidentDetected: true }
    ],
    timestamp: {
      $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
    }
  })
  .sort({ timestamp: -1 })
  .select('timestamp congestionLevel incidentDetected incidentType queueLength')
  .limit(20);

  // Categorize alerts
  const criticalAlerts = alerts.filter(a => a.congestionLevel === 'severe' || (a.incidentDetected && a.incidentType === 'accident'));
  const warningAlerts = alerts.filter(a => a.congestionLevel === 'high' || a.incidentDetected);

  res.json({
    success: true,
    data: {
      alerts,
      criticalCount: criticalAlerts.length,
      warningCount: warningAlerts.length,
      totalCount: alerts.length
    }
  });
});

export const exportTrafficData = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId, startDate, endDate, format = 'json' } = req.query;

  const query: any = {};

  if (intersectionId) query.intersectionId = intersectionId;
  if (startDate && endDate) {
    query.timestamp = {
      $gte: new Date(startDate as string),
      $lte: new Date(endDate as string)
    };
  }

  const trafficData = await TrafficData.find(query)
    .sort({ timestamp: 1 })
    .populate('intersectionId', 'name location');

  if (format === 'csv') {
    // Convert to CSV format
    const csvData = trafficData.map(data => ({
      intersection_id: data.intersectionId,
      timestamp: data.timestamp.toISOString(),
      vehicle_count: data.vehicleCount,
      average_speed: data.averageSpeed,
      congestion_level: data.congestionLevel,
      queue_length: data.queueLength,
      travel_time: data.travelTime,
      weather_condition: data.weatherCondition,
      temperature: data.temperature,
      incident_detected: data.incidentDetected
    }));

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="traffic_data.csv"');

    // Simple CSV generation (in production, use a proper CSV library)
    const csvHeaders = Object.keys(csvData[0] || {}).join(',');
    const csvRows = csvData.map(row => Object.values(row).join(','));
    const csvContent = [csvHeaders, ...csvRows].join('\n');

    res.send(csvContent);
  } else {
    // JSON format
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="traffic_data.json"');
    res.json({
      success: true,
      data: trafficData,
      count: trafficData.length,
      exportedAt: new Date().toISOString()
    });
  }

  logger.info(`Traffic data exported by user ${req.user?.email}`);
});