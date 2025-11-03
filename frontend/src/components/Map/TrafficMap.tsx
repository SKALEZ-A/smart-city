import React, { useState, useEffect, useRef } from 'react';

interface TrafficData {
  [zoneId: string]: {
    congestion: number;
    speed: number;
    incidents: number;
    coordinates: [number, number];
  };
}

interface TrafficMapProps {
  trafficData: TrafficData | null;
  selectedZone: string;
  onZoneChange: (zoneId: string) => void;
}

export const TrafficMap: React.FC<TrafficMapProps> = ({
  trafficData,
  selectedZone,
  onZoneChange,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapZoom, setMapZoom] = useState(12);
  const [mapCenter, setMapCenter] = useState<[number, number]>([40.7128, -74.0060]); // NYC coordinates
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);
  const [showTrafficLayers, setShowTrafficLayers] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);
  const [showIoTDevices, setShowIoTDevices] = useState(false);

  // Mock zones data - in real app this would come from API
  const zones = {
    downtown: {
      id: 'downtown',
      name: 'Downtown',
      coordinates: [40.7128, -74.0060],
      bounds: [[40.7, -74.02], [40.72, -73.99]],
      congestion: trafficData?.downtown?.congestion || 75,
      speed: trafficData?.downtown?.speed || 25,
      incidents: trafficData?.downtown?.incidents || 3,
    },
    residential: {
      id: 'residential',
      name: 'Residential',
      coordinates: [40.7282, -73.7949],
      bounds: [[40.71, -73.81], [40.74, -73.78]],
      congestion: trafficData?.residential?.congestion || 45,
      speed: trafficData?.residential?.speed || 35,
      incidents: trafficData?.residential?.incidents || 1,
    },
    highway: {
      id: 'highway',
      name: 'Highway 101',
      coordinates: [40.7589, -73.9851],
      bounds: [[40.75, -73.99], [40.77, -73.98]],
      congestion: trafficData?.highway?.congestion || 90,
      speed: trafficData?.highway?.speed || 15,
      incidents: trafficData?.highway?.incidents || 5,
    },
    airport: {
      id: 'airport',
      name: 'Airport Road',
      coordinates: [40.6413, -73.7781],
      bounds: [[40.63, -73.79], [40.65, -73.77]],
      congestion: trafficData?.airport?.congestion || 60,
      speed: trafficData?.airport?.speed || 30,
      incidents: trafficData?.airport?.incidents || 2,
    },
  };

  const getCongestionColor = (congestion: number) => {
    if (congestion < 30) return '#22c55e'; // green
    if (congestion < 60) return '#eab308'; // yellow
    if (congestion < 80) return '#f97316'; // orange
    return '#ef4444'; // red
  };

  const getZoneOpacity = (zoneId: string) => {
    if (selectedZone === 'all') return 0.7;
    return selectedZone === zoneId ? 0.9 : 0.3;
  };

  const handleZoneClick = (zoneId: string) => {
    if (selectedZone === zoneId) {
      onZoneChange('all');
    } else {
      onZoneChange(zoneId);
      setMapCenter(zones[zoneId].coordinates);
    }
  };

  const handleZoomIn = () => {
    setMapZoom(prev => Math.min(prev + 1, 18));
  };

  const handleZoomOut = () => {
    setMapZoom(prev => Math.max(prev - 1, 8));
  };

  return (
    <div className="traffic-map-container">
      {/* Map Controls */}
      <div className="map-controls">
        <div className="zoom-controls">
          <button onClick={handleZoomIn} className="zoom-btn" title="Zoom In">
            +
          </button>
          <div className="zoom-level">{mapZoom}</div>
          <button onClick={handleZoomOut} className="zoom-btn" title="Zoom Out">
            −
          </button>
        </div>

        <div className="layer-controls">
          <button
            onClick={() => setShowTrafficLayers(!showTrafficLayers)}
            className={`layer-btn ${showTrafficLayers ? 'active' : ''}`}
            title="Traffic Layers"
          >
            🚦
          </button>
          <button
            onClick={() => setShowIncidents(!showIncidents)}
            className={`layer-btn ${showIncidents ? 'active' : ''}`}
            title="Incidents"
          >
            🚨
          </button>
          <button
            onClick={() => setShowIoTDevices(!showIoTDevices)}
            className={`layer-btn ${showIoTDevices ? 'active' : ''}`}
            title="IoT Devices"
          >
            📡
          </button>
        </div>
      </div>

      {/* Map Canvas */}
      <div ref={mapRef} className="traffic-map">
        {/* Base Map Layer */}
        <div className="map-base">
          {/* This would be replaced with actual map tiles in production */}
          <div className="map-placeholder">
            <div className="map-grid">
              {/* Grid lines for visual representation */}
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={`h-${i}`} className="grid-line horizontal" style={{ top: `${i * 5}%` }} />
              ))}
              {Array.from({ length: 20 }).map((_, i) => (
                <div key={`v-${i}`} className="grid-line vertical" style={{ left: `${i * 5}%` }} />
              ))}
            </div>

            {/* Zone Polygons */}
            {Object.values(zones).map((zone) => (
              <div
                key={zone.id}
                className={`zone-polygon ${selectedZone === zone.id ? 'selected' : ''} ${hoveredZone === zone.id ? 'hovered' : ''}`}
                style={{
                  backgroundColor: getCongestionColor(zone.congestion),
                  opacity: getZoneOpacity(zone.id),
                  transform: `scale(${selectedZone === zone.id ? 1.05 : 1})`,
                }}
                onClick={() => handleZoneClick(zone.id)}
                onMouseEnter={() => setHoveredZone(zone.id)}
                onMouseLeave={() => setHoveredZone(null)}
              >
                {/* Zone incidents markers */}
                {showIncidents && zone.incidents > 0 && (
                  <div className="zone-incidents">
                    {Array.from({ length: zone.incidents }).map((_, i) => (
                      <div key={i} className="incident-marker">🚨</div>
                    ))}
                  </div>
                )}

                {/* Zone label */}
                <div className="zone-label">
                  <div className="zone-name">{zone.name}</div>
                  <div className="zone-stats">
                    <span className="congestion">{zone.congestion}%</span>
                    <span className="speed">{zone.speed} km/h</span>
                  </div>
                </div>
              </div>
            ))}

            {/* IoT Device markers */}
            {showIoTDevices && (
              <>
                <div className="iot-marker camera" style={{ top: '30%', left: '40%' }}>
                  📹
                  <div className="iot-tooltip">Traffic Camera #TC-001</div>
                </div>
                <div className="iot-marker sensor" style={{ top: '50%', left: '60%' }}>
                  📡
                  <div className="iot-tooltip">Speed Sensor #SS-045</div>
                </div>
                <div className="iot-marker weather" style={{ top: '70%', left: '30%' }}>
                  🌧️
                  <div className="iot-tooltip">Weather Station #WS-012</div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Traffic Flow Lines */}
        {showTrafficLayers && (
          <div className="traffic-flows">
            <svg className="flow-lines" viewBox="0 0 100 100">
              {/* Highway flows */}
              <path
                d="M20,50 Q50,30 80,50"
                stroke="#ef4444"
                strokeWidth="3"
                fill="none"
                className="flow-line highway"
              />
              <path
                d="M20,60 Q50,80 80,60"
                stroke="#22c55e"
                strokeWidth="2"
                fill="none"
                className="flow-line arterial"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Zone Details Panel */}
      {hoveredZone && (
        <div className="zone-details-panel">
          <div className="zone-header">
            <h3>{zones[hoveredZone].name}</h3>
            <div className={`congestion-indicator ${zones[hoveredZone].congestion > 70 ? 'high' : zones[hoveredZone].congestion > 40 ? 'medium' : 'low'}`}>
              {zones[hoveredZone].congestion}% Congested
            </div>
          </div>

          <div className="zone-metrics">
            <div className="metric">
              <span className="metric-label">Average Speed:</span>
              <span className="metric-value">{zones[hoveredZone].speed} km/h</span>
            </div>
            <div className="metric">
              <span className="metric-label">Active Incidents:</span>
              <span className="metric-value">{zones[hoveredZone].incidents}</span>
            </div>
            <div className="metric">
              <span className="metric-label">Traffic Volume:</span>
              <span className="metric-value">High</span>
            </div>
          </div>

          <div className="zone-actions">
            <button className="action-btn">View Details</button>
            <button className="action-btn secondary">Route Optimization</button>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="map-legend">
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#22c55e' }}></div>
          <span>Low Traffic</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#eab308' }}></div>
          <span>Medium Traffic</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#f97316' }}></div>
          <span>High Traffic</span>
        </div>
        <div className="legend-item">
          <div className="legend-color" style={{ backgroundColor: '#ef4444' }}></div>
          <span>Critical</span>
        </div>
      </div>
    </div>
  );
};
