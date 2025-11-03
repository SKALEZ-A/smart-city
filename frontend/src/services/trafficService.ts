import { apiService } from './apiService';

export interface TrafficData {
  id: string;
  timestamp: Date;
  zone: string;
  speed: number;
  congestion: number;
  volume: number;
  incidents: number;
  weather: {
    temperature: number;
    humidity: number;
    precipitation: number;
    visibility: number;
    windSpeed: number;
  };
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface TrafficStats {
  averageSpeed: number;
  congestionLevel: number;
  activeIncidents: number;
  totalVehicles: number;
  averageTravelTime: number;
  efficiency: number;
  peakHours: {
    start: string;
    end: string;
    congestion: number;
  }[];
}

export interface RouteData {
  id: string;
  name: string;
  from: string;
  to: string;
  distance: number;
  estimatedTime: number;
  currentDelay: number;
  alternativeRoutes: RouteData[];
  trafficCondition: 'clear' | 'moderate' | 'heavy' | 'severe';
}

class TrafficService {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  // Get cached data or fetch new
  private getCachedData<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  private setCachedData<T>(key: string, data: T, ttl = this.CACHE_TTL) {
    this.cache.set(key, { data, timestamp: Date.now(), ttl });
  }

  // Traffic data methods
  async getTrafficData(options: {
    zone?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    realtime?: boolean;
  } = {}): Promise<TrafficData[]> {
    const cacheKey = `traffic_${JSON.stringify(options)}`;
    const cached = this.getCachedData<TrafficData[]>(cacheKey);
    if (cached && !options.realtime) return cached;

    try {
      const params: any = {};
      if (options.zone) params.zone = options.zone;
      if (options.startDate) params.startDate = options.startDate.toISOString();
      if (options.endDate) params.endDate = options.endDate.toISOString();
      if (options.limit) params.limit = options.limit;

      const response = await apiService.getTrafficData(params);

      if (response.success) {
        this.setCachedData(cacheKey, response.data);
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch traffic data');
    } catch (error) {
      console.error('Traffic data fetch error:', error);
      throw error;
    }
  }

  async getTrafficStats(zone?: string): Promise<TrafficStats> {
    const cacheKey = `stats_${zone || 'all'}`;
    const cached = this.getCachedData<TrafficStats>(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiService.get('/traffic/stats', {
        params: zone ? { zone } : undefined,
      });

      if (response.success) {
        this.setCachedData(cacheKey, response.data, 2 * 60 * 1000); // 2 minutes
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch traffic stats');
    } catch (error) {
      console.error('Traffic stats fetch error:', error);
      throw error;
    }
  }

  async getRoutes(options: {
    from?: string;
    to?: string;
    includeAlternatives?: boolean;
    avoidIncidents?: boolean;
  } = {}): Promise<RouteData[]> {
    const cacheKey = `routes_${JSON.stringify(options)}`;
    const cached = this.getCachedData<RouteData[]>(cacheKey);
    if (cached) return cached;

    try {
      const params: any = {};
      if (options.from) params.from = options.from;
      if (options.to) params.to = options.to;
      if (options.includeAlternatives) params.alternatives = true;
      if (options.avoidIncidents) params.avoidIncidents = true;

      const response = await apiService.get('/routing/routes', { params });

      if (response.success) {
        this.setCachedData(cacheKey, response.data, 10 * 60 * 1000); // 10 minutes
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch routes');
    } catch (error) {
      console.error('Routes fetch error:', error);
      throw error;
    }
  }

  async getOptimalRoute(from: string, to: string, preferences?: {
    avoidHighways?: boolean;
    avoidTolls?: boolean;
    preferScenic?: boolean;
    maxWalkingDistance?: number;
  }): Promise<RouteData> {
    try {
      const response = await apiService.post('/routing/optimize', {
        from,
        to,
        preferences,
      });

      if (response.success) {
        return response.data;
      }

      throw new Error(response.message || 'Failed to get optimal route');
    } catch (error) {
      console.error('Optimal route fetch error:', error);
      throw error;
    }
  }

  async getTrafficPredictions(options: {
    zone?: string;
    hours?: number;
    includeFactors?: boolean;
  } = {}): Promise<{
    predictions: Array<{
      timestamp: Date;
      congestion: number;
      confidence: number;
      factors?: {
        weather: number;
        timeOfDay: number;
        historical: number;
        events: number;
      };
    }>;
    accuracy: number;
    lastUpdated: Date;
  }> {
    const cacheKey = `predictions_${JSON.stringify(options)}`;
    const cached = this.getCachedData<any>(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiService.getTrafficPredictions({
        zone: options.zone,
        hours: options.hours || 24,
      });

      if (response.success) {
        this.setCachedData(cacheKey, response.data, 15 * 60 * 1000); // 15 minutes
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch predictions');
    } catch (error) {
      console.error('Predictions fetch error:', error);
      throw error;
    }
  }

  async reportIncident(incident: {
    type: 'accident' | 'hazard' | 'construction' | 'congestion';
    severity: 'low' | 'medium' | 'high' | 'critical';
    location: string;
    coordinates: { lat: number; lng: number };
    description: string;
    media?: File[];
  }): Promise<{ id: string; status: string }> {
    try {
      const formData = new FormData();
      formData.append('type', incident.type);
      formData.append('severity', incident.severity);
      formData.append('location', incident.location);
      formData.append('coordinates', JSON.stringify(incident.coordinates));
      formData.append('description', incident.description);

      if (incident.media) {
        incident.media.forEach((file, index) => {
          formData.append(`media_${index}`, file);
        });
      }

      const response = await apiService.post('/incidents/report', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.success) {
        // Clear relevant caches
        this.clearTrafficCaches();
        return response.data;
      }

      throw new Error(response.message || 'Failed to report incident');
    } catch (error) {
      console.error('Incident report error:', error);
      throw error;
    }
  }

  async getTrafficAlerts(zone?: string): Promise<Array<{
    id: string;
    type: 'warning' | 'danger' | 'info';
    title: string;
    message: string;
    zone: string;
    timestamp: Date;
    expiresAt?: Date;
  }>> {
    const cacheKey = `alerts_${zone || 'all'}`;
    const cached = this.getCachedData<any[]>(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiService.get('/traffic/alerts', {
        params: zone ? { zone } : undefined,
      });

      if (response.success) {
        this.setCachedData(cacheKey, response.data, 2 * 60 * 1000); // 2 minutes
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch traffic alerts');
    } catch (error) {
      console.error('Traffic alerts fetch error:', error);
      throw error;
    }
  }

  async getCongestionHotspots(): Promise<Array<{
    id: string;
    zone: string;
    coordinates: { lat: number; lng: number };
    congestion: number;
    radius: number;
    duration: number;
    trend: 'increasing' | 'decreasing' | 'stable';
  }>> {
    const cacheKey = 'congestion_hotspots';
    const cached = this.getCachedData<any[]>(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiService.get('/traffic/hotspots');

      if (response.success) {
        this.setCachedData(cacheKey, response.data, 5 * 60 * 1000); // 5 minutes
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch congestion hotspots');
    } catch (error) {
      console.error('Congestion hotspots fetch error:', error);
      throw error;
    }
  }

  async getTrafficPatterns(options: {
    zone?: string;
    period: 'daily' | 'weekly' | 'monthly';
    metric: 'congestion' | 'speed' | 'volume';
  }): Promise<{
    patterns: Array<{
      time: string;
      value: number;
      confidence: number;
    }>;
    insights: string[];
    recommendations: string[];
  }> {
    const cacheKey = `patterns_${JSON.stringify(options)}`;
    const cached = this.getCachedData<any>(cacheKey);
    if (cached) return cached;

    try {
      const response = await apiService.get('/analytics/patterns', { params: options });

      if (response.success) {
        this.setCachedData(cacheKey, response.data, 30 * 60 * 1000); // 30 minutes
        return response.data;
      }

      throw new Error(response.message || 'Failed to fetch traffic patterns');
    } catch (error) {
      console.error('Traffic patterns fetch error:', error);
      throw error;
    }
  }

  // Cache management
  private clearTrafficCaches() {
    // Clear all traffic-related caches
    for (const key of this.cache.keys()) {
      if (key.startsWith('traffic_') || key.startsWith('stats_') || key.startsWith('routes_')) {
        this.cache.delete(key);
      }
    }
  }

  // Real-time subscription methods
  subscribeToTrafficUpdates(
    zone: string,
    callback: (data: TrafficData) => void,
    onError?: (error: any) => void
  ): () => void {
    const ws = apiService.connectWebSocket(
      (message) => {
        if (message.type === 'traffic_update' && message.zone === zone) {
          callback(message.data);
        }
      },
      onError
    );

    // Send subscription message
    if (ws) {
      ws.send(JSON.stringify({
        type: 'subscribe',
        channel: 'traffic_updates',
        zone,
      }));
    }

    // Return unsubscribe function
    return () => {
      if (ws) {
        ws.send(JSON.stringify({
          type: 'unsubscribe',
          channel: 'traffic_updates',
          zone,
        }));
        ws.close();
      }
    };
  }

  subscribeToIncidentUpdates(
    callback: (incident: any) => void,
    onError?: (error: any) => void
  ): () => void {
    const ws = apiService.connectWebSocket(
      (message) => {
        if (message.type === 'incident_update') {
          callback(message.data);
        }
      },
      onError
    );

    // Send subscription message
    if (ws) {
      ws.send(JSON.stringify({
        type: 'subscribe',
        channel: 'incident_updates',
      }));
    }

    // Return unsubscribe function
    return () => {
      if (ws) {
        ws.send(JSON.stringify({
          type: 'unsubscribe',
          channel: 'incident_updates',
        }));
        ws.close();
      }
    };
  }
}

// Create singleton instance
export const trafficService = new TrafficService();
export default trafficService;
