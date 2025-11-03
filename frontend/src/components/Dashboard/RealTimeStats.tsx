import React, { useState, useEffect } from 'react';

interface TrafficData {
  averageSpeed: number;
  congestionLevel: number;
  activeIncidents: number;
  totalVehicles: number;
  averageTravelTime: number;
  efficiency: number;
}

interface RealTimeStatsProps {
  trafficData: TrafficData | null;
  loading: boolean;
  error: string | null;
}

export const RealTimeStats: React.FC<RealTimeStatsProps> = ({
  trafficData,
  loading,
  error,
}) => {
  const [animatedValues, setAnimatedValues] = useState({
    averageSpeed: 0,
    congestionLevel: 0,
    activeIncidents: 0,
    totalVehicles: 0,
    averageTravelTime: 0,
    efficiency: 0,
  });

  // Animate values when data changes
  useEffect(() => {
    if (trafficData) {
      const duration = 1000; // 1 second animation
      const steps = 60;
      const interval = duration / steps;

      const targetValues = {
        averageSpeed: trafficData.averageSpeed,
        congestionLevel: trafficData.congestionLevel,
        activeIncidents: trafficData.activeIncidents,
        totalVehicles: trafficData.totalVehicles,
        averageTravelTime: trafficData.averageTravelTime,
        efficiency: trafficData.efficiency,
      };

      let step = 0;
      const timer = setInterval(() => {
        step++;
        const progress = step / steps;

        setAnimatedValues({
          averageSpeed: Math.round(targetValues.averageSpeed * progress),
          congestionLevel: Math.round(targetValues.congestionLevel * progress),
          activeIncidents: Math.round(targetValues.activeIncidents * progress),
          totalVehicles: Math.round(targetValues.totalVehicles * progress),
          averageTravelTime: Math.round(targetValues.averageTravelTime * progress),
          efficiency: Math.round(targetValues.efficiency * progress),
        });

        if (step >= steps) {
          clearInterval(timer);
          setAnimatedValues(targetValues);
        }
      }, interval);

      return () => clearInterval(timer);
    }
  }, [trafficData]);

  const getCongestionColor = (level: number) => {
    if (level < 30) return 'low';
    if (level < 70) return 'medium';
    return 'high';
  };

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency > 80) return 'excellent';
    if (efficiency > 60) return 'good';
    if (efficiency > 40) return 'fair';
    return 'poor';
  };

  if (loading) {
    return (
      <div className="real-time-stats loading">
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="stat-card loading">
              <div className="stat-icon loading"></div>
              <div className="stat-content">
                <div className="stat-value loading"></div>
                <div className="stat-label loading"></div>
                <div className="stat-change loading"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="real-time-stats error">
        <div className="error-message">
          <span className="error-icon">⚠️</span>
          <span>Failed to load traffic statistics: {error}</span>
          <button className="retry-btn" onClick={() => window.location.reload()}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="real-time-stats">
      <div className="stats-header">
        <h2>Real-Time Traffic Statistics</h2>
        <div className="stats-meta">
          <span className="last-updated">Last updated: {new Date().toLocaleTimeString()}</span>
          <div className="update-indicator">
            <div className="pulse-dot"></div>
            Live
          </div>
        </div>
      </div>

      <div className="stats-grid">
        {/* Average Speed */}
        <div className="stat-card speed">
          <div className="stat-icon">🚗</div>
          <div className="stat-content">
            <div className="stat-value">{animatedValues.averageSpeed} km/h</div>
            <div className="stat-label">Average Speed</div>
            <div className="stat-change positive">
              <span className="change-icon">↗️</span>
              +2.1 km/h from yesterday
            </div>
          </div>
        </div>

        {/* Congestion Level */}
        <div className={`stat-card congestion ${getCongestionColor(animatedValues.congestionLevel)}`}>
          <div className="stat-icon">🚦</div>
          <div className="stat-content">
            <div className="stat-value">{animatedValues.congestionLevel}%</div>
            <div className="stat-label">Congestion Level</div>
            <div className="stat-change negative">
              <span className="change-icon">↗️</span>
              +5.3% from last hour
            </div>
          </div>
        </div>

        {/* Active Incidents */}
        <div className="stat-card incidents">
          <div className="stat-icon">🚨</div>
          <div className="stat-content">
            <div className="stat-value">{animatedValues.activeIncidents}</div>
            <div className="stat-label">Active Incidents</div>
            <div className="stat-change neutral">
              <span className="change-icon">→</span>
              Same as yesterday
            </div>
          </div>
        </div>

        {/* Total Vehicles */}
        <div className="stat-card vehicles">
          <div className="stat-icon">🚙</div>
          <div className="stat-content">
            <div className="stat-value">{animatedValues.totalVehicles.toLocaleString()}</div>
            <div className="stat-label">Vehicles Monitored</div>
            <div className="stat-change positive">
              <span className="change-icon">↗️</span>
              +8.2% from last week
            </div>
          </div>
        </div>

        {/* Average Travel Time */}
        <div className="stat-card travel-time">
          <div className="stat-icon">⏱️</div>
          <div className="stat-content">
            <div className="stat-value">{animatedValues.averageTravelTime} min</div>
            <div className="stat-label">Avg Travel Time</div>
            <div className="stat-change negative">
              <span className="change-icon">↗️</span>
              +3.1 min from yesterday
            </div>
          </div>
        </div>

        {/* System Efficiency */}
        <div className={`stat-card efficiency ${getEfficiencyColor(animatedValues.efficiency)}`}>
          <div className="stat-icon">⚡</div>
          <div className="stat-content">
            <div className="stat-value">{animatedValues.efficiency}%</div>
            <div className="stat-label">System Efficiency</div>
            <div className="stat-change positive">
              <span className="change-icon">↗️</span>
              +1.8% improvement
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="stats-actions">
        <button className="action-btn primary">
          <span className="action-icon">📊</span>
          View Detailed Report
        </button>
        <button className="action-btn secondary">
          <span className="action-icon">🚨</span>
          Emergency Mode
        </button>
        <button className="action-btn secondary">
          <span className="action-icon">🔄</span>
          Refresh Data
        </button>
      </div>
    </div>
  );
};
