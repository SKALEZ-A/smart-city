import React, { useEffect, useRef, useState, useCallback } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { TrafficData, Intersection } from '../types/traffic';
import { useTrafficData } from '../hooks/useTrafficData';
import { TrafficLegend } from './TrafficLegend';
import { MapControls } from './MapControls';
import { IntersectionDetails } from './IntersectionDetails';
import { RealTimeUpdates } from './RealTimeUpdates';

interface TrafficMapProps {
  className?: string;
  onIntersectionSelect?: (intersection: Intersection) => void;
  selectedIntersection?: Intersection | null;
  showControls?: boolean;
  enableRealTime?: boolean;
}

export const TrafficMap: React.FC<TrafficMapProps> = ({
  className = '',
  onIntersectionSelect,
  selectedIntersection,
  showControls = true,
  enableRealTime = true
}) => {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [hoveredIntersection, setHoveredIntersection] = useState<Intersection | null>(null);

  const {
    trafficData,
    intersections,
    loading,
    error,
    refreshData,
    subscribeToUpdates
  } = useTrafficData();

  // Initialize map
  useEffect(() => {
    if (!mapContainer.current) return;

    // Initialize Mapbox
    mapboxgl.accessToken = process.env.REACT_APP_MAPBOX_TOKEN || '';

    map.current = new mapboxgl.Map({
      container: mapContainer.current,
      style: 'mapbox://styles/mapbox/streets-v11',
      center: [-74.0060, 40.7128], // New York City center
      zoom: 12,
      pitch: 45,
      bearing: 0
    });

    // Add navigation controls
    map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    map.current.addControl(new mapboxgl.FullscreenControl(), 'top-right');

    // Add scale control
    map.current.addControl(new mapboxgl.ScaleControl(), 'bottom-left');

    // Handle map load
    map.current.on('load', () => {
      setMapLoaded(true);
      initializeMapLayers();
    });

    // Handle intersection hover
    map.current.on('mouseenter', 'intersections', (e) => {
      if (e.features && e.features[0]) {
        const intersectionId = e.features[0].properties?.id;
        const intersection = intersections.find(i => i.id === intersectionId);
        if (intersection) {
          setHoveredIntersection(intersection);
          map.current!.getCanvas().style.cursor = 'pointer';
        }
      }
    });

    map.current.on('mouseleave', 'intersections', () => {
      setHoveredIntersection(null);
      map.current!.getCanvas().style.cursor = '';
    });

    // Handle intersection click
    map.current.on('click', 'intersections', (e) => {
      if (e.features && e.features[0] && onIntersectionSelect) {
        const intersectionId = e.features[0].properties?.id;
        const intersection = intersections.find(i => i.id === intersectionId);
        if (intersection) {
          onIntersectionSelect(intersection);
        }
      }
    });

    // Cleanup
    return () => {
      if (map.current) {
        map.current.remove();
      }
    };
  }, [intersections, onIntersectionSelect]);

  // Initialize map layers for traffic data
  const initializeMapLayers = useCallback(() => {
    if (!map.current) return;

    // Add traffic data source
    map.current.addSource('traffic-data', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: trafficData.map(data => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [data.longitude, data.latitude]
          },
          properties: {
            id: data.intersectionId,
            congestionLevel: data.congestionLevel,
            vehicleCount: data.vehicleCount,
            averageSpeed: data.averageSpeed,
            travelTime: data.travelTime,
            incidentDetected: data.incidentDetected
          }
        }))
      }
    });

    // Add intersection markers
    map.current.addSource('intersections', {
      type: 'geojson',
      data: {
        type: 'FeatureCollection',
        features: intersections.map(intersection => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [intersection.longitude, intersection.latitude]
          },
          properties: {
            id: intersection.id,
            name: intersection.name,
            status: intersection.status,
            trafficLightCount: intersection.trafficLightCount,
            cameraCount: intersection.cameraCount,
            sensorCount: intersection.sensorCount
          }
        }))
      }
    });

    // Add traffic flow layer
    map.current.addLayer({
      id: 'traffic-flow',
      type: 'circle',
      source: 'traffic-data',
      paint: {
        'circle-radius': [
          'interpolate',
          ['linear'],
          ['get', 'vehicleCount'],
          0, 8,
          50, 12,
          100, 16,
          200, 20
        ],
        'circle-color': [
          'match',
          ['get', 'congestionLevel'],
          'low', '#10B981',      // Green
          'medium', '#F59E0B',   // Yellow
          'high', '#EF4444',     // Red
          'severe', '#7C2D12',   // Dark red
          '#6B7280'             // Gray fallback
        ],
        'circle-opacity': 0.8,
        'circle-stroke-width': 2,
        'circle-stroke-color': '#FFFFFF'
      }
    });

    // Add intersection markers
    map.current.addLayer({
      id: 'intersections',
      type: 'symbol',
      source: 'intersections',
      layout: {
        'icon-image': 'marker-15',
        'icon-size': 1.5,
        'icon-allow-overlap': true,
        'text-field': ['get', 'name'],
        'text-size': 12,
        'text-offset': [0, 1.5],
        'text-anchor': 'top',
        'text-allow-overlap': false
      },
      paint: {
        'icon-color': [
          'match',
          ['get', 'status'],
          'active', '#3B82F6',
          'inactive', '#6B7280',
          'maintenance', '#F59E0B',
          '#6B7280'
        ]
      }
    });

    // Add incident markers for traffic data with incidents
    const incidentFeatures = trafficData
      .filter(data => data.incidentDetected)
      .map(data => ({
        type: 'Feature' as const,
        geometry: {
          type: 'Point' as const,
          coordinates: [data.longitude, data.latitude] as [number, number]
        },
        properties: {
          intersectionId: data.intersectionId,
          incidentType: data.incidentType
        }
      }));

    if (incidentFeatures.length > 0) {
      map.current.addSource('incidents', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: incidentFeatures
        }
      });

      map.current.addLayer({
        id: 'incidents',
        type: 'symbol',
        source: 'incidents',
        layout: {
          'icon-image': 'fire-station-15',
          'icon-size': 1.2
        },
        paint: {
          'icon-color': '#EF4444'
        }
      });
    }
  }, [trafficData, intersections]);

  // Update map data when traffic data changes
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    const source = map.current.getSource('traffic-data') as mapboxgl.GeoJSONSource;
    if (source) {
      source.setData({
        type: 'FeatureCollection',
        features: trafficData.map(data => ({
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [data.longitude, data.latitude]
          },
          properties: {
            id: data.intersectionId,
            congestionLevel: data.congestionLevel,
            vehicleCount: data.vehicleCount,
            averageSpeed: data.averageSpeed,
            travelTime: data.travelTime,
            incidentDetected: data.incidentDetected
          }
        }))
      });
    }
  }, [trafficData, mapLoaded]);

  // Subscribe to real-time updates
  useEffect(() => {
    if (enableRealTime && mapLoaded) {
      const unsubscribe = subscribeToUpdates();
      return unsubscribe;
    }
  }, [enableRealTime, mapLoaded, subscribeToUpdates]);

  // Handle selected intersection highlight
  useEffect(() => {
    if (!map.current || !mapLoaded) return;

    // Remove existing highlight
    if (map.current.getLayer('selected-intersection')) {
      map.current.removeLayer('selected-intersection');
    }
    if (map.current.getSource('selected-intersection')) {
      map.current.removeSource('selected-intersection');
    }

    if (selectedIntersection) {
      map.current.addSource('selected-intersection', {
        type: 'geojson',
        data: {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: [selectedIntersection.longitude, selectedIntersection.latitude]
          },
          properties: {}
        }
      });

      map.current.addLayer({
        id: 'selected-intersection',
        type: 'circle',
        source: 'selected-intersection',
        paint: {
          'circle-radius': 25,
          'circle-color': '#3B82F6',
          'circle-opacity': 0.3,
          'circle-stroke-width': 3,
          'circle-stroke-color': '#1D4ED8'
        }
      });

      // Fly to selected intersection
      map.current.flyTo({
        center: [selectedIntersection.longitude, selectedIntersection.latitude],
        zoom: 15,
        duration: 2000
      });
    }
  }, [selectedIntersection, mapLoaded]);

  const handleRefresh = useCallback(async () => {
    await refreshData();
  }, [refreshData]);

  if (error) {
    return (
      <div className={`flex items-center justify-center h-96 bg-red-50 border border-red-200 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="text-red-500 text-lg font-semibold mb-2">Map Error</div>
          <div className="text-red-600">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Map Container */}
      <div ref={mapContainer} className="w-full h-96 rounded-lg overflow-hidden shadow-lg" />

      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="text-gray-600">Loading traffic data...</span>
          </div>
        </div>
      )}

      {/* Map Controls */}
      {showControls && (
        <div className="absolute top-4 left-4 z-10">
          <MapControls
            onRefresh={handleRefresh}
            onZoomIn={() => map.current?.zoomIn()}
            onZoomOut={() => map.current?.zoomOut()}
            onFitBounds={() => {
              if (intersections.length > 0) {
                const bounds = new mapboxgl.LngLatBounds();
                intersections.forEach(intersection => {
                  bounds.extend([intersection.longitude, intersection.latitude]);
                });
                map.current?.fitBounds(bounds, { padding: 50 });
              }
            }}
          />
        </div>
      )}

      {/* Traffic Legend */}
      <div className="absolute bottom-4 right-4 z-10">
        <TrafficLegend />
      </div>

      {/* Real-time Updates Indicator */}
      {enableRealTime && (
        <div className="absolute top-4 right-4 z-10">
          <RealTimeUpdates isConnected={true} />
        </div>
      )}

      {/* Intersection Details Popup */}
      {(hoveredIntersection || selectedIntersection) && (
        <div className="absolute bottom-4 left-4 z-10 max-w-sm">
          <IntersectionDetails
            intersection={hoveredIntersection || selectedIntersection!}
            trafficData={trafficData.find(d => d.intersectionId === (hoveredIntersection || selectedIntersection)!.id)}
          />
        </div>
      )}
    </div>
  );
};

export default TrafficMap;
