import { Request, Response, NextFunction } from 'express';
import { Incident, IIncident } from '../models/Incident';
import { Intersection } from '../models/Intersection';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { publishToKafka } from '../services/kafkaService';
import { sendNotification } from '../services/notificationService';
import { cacheGet, cacheSet, cacheDelete } from '../services/cacheService';
import logger from '../utils/logger';

export const getIncidents = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    status,
    severity,
    incidentType,
    zone,
    intersectionId,
    limit = 50,
    offset = 0,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  const query: any = {};

  if (status) query.status = status;
  if (severity) query.severity = severity;
  if (incidentType) query.incidentType = incidentType;
  if (zone) query['metadata.zone'] = zone;
  if (intersectionId) query['location.intersectionId'] = intersectionId;

  const sortOptions: any = {};
  sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

  // Try cache first
  const cacheKey = `incidents:${JSON.stringify(query)}:${sortBy}:${sortOrder}:${limit}:${offset}`;
  const cachedData = await cacheGet(cacheKey);
  if (cachedData) {
    return res.json({
      success: true,
      data: cachedData,
      cached: true
    });
  }

  const incidents = await Incident.find(query)
    .sort(sortOptions)
    .limit(parseInt(limit as string))
    .skip(parseInt(offset as string))
    .populate('location.intersectionId', 'name location');

  const total = await Incident.countDocuments(query);

  const result = {
    incidents,
    pagination: {
      total,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      hasMore: (parseInt(offset as string) + parseInt(limit as string)) < total
    }
  };

  // Cache for 5 minutes
  await cacheSet(cacheKey, result, 300);

  res.json({
    success: true,
    data: result,
    cached: false
  });
});

export const getIncidentById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const incident = await Incident.findById(id)
    .populate('location.intersectionId', 'name location')
    .populate('response.assignedTo', 'firstName lastName email')
    .populate('reporting.reportedBy', 'firstName lastName email');

  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  res.json({
    success: true,
    data: incident
  });
});

export const createIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const incidentData = req.body;

  // Validate intersection exists if provided
  if (incidentData.location?.intersectionId) {
    const intersection = await Intersection.findById(incidentData.location.intersectionId);
    if (!intersection) {
      return res.status(404).json({
        success: false,
        message: 'Intersection not found',
        code: 'INTERSECTION_NOT_FOUND'
      });
    }
  }

  // Set reporting information
  incidentData.reporting = {
    ...incidentData.reporting,
    reportedBy: req.user?.id || 'system',
    source: req.user ? 'operator' : 'system'
  };

  // Calculate priority
  const priority = calculateIncidentPriority(incidentData);
  incidentData.metadata = {
    ...incidentData.metadata,
    priority,
    category: getIncidentCategory(incidentData.incidentType)
  };

  const incident = new Incident(incidentData);
  await incident.save();

  // Publish to Kafka for real-time updates
  await publishToKafka('incidents', {
    type: 'incident_created',
    incidentId: incident._id,
    incidentType: incident.incidentType,
    severity: incident.severity,
    location: incident.location,
    priority: incident.metadata.priority
  });

  // Send notifications for high-priority incidents
  if (incident.severity === 'critical' || incident.metadata.priority >= 80) {
    await sendNotification({
      type: 'incident_alert',
      title: `High Priority Incident: ${incident.title}`,
      message: incident.description,
      recipients: ['operators', 'emergency_services'],
      data: {
        incidentId: incident._id,
        severity: incident.severity,
        location: incident.location
      }
    });
  }

  // Clear related caches
  await cacheDelete('incidents:*');

  logger.info(`Incident created: ${incident.title} (${incident.severity})`);

  res.status(201).json({
    success: true,
    message: 'Incident created successfully',
    data: incident
  });
});

