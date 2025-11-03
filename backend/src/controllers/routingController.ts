import { Request, Response, NextFunction } from 'express';
import { Route, IRoute } from '../models/Route';
import { Incident } from '../models/Incident';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { calculateOptimalRoute } from '../services/routingService';
import { getTrafficDataForRoute } from '../services/trafficService';
import { cacheGet, cacheSet, cacheDelete } from '../services/cacheService';
import logger from '../utils/logger';

export const getRoutes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    category,
    vehicleType,
    status = 'active',
    limit = 20,
    offset = 0,
    sortBy = 'optimization.efficiencyScore',
    sortOrder = 'desc'
  } = req.query;

  const query: any = { status };

  if (category) query['metadata.category'] = category;
  if (vehicleType) query['restrictions.vehicleType'] = vehicleType;

  const sortOptions: any = {};
  sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;

  const routes = await Route.find(query)
    .sort(sortOptions)
    .limit(parseInt(limit as string))
    .skip(parseInt(offset as string));

  const total = await Route.countDocuments(query);

  res.json({
    success: true,
    data: routes,
    pagination: {
      total,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      hasMore: (parseInt(offset as string) + parseInt(limit as string)) < total
    }
  });
});

export const getRouteById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const route = await Route.findById(id);

  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  res.json({
    success: true,
    data: route
  });
});

export const createRoute = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const routeData = req.body;

  // Calculate route metrics
  const routeMetrics = await calculateRouteMetrics(routeData);

  const route = new Route({
    ...routeData,
    ...routeMetrics,
    metadata: {
      ...routeData.metadata,
      createdBy: req.user?.id,
      version: 1
    }
  });

  await route.save();

  // Clear related caches
  await cacheDelete('routes:*');

  logger.info(`Route created: ${route.name} by user ${req.user?.email}`);

  res.status(201).json({
    success: true,
    message: 'Route created successfully',
    data: route
  });
});

export const updateRoute = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  const route = await Route.findByIdAndUpdate(
    id,
    {
      ...updates,
      'metadata.updatedBy': req.user?.id,
      $inc: { 'metadata.version': 1 }
    },
    { new: true, runValidators: true }
  );

  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  // Clear caches
  await cacheDelete('routes:*');

  logger.info(`Route ${id} updated by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Route updated successfully',
    data: route
  });
});

export const deleteRoute = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const route = await Route.findByIdAndDelete(id);

  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  // Clear caches
  await cacheDelete('routes:*');

  logger.info(`Route ${id} deleted by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Route deleted successfully'
  });
});

export const calculateRoute = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    origin,
    destination,
    vehicleType = 'car',
    preferences = {},
    avoidIncidents = true
  } = req.body;

  // Get traffic-aware routing
  const routeOptions = await calculateOptimalRoute({
    origin,
    destination,
    vehicleType,
    preferences,
    avoidIncidents
  });

  // Check for incidents along the route
  let incidentsAlongRoute = [];
  if (avoidIncidents) {
    incidentsAlongRoute = await findIncidentsAlongRoute(routeOptions.geometry);
  }

  // Apply traffic data to route
  const trafficAdjustedRoute = await getTrafficDataForRoute(routeOptions);

  res.json({
    success: true,
    data: {
      route: trafficAdjustedRoute,
      alternatives: routeOptions.alternatives || [],
      incidentsAlongRoute,
      trafficConditions: trafficAdjustedRoute.trafficConditions,
      recommendations: generateRouteRecommendations(trafficAdjustedRoute, incidentsAlongRoute)
    }
  });
});

export const getRouteAlternatives = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { originLng, originLat, destLng, destLat, vehicleType = 'car' } = req.query;

  const routes = await Route.findRoutesBetweenPoints(
    parseFloat(originLng as string),
    parseFloat(originLat as string),
    parseFloat(destLng as string),
    parseFloat(destLat as string),
    vehicleType
  );

  // Enrich with real-time traffic data
  const enrichedRoutes = await Promise.all(
    routes.map(async (route) => {
      const trafficData = await getTrafficDataForRoute(route);
      return {
        ...route.toObject(),
        currentTraffic: trafficData.trafficConditions
      };
    })
  );

  res.json({
    success: true,
    data: enrichedRoutes,
    count: enrichedRoutes.length
  });
});

