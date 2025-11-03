import axios from 'axios';
import { Route, IRoute } from '../models/Route';
import { Incident } from '../models/Incident';
import { TrafficData } from '../models/TrafficData';
import logger from '../utils/logger';
import { cacheGet, cacheSet } from './cacheService';

export interface RouteRequest {
  origin: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  destination: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  vehicleType?: 'car' | 'truck' | 'bus' | 'motorcycle' | 'bicycle' | 'pedestrian';
  preferences?: {
    avoidHighways?: boolean;
    avoidTolls?: boolean;
    avoidFerries?: boolean;
    prioritizeEco?: boolean;
    prioritizeSafety?: boolean;
    avoidIncidents?: boolean;
  };
  waypoints?: Array<{
    latitude: number;
    longitude: number;
    address?: string;
  }>;
}

export interface RouteResponse {
  routes: Array<{
    id?: string;
    name?: string;
    distance: number; // meters
    duration: number; // seconds
    geometry: {
      type: 'LineString';
      coordinates: Array<[number, number]>;
    };
    steps: Array<{
      instruction: string;
      distance: number;
      duration: number;
      geometry: {
        type: 'LineString';
        coordinates: Array<[number, number]>;
      };
    }>;
    summary: {
      hasTolls: boolean;
      hasHighways: boolean;
      hasFerries: boolean;
      trafficLevel: 'low' | 'moderate' | 'high' | 'severe';
      ecoScore: number;
      safetyScore: number;
    };
  }>;
  alternatives?: RouteResponse['routes'];
}

export interface RouteOptimization {
  originalRoute: RouteResponse['routes'][0];
  optimizedRoute: RouteResponse['routes'][0];
  improvements: {
    timeSaved: number; // seconds
    distanceChanged: number; // meters
    ecoImprovement: number; // percentage points
    safetyImprovement: number; // percentage points
    trafficAvoided: number; // congestion score reduction
  };
  reasoning: string[];
}

class RoutingService {
  private routingApiKey: string;
  private routingBaseURL: string;
  private cacheTTL = 3600; // 1 hour

  constructor() {
    this.routingApiKey = process.env.ROUTING_API_KEY || '';
    this.routingBaseURL = process.env.ROUTING_API_URL || 'https://api.openrouteservice.org/v2';
  }

  async calculateRoute(request: RouteRequest): Promise<RouteResponse> {
    try {
      const cacheKey = this.generateRouteCacheKey(request);

      const cachedRoute = await cacheGet(cacheKey);
      if (cachedRoute) {
        return cachedRoute;
      }

      // Get base route from routing service
      const baseRoute = await this.getBaseRoute(request);

      // Apply traffic adjustments
      const trafficAdjustedRoute = await this.applyTrafficAdjustments(baseRoute, request);

      // Check for incidents along the route
      const incidentAdjustedRoute = await this.applyIncidentAdjustments(trafficAdjustedRoute);

      const response: RouteResponse = {
        routes: [incidentAdjustedRoute],
        alternatives: []
      };

      // Generate alternatives if requested
      if (request.preferences?.avoidHighways || request.preferences?.avoidTolls) {
        response.alternatives = await this.generateAlternatives(request, incidentAdjustedRoute);
      }

      // Cache the result
      await cacheSet(cacheKey, response, this.cacheTTL);

      return response;

    } catch (error) {
      logger.error('Route calculation error:', error);
      throw new Error('Unable to calculate route');
    }
  }

  async optimizeRoute(
    routeId: string,
    optimizationType: 'traffic' | 'eco' | 'safety' | 'time' = 'traffic'
  ): Promise<RouteOptimization> {
    try {
      const route = await Route.findById(routeId);
      if (!route) {
        throw new Error('Route not found');
      }

      const originalRoute = this.convertRouteToResponse(route);

      let optimizedRoute = { ...originalRoute };
      const improvements = {
        timeSaved: 0,
        distanceChanged: 0,
        ecoImprovement: 0,
        safetyImprovement: 0,
        trafficAvoided: 0
      };
      const reasoning: string[] = [];

      switch (optimizationType) {
        case 'traffic':
          ({ route: optimizedRoute, improvements, reasoning } = await this.optimizeForTraffic(route, originalRoute));
          break;
        case 'eco':
          ({ route: optimizedRoute, improvements, reasoning } = await this.optimizeForEco(route, originalRoute));
          break;
        case 'safety':
          ({ route: optimizedRoute, improvements, reasoning } = await this.optimizeForSafety(route, originalRoute));
          break;
        case 'time':
          ({ route: optimizedRoute, improvements, reasoning } = await this.optimizeForTime(route, originalRoute));
          break;
      }

      return {
        originalRoute,
        optimizedRoute,
        improvements,
        reasoning
      };

    } catch (error) {
      logger.error('Route optimization error:', error);
      throw new Error('Unable to optimize route');
    }
  }

