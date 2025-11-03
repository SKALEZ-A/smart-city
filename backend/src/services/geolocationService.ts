import axios from 'axios';
import logger from '../utils/logger';
import { cacheGet, cacheSet } from './cacheService';

export interface GeocodeRequest {
  query?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  bounds?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
  region?: string;
  language?: string;
}

export interface GeocodeResult {
  formattedAddress: string;
  latitude: number;
  longitude: number;
  placeId?: string;
  types: string[];
  components: {
    streetNumber?: string;
    streetName?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
    countryCode?: string;
  };
  bounds?: {
    northeast: { lat: number; lng: number };
    southwest: { lat: number; lng: number };
  };
  confidence: number; // 0-1
}

export interface ReverseGeocodeResult extends GeocodeResult {
  distance?: number; // Distance from the queried point in meters
}

export interface DirectionsRequest {
  origin: {
    latitude: number;
    longitude: number;
  } | string;
  destination: {
    latitude: number;
    longitude: number;
  } | string;
  waypoints?: Array<{
    latitude: number;
    longitude: number;
  } | string>;
  mode?: 'driving' | 'walking' | 'bicycling' | 'transit';
  alternatives?: boolean;
  avoid?: ('tolls' | 'highways' | 'ferries' | 'indoor')[];
  units?: 'metric' | 'imperial';
  language?: string;
}

export interface DirectionsResult {
  routes: Array<{
    summary: string;
    distance: {
      value: number; // meters
      text: string;
    };
    duration: {
      value: number; // seconds
      text: string;
    };
    bounds: {
      northeast: { lat: number; lng: number };
      southwest: { lat: number; lng: number };
    };
    steps: Array<{
      instruction: string;
      distance: {
        value: number;
        text: string;
      };
      duration: {
        value: number;
        text: string;
      };
      startLocation: {
        lat: number;
        lng: number;
      };
      endLocation: {
        lat: number;
        lng: number;
      };
      polyline: string;
    }>;
    warnings: string[];
  }>;
  status: string;
}

export interface DistanceMatrixRequest {
  origins: Array<{
    latitude: number;
    longitude: number;
  } | string>;
  destinations: Array<{
    latitude: number;
    longitude: number;
  } | string>;
  mode?: 'driving' | 'walking' | 'bicycling' | 'transit';
  units?: 'metric' | 'imperial';
  avoid?: ('tolls' | 'highways' | 'ferries' | 'indoor')[];
  departureTime?: Date;
  arrivalTime?: Date;
}

export interface DistanceMatrixResult {
  rows: Array<{
    elements: Array<{
      status: string;
      distance?: {
        value: number; // meters
        text: string;
      };
      duration?: {
        value: number; // seconds
        text: string;
      };
      durationInTraffic?: {
        value: number; // seconds
        text: string;
      };
      fare?: {
        currency: string;
        value: number;
        text: string;
      };
    }>;
  }>;
  status: string;
}

class GeolocationService {
  private geocodeApiKey: string;
  private geocodeBaseURL: string;
  private cacheTTL = 86400; // 24 hours for geocoding results

  constructor() {
    this.geocodeApiKey = process.env.GEOCODE_API_KEY || '';
    this.geocodeBaseURL = process.env.GEOCODE_API_URL || 'https://api.opencagedata.com/geocode/v1';
  }

