import { useState, useEffect, useCallback } from 'react';
import { trafficService } from '../services/trafficService';

interface PredictionData {
  timestamp: Date;
  predictedCongestion: number;
  actualCongestion?: number;
  confidence: number;
  factors: {
    weather: number;
    timeOfDay: number;
    historical: number;
    events: number;
  };
}

interface PredictionsResult {
  predictions: PredictionData[];
  accuracy: number;
  lastUpdated: Date;
}

interface UsePredictionsOptions {
  zone?: string;
  includeFactors?: boolean;
  refreshInterval?: number;
}

interface UsePredictionsReturn {
  predictions: PredictionsResult | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  lastUpdated: Date | null;
}

export const usePredictions = (
  timeRange: '1h' | '24h' | '7d' = '24h',
  options: UsePredictionsOptions = {}
): UsePredictionsReturn => {
  const [predictions, setPredictions] = useState<PredictionsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const {
    zone,
    includeFactors = true,
    refreshInterval = 300000, // 5 minutes default for predictions
  } = options;

  // Calculate hours based on time range
  const getHoursFromRange = useCallback((range: string) => {
    switch (range) {
      case '1h':
        return 1;
      case '24h':
        return 24;
      case '7d':
        return 168; // 7 days * 24 hours
      default:
        return 24;
    }
  }, []);

  const fetchPredictions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const hours = getHoursFromRange(timeRange);
      const result = await trafficService.getTrafficPredictions({
        zone,
        hours,
        includeFactors,
      });

      setPredictions(result);
      setLastUpdated(new Date());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch predictions';
      setError(errorMessage);
      console.error('Predictions fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [timeRange, zone, includeFactors, getHoursFromRange]);

  const refetch = useCallback(async () => {
    await fetchPredictions();
  }, [fetchPredictions]);

  // Initial fetch
  useEffect(() => {
    fetchPredictions();
  }, [fetchPredictions]);

  // Set up periodic refresh
  useEffect(() => {
    const interval = setInterval(fetchPredictions, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchPredictions, refreshInterval]);

  return {
    predictions,
    loading,
    error,
    refetch,
    lastUpdated,
  };
};