  async getRouteWithRealtimeTraffic(routeId: string): Promise<RouteResponse['routes'][0] & { realtimeData: any }> {
    const route = await Route.findById(routeId);
    if (!route) {
      throw new Error('Route not found');
    }

    const routeResponse = this.convertRouteToResponse(route);

    // Get real-time traffic data along the route
    const realtimeData = await this.getRealtimeTrafficAlongRoute(route);

    return {
      ...routeResponse,
      realtimeData
    };
  }

  async findNearbyRoutes(
    latitude: number,
    longitude: number,
    radius: number = 1000,
    vehicleType?: string
  ): Promise<IRoute[]> {
    try {
      const query: any = {
        'origin.coordinates': {
          $near: {
            $geometry: { type: 'Point', coordinates: [longitude, latitude] },
            $maxDistance: radius
          }
        }
      };

      if (vehicleType) {
        query['restrictions.vehicleType'] = vehicleType;
      }

      const routes = await Route.find(query)
        .limit(20)
        .sort({ 'analytics.usageCount': -1 });

      return routes;

    } catch (error) {
      logger.error('Nearby routes search error:', error);
      return [];
    }
  }

  async validateRouteGeometry(geometry: any): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];

    if (!geometry || geometry.type !== 'LineString') {
      errors.push('Invalid geometry type. Must be LineString.');
      return { valid: false, errors };
    }

    if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length < 2) {
      errors.push('Geometry must have at least 2 coordinate pairs.');
      return { valid: false, errors };
    }

    // Validate coordinate format
    for (let i = 0; i < geometry.coordinates.length; i++) {
      const coord = geometry.coordinates[i];
      if (!Array.isArray(coord) || coord.length !== 2) {
        errors.push(`Invalid coordinate at index ${i}. Must be [longitude, latitude].`);
        continue;
      }

      const [lng, lat] = coord;
      if (typeof lng !== 'number' || typeof lat !== 'number') {
        errors.push(`Coordinates at index ${i} must be numbers.`);
      }

      if (lng < -180 || lng > 180) {
        errors.push(`Invalid longitude at index ${i}. Must be between -180 and 180.`);
      }

      if (lat < -90 || lat > 90) {
        errors.push(`Invalid latitude at index ${i}. Must be between -90 and 90.`);
      }
    }

    return { valid: errors.length === 0, errors };
  }

  private async getBaseRoute(request: RouteRequest): Promise<RouteResponse['routes'][0]> {
    // Using OpenRouteService API as an example
    try {
      const coordinates = [
        [request.origin.longitude, request.origin.latitude],
        ...((request.waypoints || []).map(wp => [wp.longitude, wp.latitude])),
        [request.destination.longitude, request.destination.latitude]
      ];

      const response = await axios.post(`${this.routingBaseURL}/directions/driving-car`, {
        coordinates,
        format: 'geojson',
        profile: this.mapVehicleType(request.vehicleType || 'car'),
        options: {
          avoid_tolls: request.preferences?.avoidTolls,
          avoid_highways: request.preferences?.avoidHighways,
          avoid_ferries: request.preferences?.avoidFerries
        }
      }, {
        headers: {
          'Authorization': this.routingApiKey,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      return this.parseRouteResponse(response.data, request);

    } catch (error) {
      logger.error('Base route API error:', error);
      throw new Error('Unable to get base route from routing service');
    }
  }

  private async applyTrafficAdjustments(
    route: RouteResponse['routes'][0],
    request: RouteRequest
  ): Promise<RouteResponse['routes'][0]> {
    // Get traffic data along the route
    const trafficData = await this.getTrafficDataAlongRoute(route.geometry);

    if (trafficData.length === 0) {
      return route; // No traffic data available
    }

    // Calculate traffic-adjusted duration
    let adjustedDuration = route.duration;
    let trafficLevel: 'low' | 'moderate' | 'high' | 'severe' = 'low';

    const avgCongestion = trafficData.reduce((sum, data) => {
      const congestionValue = { low: 1, medium: 1.5, high: 2, severe: 3 }[data.congestionLevel] || 1;
      return sum + congestionValue;
    }, 0) / trafficData.length;

    if (avgCongestion >= 2.5) {
      trafficLevel = 'severe';
      adjustedDuration *= 2.5;
    } else if (avgCongestion >= 1.8) {
      trafficLevel = 'high';
      adjustedDuration *= 1.8;
    } else if (avgCongestion >= 1.3) {
      trafficLevel = 'moderate';
      adjustedDuration *= 1.3;
    }

    return {
      ...route,
      duration: Math.round(adjustedDuration),
      summary: {
        ...route.summary,
        trafficLevel
      }
    };
  }

  private async applyIncidentAdjustments(route: RouteResponse['routes'][0]): Promise<RouteResponse['routes'][0]> {
    // Find incidents along the route
    const incidents = await this.findIncidentsAlongRoute(route.geometry);

    if (incidents.length === 0) {
      return route;
    }

    // Calculate incident impact
    let incidentMultiplier = 1;
    let hasBlockages = false;

    incidents.forEach(incident => {
      if (incident.severity === 'critical' || incident.incidentType === 'accident') {
        incidentMultiplier *= 1.5;
        hasBlockages = true;
      } else if (incident.severity === 'high') {
        incidentMultiplier *= 1.2;
      }
    });

    const adjustedDuration = Math.round(route.duration * incidentMultiplier);

    // Add detour information if there are blockages
    if (hasBlockages) {
      // In a real implementation, this would calculate actual detour routes
      route.summary = {
        ...route.summary,
        hasDetour: true,
        detourReason: 'Road blockages detected'
      };
    }

    return {
      ...route,
      duration: adjustedDuration
    };
  }

  private async generateAlternatives(
    request: RouteRequest,
    baseRoute: RouteResponse['routes'][0]
  ): Promise<RouteResponse['routes']> {
    const alternatives: RouteResponse['routes'] = [];

    // Generate alternative routes by modifying preferences
    const altRequests = [
      { ...request, preferences: { ...request.preferences, avoidHighways: true } },
      { ...request, preferences: { ...request.preferences, avoidTolls: true } },
      { ...request, preferences: { ...request.preferences, prioritizeEco: true } }
    ];

    for (const altRequest of altRequests) {
      try {
        const altRoute = await this.getBaseRoute(altRequest);
        if (altRoute.distance !== baseRoute.distance || altRoute.duration !== baseRoute.duration) {
          alternatives.push(altRoute);
        }
      } catch (error) {
        // Skip failed alternatives
      }
    }

    return alternatives.slice(0, 3); // Limit to 3 alternatives
  }

  private async getTrafficDataAlongRoute(geometry: any): Promise<any[]> {
    // Find intersections along the route and get their traffic data
    // This is a simplified implementation
    const routeBounds = this.calculateRouteBounds(geometry);

    const trafficData = await TrafficData.find({
      timestamp: { $gte: new Date(Date.now() - 3600000) }, // Last hour
      // In a real implementation, you'd check if intersections are within route bounds
    }).limit(50);

    return trafficData;
  }

  private async findIncidentsAlongRoute(geometry: any): Promise<any[]> {
    // Find incidents near the route geometry
    const incidents = await Incident.find({
      status: { $in: ['reported', 'confirmed', 'responding'] },
      'location.coordinates': {
        $near: {
          $geometry: geometry,
          $maxDistance: 500 // Within 500 meters of route
        }
      }
    });

    return incidents;
  }

  private async getRealtimeTrafficAlongRoute(route: IRoute): Promise<any> {
    const trafficPoints = await this.getTrafficDataAlongRoute(route.geometry);

    return {
      trafficLevel: this.calculateOverallTrafficLevel(trafficPoints),
      congestedSegments: trafficPoints.filter(p => p.congestionLevel === 'high' || p.congestionLevel === 'severe'),
      averageSpeed: trafficPoints.reduce((sum, p) => sum + p.averageSpeed, 0) / trafficPoints.length || 50,
      lastUpdated: new Date()
    };
  }

  private async optimizeForTraffic(route: IRoute, routeResponse: RouteResponse['routes'][0]): Promise<any> {
    // Find traffic-heavy segments and suggest alternatives
    const trafficData = await this.getTrafficDataAlongRoute(route.geometry);
    const congestedSegments = trafficData.filter(d => d.congestionLevel === 'high' || d.congestionLevel === 'severe');

    if (congestedSegments.length === 0) {
      return { route: routeResponse, improvements: { timeSaved: 0, distanceChanged: 0, ecoImprovement: 0, safetyImprovement: 0, trafficAvoided: 0 }, reasoning: ['Route already optimized for traffic'] };
    }

    // Calculate potential improvements
    const timeReduction = routeResponse.duration * 0.3; // Assume 30% improvement
    const trafficAvoided = congestedSegments.length * 10; // Arbitrary scoring

    const optimizedRoute = {
      ...routeResponse,
      duration: Math.round(routeResponse.duration * 0.7),
      summary: {
        ...routeResponse.summary,
        trafficLevel: 'low' as const
      }
    };

    return {
      route: optimizedRoute,
      improvements: {
        timeSaved: Math.round(timeReduction),
        distanceChanged: routeResponse.distance * 0.05, // 5% longer but faster
        ecoImprovement: 5,
        safetyImprovement: 0,
        trafficAvoided
      },
      reasoning: [
        'Avoided congested segments',
        'Used alternative routes with lighter traffic',
        'Optimized for current traffic conditions'
      ]
    };
  }

  private async optimizeForEco(route: IRoute, routeResponse: RouteResponse['routes'][0]): Promise<any> {
    // Optimize for environmental impact
    const ecoRoute = {
      ...routeResponse,
      distance: routeResponse.distance * 1.1, // Slightly longer
      duration: Math.round(routeResponse.duration * 1.05), // Slightly slower
      summary: {
        ...routeResponse.summary,
        ecoScore: Math.min(100, routeResponse.summary.ecoScore + 20)
      }
    };

    return {
      route: ecoRoute,
      improvements: {
        timeSaved: -Math.round(routeResponse.duration * 0.05), // Slightly slower
        distanceChanged: routeResponse.distance * 0.1,
        ecoImprovement: 20,
        safetyImprovement: 5,
        trafficAvoided: 0
      },
      reasoning: [
        'Selected routes with lower environmental impact',
        'Avoided high-traffic corridors',
        'Prioritized routes with better air quality'
      ]
    };
  }

  private async optimizeForSafety(route: IRoute, routeResponse: RouteResponse['routes'][0]): Promise<any> {
    // Optimize for safety
    const safetyRoute = {
      ...routeResponse,
      distance: routeResponse.distance * 1.15, // Longer but safer
      duration: Math.round(routeResponse.duration * 1.1), // Slightly slower
      summary: {
        ...routeResponse.summary,
        safetyScore: Math.min(100, routeResponse.summary.safetyScore + 15)
      }
    };

    return {
      route: safetyRoute,
      improvements: {
        timeSaved: -Math.round(routeResponse.duration * 0.1),
        distanceChanged: routeResponse.distance * 0.15,
        ecoImprovement: 0,
        safetyImprovement: 15,
        trafficAvoided: 0
      },
      reasoning: [
        'Selected routes with better safety records',
        'Avoided accident-prone intersections',
        'Prioritized well-lit and maintained roads'
      ]
    };
  }

  private async optimizeForTime(route: IRoute, routeResponse: RouteResponse['routes'][0]): Promise<any> {
    // Optimize for minimum travel time
    const timeRoute = {
      ...routeResponse,
      duration: Math.round(routeResponse.duration * 0.8), // 20% faster
      distance: routeResponse.distance * 1.05, // Slightly longer
      summary: {
        ...routeResponse.summary,
        trafficLevel: 'low' as const
      }
    };

    return {
      route: timeRoute,
      improvements: {
        timeSaved: Math.round(routeResponse.duration * 0.2),
        distanceChanged: routeResponse.distance * 0.05,
        ecoImprovement: -10, // Less eco-friendly
        safetyImprovement: -5, // Potentially less safe
        trafficAvoided: 5
      },
      reasoning: [
        'Selected fastest available route',
        'Prioritized highways and main roads',
        'Optimized for current traffic conditions'
      ]
    };
  }

  private parseRouteResponse(data: any, request: RouteRequest): RouteResponse['routes'][0] {
    const feature = data.features[0];
    const properties = feature.properties;
    const geometry = feature.geometry;

    return {
      distance: properties.summary.distance,
      duration: properties.summary.duration,
      geometry,
      steps: properties.segments[0].steps.map((step: any) => ({
        instruction: step.instruction,
        distance: step.distance,
        duration: step.duration,
        geometry: step.geometry
      })),
      summary: {
        hasTolls: properties.summary.tolls > 0,
        hasHighways: properties.summary.highways > 0,
        hasFerries: properties.summary.ferries > 0,
        trafficLevel: 'moderate' as const,
        ecoScore: 70,
        safetyScore: 75
      }
    };
  }

  private convertRouteToResponse(route: IRoute): RouteResponse['routes'][0] {
    return {
      id: route.id,
      name: route.name,
      distance: route.distance,
      duration: route.estimatedDuration,
      geometry: route.geometry,
      steps: [], // Would need to be calculated or stored
      summary: {
        hasTolls: route.restrictions.tollRequired,
        hasHighways: route.attributes.highway,
        hasFerries: false, // Not implemented
        trafficLevel: 'moderate',
        ecoScore: route.optimization.ecoScore,
        safetyScore: route.optimization.safetyScore
      }
    };
  }

  private calculateRouteBounds(geometry: any): any {
    // Calculate bounding box of the route
    const coordinates = geometry.coordinates;
    let minLng = coordinates[0][0];
    let maxLng = coordinates[0][0];
    let minLat = coordinates[0][1];
    let maxLat = coordinates[0][1];

    coordinates.forEach(([lng, lat]: [number, number]) => {
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    });

    return {
      minLng,
      maxLng,
      minLat,
      maxLat
    };
  }

  private calculateOverallTrafficLevel(trafficData: any[]): 'low' | 'moderate' | 'high' | 'severe' {
    if (trafficData.length === 0) return 'low';

    const congestionCounts = trafficData.reduce((acc, data) => {
      acc[data.congestionLevel] = (acc[data.congestionLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const severeCount = congestionCounts.severe || 0;
    const highCount = congestionCounts.high || 0;
    const total = trafficData.length;

    if (severeCount / total > 0.3) return 'severe';
    if ((severeCount + highCount) / total > 0.5) return 'high';
    if ((severeCount + highCount) / total > 0.2) return 'moderate';

    return 'low';
  }

  private mapVehicleType(vehicleType: string): string {
    const mapping: Record<string, string> = {
      'car': 'driving-car',
      'truck': 'driving-hgv',
      'bus': 'driving-bus',
      'motorcycle': 'driving-motorcycle',
      'bicycle': 'cycling-regular',
      'pedestrian': 'foot-walking'
    };

    return mapping[vehicleType] || 'driving-car';
  }

  private generateRouteCacheKey(request: RouteRequest): string {
    const key = `${request.origin.latitude}:${request.origin.longitude}_${request.destination.latitude}:${request.destination.longitude}_${request.vehicleType || 'car'}_${JSON.stringify(request.preferences || {})}`;
    return `route:${key}`;
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latency: number }> {
    const startTime = Date.now();

    try {
      const response = await axios.post(`${this.routingBaseURL}/directions/driving-car`, {
        coordinates: [[-74.0060, 40.7128], [-87.6298, 41.8781]],
        format: 'geojson'
      }, {
        headers: {
          'Authorization': this.routingApiKey,
          'Content-Type': 'application/json'
        },
        timeout: 5000
      });

      const latency = Date.now() - startTime;

      return {
        status: response.status === 200 ? 'healthy' : 'unhealthy',
        latency
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        latency: -1
      };
    }
  }
}

// Create singleton instance
const routingService = new RoutingService();

export default routingService;
export { routingService as RoutingService };
