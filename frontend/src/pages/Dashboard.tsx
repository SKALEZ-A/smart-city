import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/Layout/DashboardLayout';
import { TrafficMap } from '../components/Map/TrafficMap';
import { RealTimeStats } from '../components/Dashboard/RealTimeStats';
import { PredictionChart } from '../components/Charts/PredictionChart';
import { IncidentList } from '../components/Incidents/IncidentList';
import { useTrafficData } from '../hooks/useTrafficData';
import { usePredictions } from '../hooks/usePredictions';
import { useIncidents } from '../hooks/useIncidents';

export const Dashboard: React.FC = () => {
  const [selectedTimeRange, setSelectedTimeRange] = useState<'1h' | '24h' | '7d'>('24h');
  const [selectedZone, setSelectedZone] = useState<string>('all');

  const { trafficData, loading: trafficLoading, error: trafficError } = useTrafficData(selectedTimeRange);
  const { predictions, loading: predictionsLoading } = usePredictions(selectedTimeRange);
  const { incidents, loading: incidentsLoading } = useIncidents(selectedTimeRange);

  const handleZoneChange = (zoneId: string) => {
    setSelectedZone(zoneId);
  };

  const handleTimeRangeChange = (timeRange: '1h' | '24h' | '7d') => {
    setSelectedTimeRange(timeRange);
  };

  return (
    <DashboardLayout>
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <h1>Smart City Traffic Dashboard</h1>
          <div className="dashboard-controls">
            <select
              value={selectedTimeRange}
              onChange={(e) => handleTimeRangeChange(e.target.value as '1h' | '24h' | '7d')}
              className="time-range-select"
            >
              <option value="1h">Last Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
            </select>
          </div>
        </div>

        {/* Real-time Statistics */}
        <RealTimeStats
          trafficData={trafficData}
          loading={trafficLoading}
          error={trafficError}
        />

        {/* Main Content Grid */}
        <div className="dashboard-grid">
          {/* Traffic Map */}
          <div className="map-section">
            <div className="section-header">
              <h2>Live Traffic Map</h2>
              <div className="map-controls">
                <button
                  onClick={() => handleZoneChange('all')}
                  className={selectedZone === 'all' ? 'active' : ''}
                >
                  All Zones
                </button>
                <button
                  onClick={() => handleZoneChange('downtown')}
                  className={selectedZone === 'downtown' ? 'active' : ''}
                >
                  Downtown
                </button>
                <button
                  onClick={() => handleZoneChange('residential')}
                  className={selectedZone === 'residential' ? 'active' : ''}
                >
                  Residential
                </button>
              </div>
            </div>
            <TrafficMap
              trafficData={trafficData}
              selectedZone={selectedZone}
              onZoneChange={handleZoneChange}
            />
          </div>

          {/* Prediction Chart */}
          <div className="prediction-section">
            <div className="section-header">
              <h2>Traffic Predictions</h2>
            </div>
            <PredictionChart
              predictions={predictions}
              loading={predictionsLoading}
              timeRange={selectedTimeRange}
            />
          </div>

          {/* Incidents Panel */}
          <div className="incidents-section">
            <div className="section-header">
              <h2>Active Incidents</h2>
            </div>
            <IncidentList
              incidents={incidents}
              loading={incidentsLoading}
              maxItems={10}
            />
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="performance-metrics">
          <div className="metric-card">
            <h3>Average Travel Time</h3>
            <div className="metric-value">
              {trafficData?.averageTravelTime ? `${trafficData.averageTravelTime} min` : '--'}
            </div>
            <div className="metric-change positive">
              -5.2% from yesterday
            </div>
          </div>

          <div className="metric-card">
            <h3>Traffic Flow Efficiency</h3>
            <div className="metric-value">
              {trafficData?.efficiency ? `${trafficData.efficiency}%` : '--'}
            </div>
            <div className="metric-change positive">
              +2.1% improvement
            </div>
          </div>

          <div className="metric-card">
            <h3>Incident Response Time</h3>
            <div className="metric-value">
              {incidents?.averageResponseTime ? `${incidents.averageResponseTime} min` : '--'}
            </div>
            <div className="metric-change negative">
              +8.3% from last week
            </div>
          </div>

          <div className="metric-card">
            <h3>AI Prediction Accuracy</h3>
            <div className="metric-value">
              {predictions?.accuracy ? `${predictions.accuracy}%` : '--'}
            </div>
            <div className="metric-change positive">
              +1.5% this month
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
