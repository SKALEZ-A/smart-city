import { useState, useEffect, useCallback } from 'react';
import { trafficService, TrafficData } from '../services/trafficService';

interface UseTrafficDataOptions {
  zone?: string;
  realtime?: boolean;
  refreshInterval?: number; // in milliseconds
}

interface UseTrafficDataReturn {
  data: TrafficData[] | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  lastUpdated: Date | null;
}

export const useTrafficData = (
  timeRange: '1h' | '24h' | '7d' = '24h',
  options: UseTrafficDataOptions = {}
): UseTrafficDataReturn => {
  const [data, setData] = useState<TrafficData[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const {
    zone,
    realtime = false,
    refreshInterval = 30000, // 30 seconds default
  } = options;

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const endDate = new Date();
      const startDate = new Date();

      // Calculate start date based on time range
      switch (timeRange) {
        case '1h':
          startDate.setHours(endDate.getHours() - 1);
          break;
        case '24h':
          startDate.setDate(endDate.getDate() - 1);
          break;
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
      }

      const trafficData = await trafficService.getTrafficData({
        zone,
        startDate,
        endDate,
        realtime,
      });

      setData(trafficData);
      setLastUpdated(new Date());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch traffic data';
      setError(errorMessage);
      console.error('Traffic data fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [timeRange, zone, realtime]);

  const refetch = useCallback(async () => {
    await fetchData();
  }, [fetchData]);

  // Initial fetch
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set up real-time updates if requested
  useEffect(() => {
    if (!realtime || !zone) return;

    const unsubscribe = trafficService.subscribeToTrafficUpdates(
      zone,
      (newData) => {
        setData(prevData => {
          if (!prevData) return [newData];

          // Replace or add the new data point
          const existingIndex = prevData.findIndex(item => item.id === newData.id);
          if (existingIndex >= 0) {
            const updated = [...prevData];
            updated[existingIndex] = newData;
            return updated;
          } else {
            return [...prevData, newData].slice(-100); // Keep last 100 items
          }
        });
        setLastUpdated(new Date());
      },
      (error) => {
        console.error('Real-time traffic data error:', error);
        setError('Real-time connection lost');
      }
    );

    return unsubscribe;
  }, [realtime, zone]);

  // Set up periodic refresh
  useEffect(() => {
    if (!realtime) {
      const interval = setInterval(fetchData, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [realtime, fetchData, refreshInterval]);

  return {
    data,
    loading,
    error,
    refetch,
    lastUpdated,
  };
};