  async geocode(request: GeocodeRequest): Promise<GeocodeResult[]> {
    try {
      if (!request.query && !request.address && (!request.latitude || !request.longitude)) {
        throw new Error('Either query, address, or coordinates must be provided');
      }

      const cacheKey = `geocode:${JSON.stringify(request)}`;
      const cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return cachedResult;
      }

      let query: string;

      if (request.latitude && request.longitude) {
        // Reverse geocoding
        query = `${request.latitude},${request.longitude}`;
      } else {
        // Forward geocoding
        query = request.address || request.query || '';
      }

      const params: any = {
        q: query,
        key: this.geocodeApiKey,
        limit: 10,
        no_annotations: 1,
        no_record: 1
      };

      if (request.language) params.language = request.language;
      if (request.region) params.countrycode = request.region;

      const response = await axios.get(`${this.geocodeBaseURL}/json`, {
        params,
        timeout: 10000
      });

      const results = this.parseGeocodeResults(response.data.results);

      // Cache the results
      await cacheSet(cacheKey, results, this.cacheTTL);

      return results;

    } catch (error) {
      logger.error('Geocoding error:', error);
      throw new Error('Geocoding service unavailable');
    }
  }

  async reverseGeocode(latitude: number, longitude: number, options: Partial<GeocodeRequest> = {}): Promise<ReverseGeocodeResult[]> {
    const request: GeocodeRequest = {
      latitude,
      longitude,
      ...options
    };

    const results = await this.geocode(request);

    // Add distance calculation for reverse geocoding
    return results.map(result => ({
      ...result,
      distance: this.calculateDistance(
        latitude,
        longitude,
        result.latitude,
        result.longitude
      )
    }));
  }

  async getDirections(request: DirectionsRequest): Promise<DirectionsResult> {
    try {
      const cacheKey = `directions:${JSON.stringify(request)}`;
      const cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return cachedResult;
      }

      // Using OpenRouteService for directions (Google Maps alternative)
      const coordinates = await this.buildCoordinateArray(request);

      const orsRequest = {
        coordinates,
        format: 'geojson',
        profile: this.mapTravelMode(request.mode || 'driving'),
        options: {
          avoid_tolls: request.avoid?.includes('tolls'),
          avoid_highways: request.avoid?.includes('highways'),
          avoid_ferries: request.avoid?.includes('ferries')
        },
        alternatives: request.alternatives || false
      };

      const response = await axios.post(
        'https://api.openrouteservice.org/v2/directions/driving-car',
        orsRequest,
        {
          headers: {
            'Authorization': process.env.ROUTING_API_KEY || '',
            'Content-Type': 'application/json'
          },
          timeout: 15000
        }
      );

      const result = this.parseDirectionsResponse(response.data, request);

      // Cache for shorter time due to traffic changes
      await cacheSet(cacheKey, result, 1800); // 30 minutes

      return result;

    } catch (error) {
      logger.error('Directions error:', error);
      throw new Error('Directions service unavailable');
    }
  }

  async getDistanceMatrix(request: DistanceMatrixRequest): Promise<DistanceMatrixResult> {
    try {
      const cacheKey = `distancematrix:${JSON.stringify(request)}`;
      const cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return cachedResult;
      }

      // Build origins and destinations arrays
      const origins = await Promise.all(
        request.origins.map(async origin => {
          if (typeof origin === 'string') {
            const geocoded = await this.geocode({ query: origin });
            return geocoded[0];
          }
          return origin;
        })
      );

      const destinations = await Promise.all(
        request.destinations.map(async dest => {
          if (typeof dest === 'string') {
            const geocoded = await this.geocode({ query: dest });
            return geocoded[0];
          }
          return dest;
        })
      );

      // Calculate distance matrix
      const result: DistanceMatrixResult = {
        rows: [],
        status: 'OK'
      };

      for (const origin of origins) {
        const row = { elements: [] as any[] };

        for (const destination of destinations) {
          try {
            const directions = await this.getDirections({
              origin: { latitude: origin.latitude, longitude: origin.longitude },
              destination: { latitude: destination.latitude, longitude: destination.longitude },
              mode: request.mode
            });

            if (directions.routes.length > 0) {
              const route = directions.routes[0];
              row.elements.push({
                status: 'OK',
                distance: route.distance,
                duration: route.duration
              });
            } else {
              row.elements.push({
                status: 'ZERO_RESULTS'
              });
            }
          } catch (error) {
            row.elements.push({
              status: 'ERROR'
            });
          }
        }

        result.rows.push(row);
      }

      await cacheSet(cacheKey, result, 3600); // 1 hour

      return result;

    } catch (error) {
      logger.error('Distance matrix error:', error);
      throw new Error('Distance matrix service unavailable');
    }
  }

  async findPlaces(query: string, location?: { latitude: number; longitude: number }, radius?: number): Promise<GeocodeResult[]> {
    try {
      const cacheKey = `places:${query}:${location?.latitude}:${location?.longitude}:${radius}`;
      const cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return cachedResult;
      }

      const request: GeocodeRequest = {
        query,
        latitude: location?.latitude,
        longitude: location?.longitude
      };

      if (location && radius) {
        // Calculate bounds for the search
        const latDelta = radius / 111000; // Approximate meters to degrees latitude
        const lngDelta = radius / (111000 * Math.cos(location.latitude * Math.PI / 180));

        request.bounds = {
          northeast: {
            lat: location.latitude + latDelta,
            lng: location.longitude + lngDelta
          },
          southwest: {
            lat: location.latitude - latDelta,
            lng: location.longitude - lngDelta
          }
        };
      }

      const results = await this.geocode(request);

      await cacheSet(cacheKey, results, this.cacheTTL);

      return results;

    } catch (error) {
      logger.error('Places search error:', error);
      return [];
    }
  }

  async getElevation(points: Array<{ latitude: number; longitude: number }>): Promise<Array<{ elevation: number; resolution: number }>> {
    try {
      const cacheKey = `elevation:${JSON.stringify(points)}`;
      const cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return cachedResult;
      }

      // Using Open-Elevation API
      const coordinates = points.map(p => `${p.longitude},${p.latitude}`).join('|');

      const response = await axios.get('https://api.open-elevation.com/api/v1/lookup', {
        params: {
          locations: coordinates
        },
        timeout: 10000
      });

      const results = response.data.results.map((result: any) => ({
        elevation: result.elevation,
        resolution: result.resolution || 90 // Default resolution in meters
      }));

      await cacheSet(cacheKey, results, this.cacheTTL);

      return results;

    } catch (error) {
      logger.error('Elevation API error:', error);
      // Return default elevations if service fails
      return points.map(() => ({ elevation: 0, resolution: 0 }));
    }
  }

  async calculateRouteDistance(geometry: any): Promise<number> {
    // Calculate total distance of a route geometry
    const coordinates = geometry.coordinates;
    let totalDistance = 0;

    for (let i = 1; i < coordinates.length; i++) {
      const [lng1, lat1] = coordinates[i - 1];
      const [lng2, lat2] = coordinates[i];

      totalDistance += this.calculateDistance(lat1, lng1, lat2, lng2);
    }

    return totalDistance * 1000; // Convert to meters
  }

  async validateCoordinates(latitude: number, longitude: number): Promise<boolean> {
    // Basic coordinate validation
    if (latitude < -90 || latitude > 90) return false;
    if (longitude < -180 || longitude > 180) return false;

    // Additional validation using geocoding service
    try {
      const results = await this.reverseGeocode(latitude, longitude);
      return results.length > 0;
    } catch (error) {
      // If geocoding fails, still validate basic bounds
      return true;
    }
  }

  async getTimezone(latitude: number, longitude: number): Promise<{
    timezoneId: string;
    offset: number;
    dstOffset: number;
    rawOffset: number;
  }> {
    try {
      const cacheKey = `timezone:${latitude}:${longitude}`;
      const cachedResult = await cacheGet(cacheKey);

      if (cachedResult) {
        return cachedResult;
      }

      // Using Google Time Zone API or alternative
      const timestamp = Math.floor(Date.now() / 1000);

      const response = await axios.get('https://maps.googleapis.com/maps/api/timezone/json', {
        params: {
          location: `${latitude},${longitude}`,
          timestamp,
          key: process.env.GOOGLE_MAPS_API_KEY || ''
        },
        timeout: 5000
      });

      const result = {
        timezoneId: response.data.timeZoneId,
        offset: response.data.rawOffset + response.data.dstOffset,
        dstOffset: response.data.dstOffset,
        rawOffset: response.data.rawOffset
      };

      await cacheSet(cacheKey, result, 86400); // 24 hours

      return result;

    } catch (error) {
      logger.error('Timezone API error:', error);
      // Return UTC as fallback
      return {
        timezoneId: 'UTC',
        offset: 0,
        dstOffset: 0,
        rawOffset: 0
      };
    }
  }

  private parseGeocodeResults(results: any[]): GeocodeResult[] {
    return results.map(result => ({
      formattedAddress: result.formatted,
      latitude: result.geometry.lat,
      longitude: result.geometry.lng,
      placeId: result.annotations?.OSM?.place_id?.toString(),
      types: result.components?._type ? [result.components._type] : [],
      components: {
        streetNumber: result.components?.house_number,
        streetName: result.components?.road,
        city: result.components?.city || result.components?.town || result.components?.village,
        state: result.components?.state,
        postalCode: result.components?.postcode,
        country: result.components?.country,
        countryCode: result.components?.country_code
      },
      bounds: result.bounds ? {
        northeast: {
          lat: result.bounds.northeast.lat,
          lng: result.bounds.northeast.lng
        },
        southwest: {
          lat: result.bounds.southwest.lat,
          lng: result.bounds.southwest.lng
        }
      } : undefined,
      confidence: result.confidence || 0.8
    }));
  }

  private parseDirectionsResponse(data: any, request: DirectionsRequest): DirectionsResult {
    const routes = data.features.map((feature: any) => ({
      summary: feature.properties.summary || 'Route',
      distance: {
        value: Math.round(feature.properties.summary.distance * 1000), // Convert to meters
        text: `${(feature.properties.summary.distance).toFixed(1)} km`
      },
      duration: {
        value: Math.round(feature.properties.summary.duration),
        text: `${Math.round(feature.properties.summary.duration / 60)} mins`
      },
      bounds: this.calculateBounds(feature.geometry.coordinates),
      steps: feature.properties.segments[0].steps.map((step: any) => ({
        instruction: step.instruction || 'Continue',
        distance: {
          value: Math.round(step.distance * 1000),
          text: `${(step.distance).toFixed(1)} km`
        },
        duration: {
          value: Math.round(step.duration),
          text: `${Math.round(step.duration / 60)} mins`
        },
        startLocation: {
          lat: step.geometry.coordinates[0][1],
          lng: step.geometry.coordinates[0][0]
        },
        endLocation: {
          lat: step.geometry.coordinates[step.geometry.coordinates.length - 1][1],
          lng: step.geometry.coordinates[step.geometry.coordinates.length - 1][0]
        },
        polyline: this.encodePolyline(step.geometry.coordinates)
      })),
      warnings: []
    }));

    return {
      routes,
      status: 'OK'
    };
  }

  private async buildCoordinateArray(request: DirectionsRequest): Promise<number[][]> {
    const coordinates: number[][] = [];

    // Convert origin
    if (typeof request.origin === 'string') {
      const geocoded = await this.geocode({ query: request.origin });
      if (geocoded.length > 0) {
        coordinates.push([geocoded[0].longitude, geocoded[0].latitude]);
      }
    } else {
      coordinates.push([request.origin.longitude, request.origin.latitude]);
    }

    // Convert waypoints
    if (request.waypoints) {
      for (const waypoint of request.waypoints) {
        if (typeof waypoint === 'string') {
          const geocoded = await this.geocode({ query: waypoint });
          if (geocoded.length > 0) {
            coordinates.push([geocoded[0].longitude, geocoded[0].latitude]);
          }
        } else {
          coordinates.push([waypoint.longitude, waypoint.latitude]);
        }
      }
    }

    // Convert destination
    if (typeof request.destination === 'string') {
      const geocoded = await this.geocode({ query: request.destination });
      if (geocoded.length > 0) {
        coordinates.push([geocoded[0].longitude, geocoded[0].latitude]);
      }
    } else {
      coordinates.push([request.destination.longitude, request.destination.latitude]);
    }

    return coordinates;
  }

  private mapTravelMode(mode: string): string {
    const mapping: Record<string, string> = {
      'driving': 'driving-car',
      'walking': 'foot-walking',
      'bicycling': 'cycling-regular',
      'transit': 'driving-car' // Fallback, transit routing is complex
    };

    return mapping[mode] || 'driving-car';
  }

  private calculateBounds(coordinates: number[][]): any {
    let minLng = coordinates[0][0];
    let maxLng = coordinates[0][0];
    let minLat = coordinates[0][1];
    let maxLat = coordinates[0][1];

    coordinates.forEach(([lng, lat]) => {
      minLng = Math.min(minLng, lng);
      maxLng = Math.max(maxLng, lng);
      minLat = Math.min(minLat, lat);
      maxLat = Math.max(maxLat, lat);
    });

    return {
      northeast: { lat: maxLat, lng: maxLng },
      southwest: { lat: minLat, lng: minLng }
    };
  }

  private encodePolyline(coordinates: number[][]): string {
    // Simple polyline encoding (simplified version)
    // In production, use a proper polyline encoding library
    return coordinates.map(coord => `${coord[1]},${coord[0]}`).join('|');
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLng/2) * Math.sin(dLng/2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in km
  }

  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; latency: number }> {
    const startTime = Date.now();

    try {
      const response = await axios.get(`${this.geocodeBaseURL}/json`, {
        params: {
          q: 'New York, NY',
          key: this.geocodeApiKey,
          limit: 1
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
const geolocationService = new GeolocationService();

export default geolocationService;
export { geolocationService as GeolocationService };