export const getEcoFriendlyRoutes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { originLng, originLat, destLng, destLat, maxRoutes = 5 } = req.query;

  const routes = await Route.findEcoFriendlyRoutes(
    parseFloat(originLng as string),
    parseFloat(originLat as string),
    parseFloat(destLng as string),
    parseFloat(destLat as string),
    parseInt(maxRoutes as string)
  );

  res.json({
    success: true,
    data: routes,
    criteria: 'eco_friendly'
  });
});

export const getSafestRoutes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { originLng, originLat, destLng, destLat, maxRoutes = 5 } = req.query;

  const routes = await Route.findSafestRoutes(
    parseFloat(originLng as string),
    parseFloat(originLat as string),
    parseFloat(destLng as string),
    parseFloat(destLat as string),
    parseInt(maxRoutes as string)
  );

  res.json({
    success: true,
    data: routes,
    criteria: 'safest'
  });
});

export const getPopularRoutes = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { category, limit = 10 } = req.query;

  const routes = await Route.getPopularRoutes(category as string, parseInt(limit as string));

  res.json({
    success: true,
    data: routes,
    criteria: 'popularity'
  });
});

export const rateRoute = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { rating, comment } = req.body;

  if (rating < 1 || rating > 5) {
    return res.status(400).json({
      success: false,
      message: 'Rating must be between 1 and 5',
      code: 'INVALID_RATING'
    });
  }

  const route = await Route.findById(id);
  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  await route.addRating(rating, req.user?.id || 'anonymous');

  // Store rating in analytics
  // This would be sent to analytics service

  res.json({
    success: true,
    message: 'Route rated successfully',
    data: {
      routeId: id,
      newRating: route.analytics.averageRating,
      totalRatings: route.analytics.usageCount
    }
  });
});

export const reportRouteIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { incidentType, description, location } = req.body;

  const route = await Route.findById(id);
  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  await route.reportIncident();

  // Create incident record
  const incident = new Incident({
    title: `Route Issue: ${route.name}`,
    description,
    incidentType,
    severity: 'medium',
    status: 'reported',
    location: {
      coordinates: location.coordinates,
      address: location.address,
      intersectionId: route.intersectionId
    },
    reporting: {
      reportedBy: req.user?.id || 'system',
      source: req.user ? 'operator' : 'system'
    },
    impact: {
      affectedRadius: 1000,
      economicImpact: 1000
    },
    metadata: {
      category: 'traffic',
      zone: 'route_based',
      priority: 60
    }
  });

  await incident.save();

  res.json({
    success: true,
    message: 'Route incident reported successfully',
    data: {
      routeId: id,
      incidentId: incident._id,
      incidentCount: route.analytics.incidentsCount
    }
  });
});

export const getRouteAnalytics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const analytics = await Route.getRouteAnalytics(
    new Date(startDate as string),
    new Date(endDate as string)
  );

  res.json({
    success: true,
    data: analytics,
    period: { startDate, endDate }
  });
});

export const optimizeRoute = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { routeId } = req.params;
  const { optimizationType = 'traffic' } = req.query;

  const route = await Route.findById(routeId);
  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  // Apply optimization based on type
  let optimizedRoute = route;

  switch (optimizationType) {
    case 'traffic':
      optimizedRoute = await optimizeForTraffic(route);
      break;
    case 'eco':
      optimizedRoute = await optimizeForEco(route);
      break;
    case 'safety':
      optimizedRoute = await optimizeForSafety(route);
      break;
    case 'time':
      optimizedRoute = await optimizeForTime(route);
      break;
  }

  res.json({
    success: true,
    data: {
      originalRoute: route,
      optimizedRoute,
      optimizationType,
      improvements: calculateImprovements(route, optimizedRoute)
    }
  });
});