export const updateIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  const incident = await Incident.findById(id);
  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  // Update metadata
  updates.metadata = {
    ...incident.metadata,
    ...updates.metadata,
    updatedBy: req.user?.id
  };

  const updatedIncident = await Incident.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true
  })
  .populate('location.intersectionId', 'name location')
  .populate('response.assignedTo', 'firstName lastName email');

  // Publish updates
  await publishToKafka('incidents', {
    type: 'incident_updated',
    incidentId: id,
    updates,
    newStatus: updatedIncident?.status
  });

  // Send notifications for status changes
  if (updates.status && updates.status !== incident.status) {
    await sendNotification({
      type: 'incident_status_update',
      title: `Incident Status Updated: ${updatedIncident?.title}`,
      message: `Status changed from ${incident.status} to ${updates.status}`,
      recipients: ['assigned_operators', 'citizens_nearby'],
      data: {
        incidentId: id,
        oldStatus: incident.status,
        newStatus: updates.status
      }
    });
  }

  // Clear caches
  await cacheDelete('incidents:*');

  logger.info(`Incident ${id} updated by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Incident updated successfully',
    data: updatedIncident
  });
});

export const resolveIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { resolution, effectiveness = 'good' } = req.body;

  const incident = await Incident.findById(id);
  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  incident.resolve(resolution, req.user?.id || 'system');
  incident.resolution.effectiveness = effectiveness;
  await incident.save();

  // Publish resolution
  await publishToKafka('incidents', {
    type: 'incident_resolved',
    incidentId: id,
    resolution,
    resolvedBy: req.user?.id,
    resolutionTime: incident.response.resolutionTime
  });

  // Send resolution notification
  await sendNotification({
    type: 'incident_resolved',
    title: `Incident Resolved: ${incident.title}`,
    message: resolution,
    recipients: ['citizens_nearby', 'reporting_user'],
    data: {
      incidentId: id,
      resolution,
      resolutionTime: incident.response.resolutionTime
    }
  });

  // Clear caches
  await cacheDelete('incidents:*');

  logger.info(`Incident ${id} resolved by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Incident resolved successfully',
    data: incident
  });
});

export const addIncidentUpdate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { update, isPublic = true } = req.body;

  const incident = await Incident.findById(id);
  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  incident.addUpdate(update, req.user?.id || 'system', isPublic);
  await incident.save();

  // Publish update
  await publishToKafka('incidents', {
    type: 'incident_update_added',
    incidentId: id,
    update,
    isPublic,
    updatedBy: req.user?.id
  });

  res.json({
    success: true,
    message: 'Update added successfully',
    data: incident.updates[incident.updates.length - 1]
  });
});

export const assignIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { userIds } = req.body;

  const incident = await Incident.findById(id);
  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  incident.assignTo(userIds);
  await incident.save();

  // Send assignment notifications
  await sendNotification({
    type: 'incident_assigned',
    title: `Incident Assigned: ${incident.title}`,
    message: `You have been assigned to handle this incident`,
    recipients: userIds,
    data: {
      incidentId: id,
      incident: incident
    }
  });

  res.json({
    success: true,
    message: 'Incident assigned successfully',
    data: incident
  });
});

export const getActiveIncidents = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const incidents = await Incident.getActiveIncidents()
    .populate('location.intersectionId', 'name location')
    .sort({ 'metadata.priority': -1 });

  res.json({
    success: true,
    data: incidents,
    count: incidents.length
  });
});

export const getIncidentsByLocation = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { lng, lat, radius = 1000 } = req.query;

  if (!lng || !lat) {
    return res.status(400).json({
      success: false,
      message: 'Longitude and latitude are required',
      code: 'MISSING_COORDINATES'
    });
  }

  const incidents = await Incident.findIncidentsByLocation(
    parseFloat(lng as string),
    parseFloat(lat as string),
    parseFloat(radius as string)
  );

  res.json({
    success: true,
    data: incidents,
    center: {
      longitude: parseFloat(lng as string),
      latitude: parseFloat(lat as string)
    },
    radius: parseFloat(radius as string)
  });
});

