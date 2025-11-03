import { useState, useEffect, useCallback } from 'react';
import { TrafficData, Intersection } from '../types/traffic';
import { trafficAPI } from '../services/trafficAPI';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../redux/store';
import {
  setTrafficData,
  setIntersections,
  setLoading,
  setError,
  updateTrafficData,
  addTrafficData
} from '../redux/slices/trafficSlice';

export interface UseTrafficDataOptions {
  autoRefresh?: boolean;
  refreshInterval?: number;
  enableWebSocket?: boolean;
  cacheData?: boolean;
}

export interface TrafficDataFilters {
  intersectionIds?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  congestionLevels?: string[];
  incidentTypes?: string[];
  timeRange?: {
    start: string; // HH:mm format
    end: string;
  };
}

export const useTrafficData = (options: UseTrafficDataOptions = {}) => {
  const {
    autoRefresh = true,
    refreshInterval = 30000, // 30 seconds
    enableWebSocket = true,
    cacheData = true
  } = options;

  const dispatch = useDispatch();
  const {
    trafficData,
    intersections,
    loading,
    error,
    lastUpdated
  } = useSelector((state: RootState) => state.traffic);

  const [filters, setFilters] = useState<TrafficDataFilters>({});
  const [historicalData, setHistoricalData] = useState<TrafficData[]>([]);
  const [isWebSocketConnected, setIsWebSocketConnected] = useState(false);
  const [dataCache, setDataCache] = useState<Map<string, { data: any; timestamp: number }>>(new Map());

  // Fetch initial data
  const fetchInitialData = useCallback(async () => {
    try {
      dispatch(setLoading(true));
      dispatch(setError(null));

      // Fetch intersections
      const intersectionsData = await trafficAPI.getIntersections();
      dispatch(setIntersections(intersectionsData));

      // Fetch current traffic data
      const trafficDataResponse = await trafficAPI.getTrafficData({
        limit: 100,
        includeIncidents: true,
        includeWeather: true
      });

      dispatch(setTrafficData(trafficDataResponse.data));

      // Cache data if enabled
      if (cacheData) {
        setDataCache(prev => new Map(prev).set('trafficData', {
          data: trafficDataResponse.data,
          timestamp: Date.now()
        }));
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch traffic data';
      dispatch(setError(errorMessage));
      console.error('Error fetching initial data:', err);
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch, cacheData]);

  // Refresh traffic data
  const refreshTrafficData = useCallback(async (force = false) => {
    try {
      // Check cache if not forcing refresh
      if (!force && cacheData) {
        const cached = dataCache.get('trafficData');
        if (cached && Date.now() - cached.timestamp < refreshInterval) {
          dispatch(setTrafficData(cached.data));
          return;
        }
      }

      dispatch(setLoading(true));

      const trafficDataResponse = await trafficAPI.getTrafficData({
        limit: 100,
        includeIncidents: true,
        includeWeather: true,
        ...filters
      });

      dispatch(updateTrafficData(trafficDataResponse.data));

      // Update cache
      if (cacheData) {
        setDataCache(prev => new Map(prev).set('trafficData', {
          data: trafficDataResponse.data,
          timestamp: Date.now()
        }));
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to refresh traffic data';
      dispatch(setError(errorMessage));
      console.error('Error refreshing traffic data:', err);
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch, filters, cacheData, refreshInterval, dataCache]);

  // Get intersection details
  const getIntersectionDetails = useCallback(async (intersectionId: string) => {
    try {
      const cacheKey = `intersection_${intersectionId}`;
      const cached = dataCache.get(cacheKey);

      if (cached && Date.now() - cached.timestamp < 300000) { // 5 minutes
        return cached.data;
      }

      const details = await trafficAPI.getIntersectionDetails(intersectionId);

      // Cache the result
      if (cacheData) {
        setDataCache(prev => new Map(prev).set(cacheKey, {
          data: details,
          timestamp: Date.now()
        }));
      }

      return details;

    } catch (err) {
      console.error(`Error fetching intersection details for ${intersectionId}:`, err);
      throw err;
    }
  }, [cacheData, dataCache]);

  // Get historical data
  const getHistoricalData = useCallback(async (
    startDate: Date,
    endDate: Date,
    granularity: 'hour' | 'day' | 'week' = 'hour'
  ) => {
    try {
      const cacheKey = `historical_${startDate.getTime()}_${endDate.getTime()}_${granularity}`;
      const cached = dataCache.get(cacheKey);

      if (cached && Date.now() - cached.timestamp < 600000) { // 10 minutes
        setHistoricalData(cached.data);
        return cached.data;
      }

      dispatch(setLoading(true));

      const historicalResponse = await trafficAPI.getHistoricalData({
        startDate,
        endDate,
        granularity,
        ...filters
      });

      setHistoricalData(historicalResponse.data);

      // Cache the result
      if (cacheData) {
        setDataCache(prev => new Map(prev).set(cacheKey, {
          data: historicalResponse.data,
          timestamp: Date.now()
        }));
      }

      return historicalResponse.data;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch historical data';
      dispatch(setError(errorMessage));
      console.error('Error fetching historical data:', err);
      return [];
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch, filters, cacheData, dataCache]);

  // Get traffic predictions
  const getTrafficPredictions = useCallback(async (
    intersectionId: string,
    hoursAhead: number = 24
  ) => {
    try {
      const cacheKey = `predictions_${intersectionId}_${hoursAhead}`;
      const cached = dataCache.get(cacheKey);

      if (cached && Date.now() - cached.timestamp < 1800000) { // 30 minutes
        return cached.data;
      }

      const predictions = await trafficAPI.getTrafficPredictions(intersectionId, {
        hoursAhead,
        includeConfidence: true
      });

      // Cache the result
      if (cacheData) {
        setDataCache(prev => new Map(prev).set(cacheKey, {
          data: predictions,
          timestamp: Date.now()
        }));
      }

      return predictions;

    } catch (err) {
      console.error(`Error fetching predictions for ${intersectionId}:`, err);
      return [];
    }
  }, [cacheData, dataCache]);

  // Report incident
  const reportIncident = useCallback(async (incidentData: {
    intersectionId: string;
    type: string;
    description: string;
    severity: 'minor' | 'moderate' | 'major' | 'severe';
    location?: { latitude: number; longitude: number };
  }) => {
    try {
      const result = await trafficAPI.reportIncident(incidentData);

      // Refresh data to show the new incident
      await refreshTrafficData(true);

      return result;

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to report incident';
      dispatch(setError(errorMessage));
      throw err;
    }
  }, [dispatch, refreshTrafficData]);

  // Get route optimization
  const getRouteOptimization = useCallback(async (
    origin: { latitude: number; longitude: number },
    destination: { latitude: number; longitude: number },
    options?: {
      avoidHighways?: boolean;
      avoidTolls?: boolean;
      preferEco?: boolean;
      vehicleType?: 'car' | 'truck' | 'motorcycle';
    }
  ) => {
    try {
      const route = await trafficAPI.getRouteOptimization(origin, destination, options);

      // Cache route for future use
      const cacheKey = `route_${origin.latitude}_${origin.longitude}_${destination.latitude}_${destination.longitude}`;
      if (cacheData) {
        setDataCache(prev => new Map(prev).set(cacheKey, {
          data: route,
          timestamp: Date.now()
        }));
      }

      return route;

    } catch (err) {
      console.error('Error getting route optimization:', err);
      throw err;
    }
  }, [cacheData]);

  // Search intersections
  const searchIntersections = useCallback(async (query: string) => {
    try {
      const results = await trafficAPI.searchIntersections(query);
      return results;
    } catch (err) {
      console.error('Error searching intersections:', err);
      return [];
    }
  }, []);

  // Get nearby intersections
  const getNearbyIntersections = useCallback(async (
    location: { latitude: number; longitude: number },
    radius: number = 2000 // meters
  ) => {
    try {
      const nearby = intersections.filter(intersection => {
        const distance = getDistance(
          location.latitude,
          location.longitude,
          intersection.latitude,
          intersection.longitude
        );
        return distance <= radius;
      });

      // Sort by distance
      return nearby.sort((a, b) => {
        const distA = getDistance(location.latitude, location.longitude, a.latitude, a.longitude);
        const distB = getDistance(location.latitude, location.longitude, b.latitude, b.longitude);
        return distA - distB;
      });

    } catch (err) {
      console.error('Error getting nearby intersections:', err);
      return [];
    }
  }, [intersections]);

  // Subscribe to real-time updates
  const subscribeToUpdates = useCallback(() => {
    if (!enableWebSocket) return () => {};

    try {
      const unsubscribe = trafficAPI.subscribeToRealtimeUpdates((update) => {
        if (update.type === 'traffic_update') {
          dispatch(addTrafficData(update.data));
        } else if (update.type === 'incident_update') {
          // Handle incident updates
          refreshTrafficData();
        }
      });

      setIsWebSocketConnected(true);

      return unsubscribe;

    } catch (err) {
      console.error('Error subscribing to real-time updates:', err);
      setIsWebSocketConnected(false);
      return () => {};
    }
  }, [enableWebSocket, dispatch, refreshTrafficData]);

  // Apply filters
  const applyFilters = useCallback((newFilters: TrafficDataFilters) => {
    setFilters(newFilters);
    // Refresh data with new filters
    refreshTrafficData(true);
  }, [refreshTrafficData]);

  // Clear filters
  const clearFilters = useCallback(() => {
    setFilters({});
    refreshTrafficData(true);
  }, [refreshTrafficData]);

  // Get data statistics
  const getDataStatistics = useCallback(() => {
    if (trafficData.length === 0) {
      return {
        totalIntersections: 0,
        totalReadings: 0,
        averageCongestion: 0,
        incidentCount: 0,
        dataFreshness: 0
      };
    }

    const totalReadings = trafficData.length;
    const totalIntersections = new Set(trafficData.map(d => d.intersectionId)).size;
    const incidentCount = trafficData.filter(d => d.incidentDetected).length;

    const congestionSum = trafficData.reduce((sum, d) => {
      const levels = { low: 1, medium: 2, high: 3, severe: 4 };
      return sum + (levels[d.congestionLevel as keyof typeof levels] || 0);
    }, 0);

    const averageCongestion = congestionSum / totalReadings;

    const dataFreshness = lastUpdated
      ? Date.now() - new Date(lastUpdated).getTime()
      : 0;

    return {
      totalIntersections,
      totalReadings,
      averageCongestion: Math.round(averageCongestion * 100) / 100,
      incidentCount,
      dataFreshness
    };
  }, [trafficData, lastUpdated]);

  // Initialize data fetching
  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // Auto-refresh setup
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshTrafficData();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshTrafficData]);

  // Real-time subscription setup
  useEffect(() => {
    if (enableWebSocket) {
      const unsubscribe = subscribeToUpdates();
      return unsubscribe;
    }
  }, [enableWebSocket, subscribeToUpdates]);

  // Cache cleanup (remove old entries)
  useEffect(() => {
    if (!cacheData) return;

    const cleanup = setInterval(() => {
      const now = Date.now();
      const newCache = new Map();

      dataCache.forEach((value, key) => {
        // Keep data for 1 hour
        if (now - value.timestamp < 3600000) {
          newCache.set(key, value);
        }
      });

      setDataCache(newCache);
    }, 300000); // Clean up every 5 minutes

    return () => clearInterval(cleanup);
  }, [cacheData, dataCache]);

  return {
    // Data
    trafficData,
    intersections,
    historicalData,
    loading,
    error,
    lastUpdated,
    isWebSocketConnected,

    // Actions
    refreshTrafficData,
    getIntersectionDetails,
    getHistoricalData,
    getTrafficPredictions,
    reportIncident,
    getRouteOptimization,
    searchIntersections,
    getNearbyIntersections,

    // Filters
    filters,
    applyFilters,
    clearFilters,

    // Statistics
    getDataStatistics,

    // Cache
    clearCache: () => setDataCache(new Map())
  };
};

// Helper function to calculate distance between two points
function getDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}

export default useTrafficData;
