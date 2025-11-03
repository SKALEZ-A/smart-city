import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/apiService';

interface Incident {
  id: string;
  type: 'accident' | 'construction' | 'hazard' | 'congestion' | 'weather';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location: string;
  coordinates: [number, number];
  reportedAt: Date;
  estimatedResolution: Date;
  status: 'active' | 'resolved' | 'investigating';
  affectedRoutes: string[];
  responders: string[];
  updates: {
    timestamp: Date;
    message: string;
    author: string;
  }[];
}

interface IncidentStats {
  total: number;
  active: number;
  resolved: number;
  critical: number;
  averageResponseTime: number;
}

interface UseIncidentsOptions {
  status?: 'active' | 'resolved' | 'all';
  limit?: number;
  realtime?: boolean;
  refreshInterval?: number;
}

interface UseIncidentsReturn {
  incidents: Incident[] | null;
  stats: IncidentStats | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  lastUpdated: Date | null;
}

export const useIncidents = (
  timeRange: '1h' | '24h' | '7d' = '24h',
  options: UseIncidentsOptions = {}
): UseIncidentsReturn => {
  const [incidents, setIncidents] = useState<Incident[] | null>(null);
  const [stats, setStats] = useState<IncidentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const {
    status = 'active',
    limit = 50,
    realtime = false,
    refreshInterval = 60000, // 1 minute default
  } = options;

  const fetchIncidents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        limit,
      };

      if (status !== 'all') {
        params.status = status;
      }

      // Add time range filter
      const endDate = new Date();
      const startDate = new Date();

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

      params.startDate = startDate.toISOString();
      params.endDate = endDate.toISOString();

      const response = await apiService.getIncidents(params);

      if (response.success) {
        setIncidents(response.data.incidents || response.data);

        // Calculate stats if not provided by API
        if (response.data.stats) {
          setStats(response.data.stats);
        } else {
          const incidentList = response.data.incidents || response.data;
          const calculatedStats: IncidentStats = {
            total: incidentList.length,
            active: incidentList.filter(i => i.status === 'active').length,
            resolved: incidentList.filter(i => i.status === 'resolved').length,
            critical: incidentList.filter(i => i.severity === 'critical').length,
            averageResponseTime: calculateAverageResponseTime(incidentList),
          };
          setStats(calculatedStats);
        }

        setLastUpdated(new Date());
      } else {
        throw new Error(response.message || 'Failed to fetch incidents');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch incidents';
      setError(errorMessage);
      console.error('Incidents fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, [timeRange, status, limit]);

  const refetch = useCallback(async () => {
    await fetchIncidents();
  }, [fetchIncidents]);

  // Initial fetch
  useEffect(() => {
    fetchIncidents();
  }, [fetchIncidents]);

  // Set up real-time updates if requested
  useEffect(() => {
    if (!realtime) return;

    const unsubscribe = apiService.connectWebSocket(
      (message) => {
        if (message.type === 'incident_update') {
          // Handle different types of incident updates
          if (message.action === 'new') {
            setIncidents(prevIncidents => {
              if (!prevIncidents) return [message.data];
              return [message.data, ...prevIncidents].slice(0, limit);
            });
          } else if (message.action === 'update') {
            setIncidents(prevIncidents => {
              if (!prevIncidents) return null;
              return prevIncidents.map(incident =>
                incident.id === message.data.id ? message.data : incident
              );
            });
          } else if (message.action === 'resolve') {
            setIncidents(prevIncidents => {
              if (!prevIncidents) return null;
              return prevIncidents.filter(incident => incident.id !== message.data.id);
            });
          }
          setLastUpdated(new Date());
        }
      },
      (error) => {
        console.error('Real-time incidents error:', error);
        setError('Real-time connection lost');
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [realtime, limit]);

  // Set up periodic refresh
  useEffect(() => {
    if (!realtime) {
      const interval = setInterval(fetchIncidents, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [realtime, fetchIncidents, refreshInterval]);

  return {
    incidents,
    stats,
    loading,
    error,
    refetch,
    lastUpdated,
  };
};

// Helper function to calculate average response time
function calculateAverageResponseTime(incidents: Incident[]): number {
  const resolvedIncidents = incidents.filter(i => i.status === 'resolved');

  if (resolvedIncidents.length === 0) return 0;

  const totalResponseTime = resolvedIncidents.reduce((total, incident) => {
    const responseTime = incident.updates.length > 0
      ? (new Date(incident.updates[0].timestamp).getTime() - incident.reportedAt.getTime()) / (1000 * 60) // minutes
      : 0;
    return total + responseTime;
  }, 0);

  return Math.round(totalResponseTime / resolvedIncidents.length);
}
