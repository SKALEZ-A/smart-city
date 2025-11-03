// Geospatial and mapping type definitions
export type CoordinateSystem = 'WGS84' | 'UTM' | 'NAD83' | 'WebMercator';

export type GeometryType = 'Point' | 'LineString' | 'Polygon' | 'MultiPoint' | 'MultiLineString' | 'MultiPolygon' | 'GeometryCollection';

export type MapLayerType = 'traffic' | 'weather' | 'incidents' | 'sensors' | 'infrastructure' | 'boundaries' | 'satellite' | 'terrain' | 'heatmap';

export interface Coordinate {
  latitude: number;
  longitude: number;
  altitude?: number; // meters above sea level
  accuracy?: number; // meters
  timestamp?: Date;
}

export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
  center: Coordinate;
  area: number; // square meters
}

export interface Geometry {
  type: GeometryType;
  coordinates: any; // GeoJSON coordinate format
  bbox?: BoundingBox;
  properties?: Record<string, any>;
}

export interface Intersection {
  id: string;
  name: string;
  location: Coordinate;
  type: 'signalized' | 'roundabout' | 'stop_sign' | 'yield_sign' | 'traffic_circle';
  lanes: Lane[];
  signals: TrafficSignal[];
  connectedRoads: string[]; // road segment IDs
  trafficVolume: {
    daily: number;
    peakHour: number;
    average: number;
  };
  geometry: Geometry;
  metadata: {
    createdAt: Date;
    lastUpdated: Date;
    source: string;
    accuracy: number;
  };
}

export interface Lane {
  id: string;
  intersectionId: string;
  laneNumber: number;
  direction: string;
  type: 'through' | 'left_turn' | 'right_turn' | 'u_turn' | 'bicycle' | 'bus';
  width: number; // meters
  length: number; // meters
  allowedVehicleTypes: string[];
  geometry: Geometry;
}

export interface TrafficSignal {
  id: string;
  intersectionId: string;
  location: Coordinate;
  type: 'vehicle' | 'pedestrian' | 'bicycle';
  state: 'red' | 'yellow' | 'green' | 'flashing';
  timing: {
    green: number;
    yellow: number;
    red: number;
    cycle: number;
  };
  geometry: Geometry;
}

export interface RoadSegment {
  id: string;
  name: string;
  type: 'highway' | 'arterial' | 'collector' | 'local' | 'alley';
  startIntersection: string;
  endIntersection: string;
  length: number; // meters
  lanes: number;
  direction: 'oneway' | 'twoway';
  speedLimit: number; // km/h
  geometry: Geometry;
  properties: {
    surface: 'asphalt' | 'concrete' | 'gravel' | 'dirt';
    condition: 'excellent' | 'good' | 'fair' | 'poor';
    width: number; // meters
    shoulderWidth: number; // meters
  };
  trafficData: {
    averageVolume: number;
    peakVolume: number;
    averageSpeed: number;
    congestionIndex: number;
  };
}

export interface Zone {
  id: string;
  name: string;
  type: 'residential' | 'commercial' | 'industrial' | 'recreational' | 'educational' | 'medical' | 'transportation';
  geometry: Geometry;
  area: number; // square meters
  population: number;
  trafficGenerators: {
    type: 'school' | 'hospital' | 'mall' | 'office' | 'residential' | 'industrial';
    count: number;
    peakHours: number[];
  }[];
  restrictions: {
    parking: boolean;
    speedLimit: number;
    accessHours: string;
    vehicleTypes: string[];
  };
}

export interface SensorLocation {
  id: string;
  type: 'traffic' | 'weather' | 'air_quality' | 'noise' | 'vibration' | 'camera';
  location: Coordinate;
  roadSegmentId?: string;
  intersectionId?: string;
  coverage: {
    radius: number; // meters
    angle: number; // degrees (for directional sensors)
    lanes: number[];
  };
  specifications: {
    accuracy: number;
    range: number;
    samplingRate: number; // Hz
    powerSource: 'grid' | 'solar' | 'battery';
    connectivity: 'wired' | 'wifi' | 'cellular' | 'lora' | 'satellite';
  };
  status: 'operational' | 'maintenance' | 'faulty' | 'offline';
  lastReading: Date;
  geometry: Geometry;
}

