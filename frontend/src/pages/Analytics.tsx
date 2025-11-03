import React, { useState, useEffect } from 'react';
import { DashboardLayout } from '../components/Layout/DashboardLayout';
import { AnalyticsChart } from '../components/Charts/AnalyticsChart';
import { HeatmapChart } from '../components/Charts/HeatmapChart';
import { TrendAnalysis } from '../components/Analytics/TrendAnalysis';
import { PerformanceMetrics } from '../components/Analytics/PerformanceMetrics';
import { ZoneComparison } from '../components/Analytics/ZoneComparison';
import { useAnalyticsData } from '../hooks/useAnalyticsData';
import { useTrafficPatterns } from '../hooks/useTrafficPatterns';

export const Analytics: React.FC = () => {
  const [selectedMetric, setSelectedMetric] = useState<'congestion' | 'speed' | 'volume' | 'incidents'>('congestion');
  const [selectedPeriod, setSelectedPeriod] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('weekly');
  const [selectedZones, setSelectedZones] = useState<string[]>(['all']);

  const { analyticsData, loading, error } = useAnalyticsData(selectedPeriod, selectedMetric);
  const { patterns, loading: patternsLoading } = useTrafficPatterns(selectedPeriod);

  const handleMetricChange = (metric: 'congestion' | 'speed' | 'volume' | 'incidents') => {
    setSelectedMetric(metric);
  };

  const handlePeriodChange = (period: 'daily' | 'weekly' | 'monthly' | 'yearly') => {
    setSelectedPeriod(period);
  };

  const handleZoneSelection = (zones: string[]) => {
    setSelectedZones(zones);
  };

  return (
    <DashboardLayout>
      <div className="analytics-container">
        {/* Header */}
        <div className="analytics-header">
          <h1>Traffic Analytics & Insights</h1>
          <div className="analytics-controls">
            <div className="control-group">
              <label>Metric:</label>
              <select
                value={selectedMetric}
                onChange={(e) => handleMetricChange(e.target.value as any)}
                className="metric-select"
              >
                <option value="congestion">Congestion Level</option>
                <option value="speed">Average Speed</option>
                <option value="volume">Traffic Volume</option>
                <option value="incidents">Incidents</option>
              </select>
            </div>

            <div className="control-group">
              <label>Period:</label>
              <select
                value={selectedPeriod}
                onChange={(e) => handlePeriodChange(e.target.value as any)}
                className="period-select"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>
        </div>

        {/* Performance Overview */}
        <PerformanceMetrics
          data={analyticsData}
          loading={loading}
          error={error}
        />

        {/* Main Analytics Grid */}
        <div className="analytics-grid">
          {/* Trend Analysis */}
          <div className="trend-section">
            <div className="section-header">
              <h2>Trend Analysis</h2>
              <div className="trend-controls">
                <button className="trend-btn active">Historical</button>
                <button className="trend-btn">Predicted</button>
                <button className="trend-btn">Comparative</button>
              </div>
            </div>
            <TrendAnalysis
              data={analyticsData}
              patterns={patterns}
              loading={loading || patternsLoading}
              metric={selectedMetric}
              period={selectedPeriod}
            />
          </div>

          {/* Heatmap Visualization */}
          <div className="heatmap-section">
            <div className="section-header">
              <h2>Traffic Heatmap</h2>
              <div className="heatmap-legend">
                <div className="legend-item">
                  <div className="legend-color low"></div>
                  <span>Low Traffic</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color medium"></div>
                  <span>Medium Traffic</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color high"></div>
                  <span>High Traffic</span>
                </div>
                <div className="legend-item">
                  <div className="legend-color critical"></div>
                  <span>Critical</span>
                </div>
              </div>
            </div>
            <HeatmapChart
              data={analyticsData?.heatmapData}
              loading={loading}
              metric={selectedMetric}
            />
          </div>

          {/* Zone Comparison */}
          <div className="comparison-section">
            <div className="section-header">
              <h2>Zone Comparison</h2>
            </div>
            <ZoneComparison
              data={analyticsData?.zoneData}
              loading={loading}
              selectedZones={selectedZones}
              onZoneSelection={handleZoneSelection}
              metric={selectedMetric}
            />
          </div>

          {/* Detailed Analytics Chart */}
          <div className="detailed-chart-section">
            <div className="section-header">
              <h2>Detailed Analytics</h2>
              <div className="chart-type-controls">
                <button className="chart-type-btn active">Line</button>
                <button className="chart-type-btn">Bar</button>
                <button className="chart-type-btn">Area</button>
              </div>
            </div>
            <AnalyticsChart
              data={analyticsData?.detailedData}
              loading={loading}
              metric={selectedMetric}
              period={selectedPeriod}
              chartType="line"
            />
          </div>
        </div>

        {/* Key Insights */}
        <div className="insights-section">
          <h2>Key Insights</h2>
          <div className="insights-grid">
            <div className="insight-card">
              <div className="insight-icon">📈</div>
              <div className="insight-content">
                <h3>Peak Hours Identified</h3>
                <p>Highest congestion occurs between 8-10 AM and 4-7 PM on weekdays</p>
                <div className="insight-metric">+15% traffic during peak hours</div>
              </div>
            </div>

            <div className="insight-card">
              <div className="insight-icon">🎯</div>
              <div className="insight-content">
                <h3>Most Affected Routes</h3>
                <p>Main Highway and Downtown Expressway show consistent bottlenecks</p>
                <div className="insight-metric">32% of total incidents</div>
              </div>
            </div>

            <div className="insight-card">
              <div className="insight-icon">⚡</div>
              <div className="insight-content">
                <h3>Efficiency Gains</h3>
                <p>AI optimization reduced average travel time by 12% this month</p>
                <div className="insight-metric">45 minutes saved daily</div>
              </div>
            </div>

            <div className="insight-card">
              <div className="insight-icon">🌦️</div>
              <div className="insight-content">
                <h3>Weather Impact</h3>
                <p>Rain and fog increase congestion by 28% on major routes</p>
                <div className="insight-metric">Weather factor: 0.72</div>
              </div>
            </div>
          </div>
        </div>

        {/* Export Options */}
        <div className="export-section">
          <h3>Export Analytics Report</h3>
          <div className="export-buttons">
            <button className="export-btn pdf">Export as PDF</button>
            <button className="export-btn excel">Export as Excel</button>
            <button className="export-btn csv">Export as CSV</button>
            <button className="export-btn json">Export as JSON</button>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
