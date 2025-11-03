// Frontend traffic type definitions
export interface TrafficMapData {
  id: string;
  latitude: number;
  longitude: number;
  congestionLevel: 'none' | 'low' | 'medium' | 'high' | 'severe' | 'critical';
  vehicleCount: number;
  averageSpeed: number;
  queueLength: number;
  lastUpdate: Date;
  prediction?: {
    congestionLevel: string;
    confidence: number;
    timestamp: Date;
  };
}

export interface TrafficIncident {
  id: string;
  type: 'accident' | 'construction' | 'hazard' | 'weather' | 'emergency';
  severity: 'low' | 'medium' | 'high' | 'critical';
  latitude: number;
  longitude: number;
  description: string;
  startTime: Date;
  endTime?: Date;
  impactRadius: number;
  roadClosed: boolean;
  alternativeRoutes: Route[];
}

export interface Route {
  id: string;
  name: string;
  origin: {
    latitude: number;
    longitude: number;
    address: string;
  };
  destination: {
    latitude: number;
    longitude: number;
    address: string;
  };
  waypoints: Array<{
    latitude: number;
    longitude: number;
    instruction: string;
  }>;
  distance: number; // meters
  duration: number; // seconds
  estimatedDuration: number; // seconds with traffic
  trafficDelay: number; // seconds
  fuelConsumption: number; // liters
  emissions: number; // kg CO2
  tollCost?: number;
  congestionLevel: 'light' | 'moderate' | 'heavy' | 'severe';
  polyline: string; // encoded polyline
}

export interface TrafficPrediction {
  intersectionId: string;
  timestamp: Date;
  predictions: Array<{
    time: Date;
    vehicleCount: number;
    averageSpeed: number;
    congestionLevel: string;
    confidence: number;
  }>;
  factors: {
    weather: number;
    events: number;
    historical: number;
    realTime: number;
  };
}

export interface TrafficAnalytics {
  timeRange: {
    start: Date;
    end: Date;
  };
  summary: {
    totalVehicles: number;
    averageSpeed: number;
    averageTravelTime: number;
    congestionHours: number;
    incidentsCount: number;
    emissions: number;
  };
  trends: {
    congestionTrend: 'improving' | 'stable' | 'worsening';
    speedTrend: 'improving' | 'stable' | 'worsening';
    incidentTrend: 'improving' | 'stable' | 'worsening';
  };
  peakHours: Array<{
    hour: number;
    vehicleCount: number;
    congestionLevel: string;
  }>;
  busiestRoutes: Route[];
}

export interface TrafficAlert {
  id: string;
  type: 'congestion' | 'incident' | 'weather' | 'maintenance' | 'emergency';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location?: {
    latitude: number;
    longitude: number;
    address: string;
  };
  affectedRoutes: string[];
  startTime: Date;
  endTime?: Date;
  acknowledged: boolean;
  actions: Array<{
    label: string;
    action: string;
    url?: string;
  }>;
}

export interface CongestionZone {
  id: string;
  name: string;
  boundary: Array<{
    latitude: number;
    longitude: number;
  }>;
  congestionLevel: 'none' | 'low' | 'medium' | 'high' | 'severe' | 'critical';
  averageSpeed: number;
  vehicleCount: number;
  affectedIntersections: string[];
  trend: 'increasing' | 'stable' | 'decreasing';
  lastUpdate: Date;
}

export interface ParkingSpot {
  id: string;
  latitude: number;
  longitude: number;
  type: 'street' | 'garage' | 'lot';
  status: 'available' | 'occupied' | 'reserved' | 'maintenance';
  pricePerHour?: number;
  restrictions?: string[];
  sensors: Array<{
    id: string;
    type: 'camera' | 'sensor' | 'app';
    lastUpdate: Date;
    confidence: number;
  }>;
}

export interface PublicTransport {
  id: string;
  type: 'bus' | 'train' | 'tram' | 'metro' | 'ferry';
  line: string;
  vehicleId: string;
  currentLocation: {
    latitude: number;
    longitude: number;
  };
  nextStop: {
    id: string;
    name: string;
    arrivalTime: Date;
    delay: number; // seconds
  };
  route: Array<{
    stopId: string;
    name: string;
    latitude: number;
    longitude: number;
    scheduledArrival: Date;
    estimatedArrival: Date;
  }>;
  occupancy: 'low' | 'medium' | 'high' | 'full';
  status: 'on_time' | 'delayed' | 'cancelled' | 'maintenance';
  accessibility: boolean;
  wifi: boolean;
  airConditioning: boolean;
}

export interface EnvironmentalData {
  location: {
    latitude: number;
    longitude: number;
    name: string;
  };
  airQuality: {
    aqi: number;
    category: 'good' | 'moderate' | 'unhealthy_sensitive' | 'unhealthy' | 'very_unhealthy' | 'hazardous';
    pollutants: {
      pm25: number;
      pm10: number;
      o3: number;
      no2: number;
      so2: number;
      co: number;
    };
  };
  noise: {
    level: number; // dB
    category: 'quiet' | 'moderate' | 'loud' | 'very_loud';
  };
  weather: {
    temperature: number;
    humidity: number;
    windSpeed: number;
    precipitation: number;
    visibility: number;
    condition: string;
  };
  timestamp: Date;
}

export interface CitizenReport {
  id: string;
  userId: string;
  type: 'traffic_incident' | 'parking_issue' | 'road_condition' | 'safety_concern' | 'other';
  title: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  photos?: string[];
  videos?: string[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'pending' | 'investigating' | 'resolved' | 'rejected';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignedTo?: string;
  createdAt: Date;
  updatedAt: Date;
  resolution?: {
    action: string;
    completedAt: Date;
    notes: string;
  };
}

export interface TrafficSimulation {
  id: string;
  name: string;
  description: string;
  scenario: {
    type: 'normal' | 'peak_hour' | 'incident' | 'construction' | 'weather' | 'event';
    parameters: Record<string, any>;
  };
  results: {
    totalVehicles: number;
    averageSpeed: number;
    totalTravelTime: number;
    congestionDuration: number;
    emissions: number;
    fuelConsumption: number;
    safetyIncidents: number;
  };
  visualization: {
    congestionMap: any;
    speedHeatmap: any;
    flowAnimation: any;
  };
  createdAt: Date;
  completedAt?: Date;
}

export interface IntersectionControl {
  id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
  };
  signals: Array<{
    id: string;
    direction: string;
    currentState: 'red' | 'yellow' | 'green' | 'flashing';
    timing: {
      green: number;
      yellow: number;
      red: number;
      cycle: number;
    };
    pedestrianSignal: boolean;
    bicycleSignal: boolean;
  }>;
  mode: 'fixed' | 'adaptive' | 'coordinated' | 'emergency';
  coordination: {
    master: boolean;
    offset: number;
    corridor: string;
  };
  sensors: Array<{
    type: 'inductive' | 'camera' | 'radar' | 'bluetooth';
    location: string;
    detection: {
      vehicles: number;
      pedestrians: number;
      bicycles: number;
    };
  }>;
  emergency: {
    active: boolean;
    priorityRoutes: string[];
    preemptTime: number;
  };
  statistics: {
    efficiency: number;
    delay: number;
    throughput: number;
    lastUpdate: Date;
  };
}