export interface RouteSegment {
  id: string;
  startPoint: Coordinate;
  endPoint: Coordinate;
  distance: number; // meters
  duration: number; // seconds
  speed: number; // km/h
  congestion: number; // 0-1
  geometry: Geometry;
  instructions: string;
  restrictions: string[];
  alternatives: RouteSegment[];
}

export interface Route {
  id: string;
  name?: string;
  origin: Coordinate;
  destination: Coordinate;
  waypoints: Coordinate[];
  segments: RouteSegment[];
  totalDistance: number; // meters
  totalDuration: number; // seconds
  estimatedDuration: number; // seconds (with traffic)
  trafficDelay: number; // seconds
  fuelConsumption: number; // liters
  emissions: number; // kg CO2
  tollCost?: number; // currency
  preferences: {
    avoidHighways: boolean;
    avoidTolls: boolean;
    avoidFerries: boolean;
    preferScenic: boolean;
    vehicleType: string;
  };
  alternatives: Route[];
  createdAt: Date;
}

export interface MapLayer {
  id: string;
  name: string;
  type: MapLayerType;
  visible: boolean;
  opacity: number; // 0-1
  zIndex: number;
  dataSource: string;
  refreshInterval: number; // seconds
  style: {
    color: string;
    weight: number;
    fillColor?: string;
    fillOpacity?: number;
    dashArray?: number[];
  };
  filters: Record<string, any>;
  clustering: boolean;
  popupTemplate: string;
}

export interface MapViewport {
  center: Coordinate;
  zoom: number;
  bounds: BoundingBox;
  bearing: number; // rotation in degrees
  pitch: number; // tilt in degrees
  padding: {
    top: number;
    bottom: number;
    left: number;
    right: number;
  };
}

export interface Geofence {
  id: string;
  name: string;
  geometry: Geometry;
  type: 'speed_zone' | 'no_parking' | 'bus_only' | 'emergency' | 'construction' | 'event';
  properties: {
    speedLimit?: number;
    restrictions: string[];
    schedule?: {
      startTime: string;
      endTime: string;
      daysOfWeek: number[];
    };
    enforcement: 'warning' | 'fine' | 'block';
  };
  active: boolean;
  priority: number;
}

export interface SpatialIndex {
  id: string;
  type: 'quadtree' | 'r-tree' | 'grid' | 'geohash';
  bounds: BoundingBox;
  resolution: number;
  objects: string[]; // IDs of indexed objects
  metadata: {
    totalObjects: number;
    averageDensity: number;
    lastUpdated: Date;
    performance: {
      queryTime: number; // ms
      insertTime: number; // ms
      memoryUsage: number; // bytes
    };
  };
}

export interface ElevationData {
  location: Coordinate;
  elevation: number; // meters
  accuracy: number;
  source: 'satellite' | 'lidar' | 'survey' | 'estimated';
  slope: number; // degrees
  aspect: number; // degrees from north
  hillshade: number; // 0-255
  contour: number; // elevation rounded to nearest contour interval
}

export interface Address {
  id: string;
  formatted: string;
  components: {
    streetNumber?: string;
    streetName?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  coordinate: Coordinate;
  type: 'residential' | 'commercial' | 'poi';
  confidence: number;
  source: string;
}

export interface PointOfInterest {
  id: string;
  name: string;
  type: 'restaurant' | 'gas_station' | 'hospital' | 'school' | 'shopping' | 'parking' | 'attraction' | 'government';
  location: Coordinate;
  address: Address;
  properties: {
    rating?: number;
    priceLevel?: number;
    hours?: string;
    phone?: string;
    website?: string;
    capacity?: number;
    parkingSpaces?: number;
  };
  geometry: Geometry;
}