export const getIncidentStatistics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate && endDate) {
    dateFilter['reporting.reportedAt'] = {
      $gte: new Date(startDate as string),
      $lte: new Date(endDate as string)
    };
  }

  const stats = await Incident.getIncidentStatistics(
    new Date(startDate as string || Date.now() - 30 * 24 * 60 * 60 * 1000),
    new Date(endDate as string || Date.now())
  );

  res.json({
    success: true,
    data: stats
  });
});

export const getIncidentsByZone = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { zone } = req.params;
  const { status } = req.query;

  const incidents = await Incident.findIncidentsByZone(zone, status as string);

  res.json({
    success: true,
    data: incidents,
    zone,
    count: incidents.length
  });
});

export const escalateIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { escalatedTo, reason } = req.body;

  const incident = await Incident.findById(id);
  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  incident.escalate(escalatedTo, reason);
  await incident.save();

  // Send escalation notifications
  await sendNotification({
    type: 'incident_escalated',
    title: `Incident Escalated: ${incident.title}`,
    message: `Incident has been escalated to ${escalatedTo}. Reason: ${reason}`,
    recipients: ['higher_authority', 'emergency_services'],
    data: {
      incidentId: id,
      escalatedTo,
      reason
    }
  });

  res.json({
    success: true,
    message: 'Incident escalated successfully',
    data: incident
  });
});

export const deleteIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const incident = await Incident.findByIdAndDelete(id);

  if (!incident) {
    return res.status(404).json({
      success: false,
      message: 'Incident not found',
      code: 'INCIDENT_NOT_FOUND'
    });
  }

  // Publish deletion
  await publishToKafka('incidents', {
    type: 'incident_deleted',
    incidentId: id
  });

  // Clear caches
  await cacheDelete('incidents:*');

  logger.info(`Incident ${id} deleted by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Incident deleted successfully'
  });
});

export const bulkUpdateIncidents = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { incidentIds, updates } = req.body;

  if (!Array.isArray(incidentIds) || incidentIds.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Incident IDs array is required',
      code: 'INVALID_REQUEST'
    });
  }

  const result = await Incident.updateMany(
    { _id: { $in: incidentIds } },
    {
      ...updates,
      'metadata.updatedBy': req.user?.id,
      updatedAt: new Date()
    }
  );

  // Clear caches
  await cacheDelete('incidents:*');

  res.json({
    success: true,
    message: `Updated ${result.modifiedCount} incidents`,
    data: {
      matched: result.matchedCount,
      modified: result.modifiedCount
    }
  });
});

// Helper functions
function calculateIncidentPriority(incidentData: any): number {
  let priority = 0;

  // Severity weight (40%)
  const severityWeights = { 'low': 10, 'medium': 25, 'high': 40, 'critical': 50 };
  priority += severityWeights[incidentData.severity] * 0.4;

  // Incident type weight (30%)
  const typeWeights = {
    'accident': 45, 'emergency': 50, 'breakdown': 20, 'congestion': 15,
    'construction': 10, 'hazard': 35, 'weather': 25, 'utility': 30, 'event': 5
  };
  priority += typeWeights[incidentData.incidentType] * 0.3;

  // Impact weight (20%)
  const impactScore = Math.min(20,
    (incidentData.impact?.affectedLanes || 1) * 3 +
    (incidentData.impact?.estimatedDuration || 60) / 30 + // minutes to hours
    (incidentData.impact?.vehiclesAffected || 0) / 50
  );
  priority += impactScore * 0.2;

  // Location factor (10%) - intersections have higher priority
  if (incidentData.location?.intersectionId) {
    priority += 10 * 0.1;
  }

  return Math.min(100, Math.round(priority));
}

function getIncidentCategory(incidentType: string): string {
  const categories = {
    'accident': 'safety',
    'emergency': 'safety',
    'breakdown': 'infrastructure',
    'congestion': 'traffic',
    'construction': 'infrastructure',
    'hazard': 'safety',
    'weather': 'environmental',
    'utility': 'infrastructure',
    'event': 'public_service'
  };

  return categories[incidentType as keyof typeof categories] || 'traffic';
}