export const getRealtimeRouteUpdates = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const route = await Route.findById(id);
  if (!route) {
    return res.status(404).json({
      success: false,
      message: 'Route not found',
      code: 'ROUTE_NOT_FOUND'
    });
  }

  // Get real-time traffic updates for this route
  const trafficUpdates = await getTrafficDataForRoute(route);

  // Check for incidents along the route
  const incidents = await findIncidentsAlongRoute(route.geometry);

  const updates = {
    routeId: id,
    timestamp: new Date(),
    trafficConditions: trafficUpdates.trafficConditions,
    incidents: incidents.map(incident => ({
      id: incident._id,
      type: incident.incidentType,
      severity: incident.severity,
      location: incident.location,
      description: incident.description
    })),
    recommendations: generateRouteRecommendations(route, incidents),
    estimatedTravelTime: trafficUpdates.trafficConditions.travelTime,
    delayMinutes: Math.max(0, trafficUpdates.trafficConditions.travelTime - route.estimatedDuration) / 60
  };

  res.json({
    success: true,
    data: updates
  });
});

// Helper functions
async function calculateRouteMetrics(routeData: any) {
  // Calculate distance using coordinates
  const distance = calculateDistance(
    routeData.origin.coordinates,
    routeData.destination.coordinates
  );

  // Estimate duration (rough calculation: 50 km/h average speed)
  const estimatedDuration = (distance / 50) * 3600; // in seconds

  return {
    distance,
    estimatedDuration,
    trafficConditions: {
      averageSpeed: 45, // Default values, would be calculated from real data
      travelTime: estimatedDuration,
      reliability: 85
    }
  };
}

function calculateDistance(coord1: [number, number], coord2: [number, number]): number {
  // Haversine formula for distance calculation
  const [lng1, lat1] = coord1;
  const [lng2, lat2] = coord2;

  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;

  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) * Math.sin(dLng/2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

async function findIncidentsAlongRoute(geometry: any): Promise<any[]> {
  // Find incidents near the route geometry
  // This would use spatial queries to find incidents close to the route
  const incidents = await Incident.find({
    status: { $in: ['reported', 'confirmed', 'responding'] },
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'LineString',
          coordinates: geometry.coordinates
        },
        $maxDistance: 1000 // Within 1km of route
      }
    }
  });

  return incidents;
}

function generateRouteRecommendations(route: IRoute, incidents: any[]): string[] {
  const recommendations = [];

  if (incidents.length > 0) {
    recommendations.push('Consider alternative routes due to ongoing incidents');
  }

  if (route.trafficConditions.currentCongestion > 70) {
    recommendations.push('High congestion expected, consider delaying travel');
  }

  if (route.optimization.ecoScore > 80) {
    recommendations.push('This route is environmentally friendly');
  }

  return recommendations;
}

async function optimizeForTraffic(route: IRoute): Promise<IRoute> {
  // Implement traffic-based optimization
  // This would analyze current traffic patterns and suggest adjustments
  return route; // Placeholder
}

async function optimizeForEco(route: IRoute): Promise<IRoute> {
  // Implement eco-friendly optimization
  return route; // Placeholder
}

async function optimizeForSafety(route: IRoute): Promise<IRoute> {
  // Implement safety-based optimization
  return route; // Placeholder
}

async function optimizeForTime(route: IRoute): Promise<IRoute> {
  // Implement time-based optimization
  return route; // Placeholder
}

function calculateImprovements(original: IRoute, optimized: IRoute): any {
  return {
    timeSaved: Math.max(0, original.estimatedDuration - optimized.estimatedDuration),
    distanceChanged: optimized.distance - original.distance,
    ecoImprovement: optimized.optimization.ecoScore - original.optimization.ecoScore,
    safetyImprovement: optimized.optimization.safetyScore - original.optimization.safetyScore
  };
}
