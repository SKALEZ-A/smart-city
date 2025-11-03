import React, { useState, useEffect, useMemo } from 'react';
import { TrafficMap } from './TrafficMap';
import { TrafficStats } from './TrafficStats';
import { CongestionChart } from './CongestionChart';
import { IncidentList } from './IncidentList';
import { PredictionPanel } from './PredictionPanel';
import { EnvironmentalMetrics } from './EnvironmentalMetrics';
import { useTrafficData } from '../hooks/useTrafficData';
import { useIntersectionData } from '../hooks/useIntersectionData';
import { Intersection } from '../types/traffic';
import { DateRangePicker } from './DateRangePicker';
import { DashboardControls } from './DashboardControls';
import { ExportControls } from './ExportControls';

interface TrafficDashboardProps {
  className?: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
  enablePredictions?: boolean;
  showEnvironmental?: boolean;
}

export const TrafficDashboard: React.FC<TrafficDashboardProps> = ({
  className = '',
  autoRefresh = true,
  refreshInterval = 30000, // 30 seconds
  enablePredictions = true,
  showEnvironmental = true
}) => {
  const [selectedIntersection, setSelectedIntersection] = useState<Intersection | null>(null);
  const [dateRange, setDateRange] = useState({
    start: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 hours ago
    end: new Date()
  });
  const [viewMode, setViewMode] = useState<'overview' | 'detailed' | 'analytics'>('overview');
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
    'vehicleCount', 'averageSpeed', 'congestionLevel', 'travelTime'
  ]);

  const {
    trafficData,
    intersections,
    loading,
    error,
    refreshData,
    getHistoricalData
  } = useTrafficData();

  const {
    intersectionDetails,
    loading: intersectionLoading,
    getIntersectionDetails
  } = useIntersectionData();

  // Auto-refresh data
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      refreshData();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, refreshData]);

  // Load intersection details when selected
  useEffect(() => {
    if (selectedIntersection) {
      getIntersectionDetails(selectedIntersection.id);
    }
  }, [selectedIntersection, getIntersectionDetails]);

  // Calculate dashboard metrics
  const dashboardMetrics = useMemo(() => {
    const totalIntersections = intersections.length;
    const activeIntersections = intersections.filter(i => i.status === 'active').length;
    const totalIncidents = trafficData.filter(d => d.incidentDetected).length;
    const averageCongestion = trafficData.length > 0
      ? trafficData.reduce((sum, d) => {
          const levels = { low: 1, medium: 2, high: 3, severe: 4 };
          return sum + (levels[d.congestionLevel as keyof typeof levels] || 0);
        }, 0) / trafficData.length
      : 0;

    const congestionDistribution = trafficData.reduce((acc, d) => {
      acc[d.congestionLevel] = (acc[d.congestionLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalIntersections,
      activeIntersections,
      totalIncidents,
      averageCongestion: Math.round(averageCongestion * 100) / 100,
      congestionDistribution,
      dataFreshness: trafficData.length > 0 ? Math.min(...trafficData.map(d =>
        Date.now() - new Date(d.timestamp).getTime()
      )) : null
    };
  }, [trafficData, intersections]);

  const handleIntersectionSelect = (intersection: Intersection) => {
    setSelectedIntersection(intersection);
  };

  const handleDateRangeChange = (start: Date, end: Date) => {
    setDateRange({ start, end });
    getHistoricalData(start, end);
  };

  const handleExport = (format: 'pdf' | 'csv' | 'json') => {
    // Implement export functionality
    console.log(`Exporting data in ${format} format`);
  };

  const handleViewModeChange = (mode: 'overview' | 'detailed' | 'analytics') => {
    setViewMode(mode);
  };

  const handleMetricToggle = (metric: string) => {
    setSelectedMetrics(prev =>
      prev.includes(metric)
        ? prev.filter(m => m !== metric)
        : [...prev, metric]
    );
  };

  return (
    <div className={`min-h-screen bg-gray-50 ${className}`}>
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Smart City Traffic Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">
                Real-time traffic monitoring and optimization
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <DateRangePicker
                startDate={dateRange.start}
                endDate={dateRange.end}
                onChange={handleDateRangeChange}
              />
              <ExportControls onExport={handleExport} />
              <DashboardControls
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                selectedMetrics={selectedMetrics}
                onMetricToggle={handleMetricToggle}
                autoRefresh={autoRefresh}
                onRefresh={refreshData}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Stats and Controls */}
          <div className="lg:col-span-1 space-y-6">
            <TrafficStats
              metrics={dashboardMetrics}
              loading={loading}
            />

            {selectedIntersection && (
              <div className="bg-white rounded-lg shadow p-4">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  Selected Intersection
                </h3>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-900">
                    {selectedIntersection.name}
                  </p>
                  <p className="text-xs text-gray-600">
                    Status: <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                      selectedIntersection.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : selectedIntersection.status === 'maintenance'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedIntersection.status}
                    </span>
                  </p>
                  <div className="text-xs text-gray-600">
                    <p>Traffic Lights: {selectedIntersection.trafficLightCount}</p>
                    <p>Cameras: {selectedIntersection.cameraCount}</p>
                    <p>Sensors: {selectedIntersection.sensorCount}</p>
                  </div>
                </div>
              </div>
            )}

            {enablePredictions && (
              <PredictionPanel
                intersectionId={selectedIntersection?.id}
                predictions={[]} // Will be populated from API
              />
            )}
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6">
            {/* Traffic Map */}
            <div className="bg-white rounded-lg shadow">
              <div className="p-4 border-b border-gray-200">
                <h2 className="text-lg font-semibold text-gray-900">Traffic Map</h2>
                <p className="text-sm text-gray-600">Real-time traffic visualization</p>
              </div>
              <div className="p-4">
                <TrafficMap
                  onIntersectionSelect={handleIntersectionSelect}
                  selectedIntersection={selectedIntersection}
                  enableRealTime={autoRefresh}
                />
              </div>
            </div>

            {/* Charts and Analytics */}
            {viewMode === 'overview' && (
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <CongestionChart
                  data={trafficData}
                  selectedMetrics={selectedMetrics}
                  dateRange={dateRange}
                />

                <IncidentList
                  incidents={trafficData.filter(d => d.incidentDetected)}
                  onIncidentSelect={(incident) => {
                    // Find intersection for this incident
                    const intersection = intersections.find(i => i.id === incident.intersectionId);
                    if (intersection) {
                      setSelectedIntersection(intersection);
                    }
                  }}
                />
              </div>
            )}

            {viewMode === 'detailed' && selectedIntersection && (
              <div className="space-y-6">
                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    Detailed Analysis - {selectedIntersection.name}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {intersectionDetails && (
                      <>
                        <div className="bg-blue-50 p-4 rounded-lg">
                          <h4 className="text-sm font-medium text-blue-900 mb-2">
                            Current Traffic
                          </h4>
                          <p className="text-2xl font-bold text-blue-600">
                            {intersectionDetails.currentTraffic?.vehicleCount || 0}
                          </p>
                          <p className="text-sm text-blue-700">vehicles</p>
                        </div>

                        <div className="bg-green-50 p-4 rounded-lg">
                          <h4 className="text-sm font-medium text-green-900 mb-2">
                            Average Speed
                          </h4>
                          <p className="text-2xl font-bold text-green-600">
                            {intersectionDetails.currentTraffic?.averageSpeed || 0}
                          </p>
                          <p className="text-sm text-green-700">km/h</p>
                        </div>

                        <div className="bg-yellow-50 p-4 rounded-lg">
                          <h4 className="text-sm font-medium text-yellow-900 mb-2">
                            Travel Time
                          </h4>
                          <p className="text-2xl font-bold text-yellow-600">
                            {intersectionDetails.currentTraffic?.travelTime || 0}
                          </p>
                          <p className="text-sm text-yellow-700">seconds</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <CongestionChart
                  data={trafficData.filter(d => d.intersectionId === selectedIntersection.id)}
                  selectedMetrics={selectedMetrics}
                  dateRange={dateRange}
                  title={`Traffic Trends - ${selectedIntersection.name}`}
                />
              </div>
            )}

            {viewMode === 'analytics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Congestion Analysis
                    </h3>
                    <div className="space-y-4">
                      {Object.entries(dashboardMetrics.congestionDistribution).map(([level, count]) => (
                        <div key={level} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className={`w-4 h-4 rounded mr-3 ${
                              level === 'low' ? 'bg-green-500' :
                              level === 'medium' ? 'bg-yellow-500' :
                              level === 'high' ? 'bg-red-500' :
                              'bg-red-800'
                            }`} />
                            <span className="text-sm font-medium text-gray-900 capitalize">
                              {level}
                            </span>
                          </div>
                          <span className="text-sm text-gray-600">{count} intersections</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {showEnvironmental && (
                    <EnvironmentalMetrics
                      data={trafficData}
                      dateRange={dateRange}
                    />
                  )}
                </div>

                <div className="bg-white rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    System Health
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {Math.round((dashboardMetrics.activeIntersections / dashboardMetrics.totalIntersections) * 100)}%
                      </div>
                      <div className="text-sm text-gray-600">System Uptime</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {dashboardMetrics.dataFreshness
                          ? `${Math.round(dashboardMetrics.dataFreshness / 1000 / 60)}m`
                          : 'N/A'
                        }
                      </div>
                      <div className="text-sm text-gray-600">Data Freshness</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {trafficData.length}
                      </div>
                      <div className="text-sm text-gray-600">Active Sensors</div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="fixed bottom-4 right-4 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded shadow-lg">
          <div className="flex">
            <div className="py-1">
              <svg className="fill-current h-6 w-6 text-red-500 mr-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M2.93 17.07A10 10 0 1 1 17.07 2.93 10 10 0 0 1 2.93 17.07zm12.73-1.41A8 8 0 1 0 4.34 4.34a8 8 0 0 0 11.32 11.32zM9 11V9h2v6H9v-4zm0-6h2v2H9V5z"/>
              </svg>
            </div>
            <div>
              <p className="font-bold">Error</p>
              <p className="text-sm">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrafficDashboard;
