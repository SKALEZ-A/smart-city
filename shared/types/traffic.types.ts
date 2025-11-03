// Traffic-related type definitions
export type CongestionLevel = 'none' | 'low' | 'medium' | 'high' | 'severe' | 'critical';

export type TrafficFlowDirection = 'north' | 'south' | 'east' | 'west' | 'northeast' | 'northwest' | 'southeast' | 'southwest';

export type VehicleType = 'car' | 'truck' | 'bus' | 'motorcycle' | 'bicycle' | 'pedestrian' | 'emergency' | 'autonomous' | 'electric';

export type SignalState = 'red' | 'yellow' | 'green' | 'flashing_red' | 'flashing_yellow' | 'flashing_green' | 'off' | 'maintenance';

export type LaneType = 'through' | 'left_turn' | 'right_turn' | 'u_turn' | 'bicycle' | 'bus' | 'hov' | 'emergency' | 'reversible';

export type IntersectionType = 'signalized' | 'roundabout' | 'stop_sign' | 'yield_sign' | 'traffic_circle' | 'no_control';

export interface TrafficLane {
  id: string;
  laneNumber: number;
  direction: TrafficFlowDirection;
  type: LaneType;
  width: number; // meters
  isActive: boolean;
  allowedVehicleTypes: VehicleType[];
  currentFlowRate: number; // vehicles per hour
  maxCapacity: number; // vehicles per hour
}

export interface TrafficSignal {
  id: string;
  intersectionId: string;
  signalGroup: string;
  currentState: SignalState;
  greenDuration: number; // seconds
  yellowDuration: number; // seconds
  redDuration: number; // seconds
  cycleLength: number; // total cycle in seconds
  offset: number; // seconds from master clock
  lastUpdate: Date;
  isCoordinated: boolean;
  pedestrianSignal: boolean;
  bicycleSignal: boolean;
  emergencyOverride: boolean;
  maintenanceMode: boolean;
}

export interface TrafficData {
  id: string;
  intersectionId: string;
  timestamp: Date;
  vehicleCount: number;
  averageSpeed: number; // km/h
  congestionLevel: CongestionLevel;
  queueLength: number; // meters
  travelTime: number; // seconds
  density: number; // vehicles per km
  flow: number; // vehicles per hour
  occupancy: number; // percentage
  weatherImpact: number; // 0-1 scale
  eventImpact: number; // 0-1 scale
  seasonalAdjustment: number; // 0-1 scale
  dayOfWeek: number; // 0-6
  hourOfDay: number; // 0-23
  vehicleBreakdown: Record<VehicleType, number>;
  laneData: TrafficLane[];
  signalStates: TrafficSignal[];
  incidentNearby: boolean;
  constructionNearby: boolean;
}

export interface TrafficPrediction {
  id: string;
  intersectionId: string;
  timestamp: Date;
  predictedTimestamp: Date;
  predictionHorizon: number; // minutes ahead
  predictedVehicleCount: number;
  predictedAverageSpeed: number;
  predictedCongestionLevel: CongestionLevel;
  predictedQueueLength: number;
  predictedTravelTime: number;
  confidence: number; // 0-1
  modelUsed: string;
  featuresUsed: string[];
  accuracy: number;
  factors: {
    weather: number;
    events: number;
    historical: number;
    seasonal: number;
    realTime: number;
  };
}

export interface TrafficIncident {
  id: string;
  intersectionId: string;
  type: 'accident' | 'construction' | 'hazard' | 'weather' | 'emergency' | 'maintenance' | 'event' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address: string;
  };
  impactRadius: number; // meters
  affectedLanes: number[];
  estimatedDuration: number; // minutes
  actualDuration?: number; // minutes
  startTime: Date;
  endTime?: Date;
  reportedBy: string;
  verifiedBy?: string;
  status: 'active' | 'resolved' | 'false_alarm';
  vehiclesInvolved: number;
  injuries: number;
  fatalities: number;
  responseTime?: number; // minutes
  containmentTime?: number; // minutes
  trafficDiversion: boolean;
  emergencyServices: boolean;
  media: string[]; // URLs to photos/videos
  updates: IncidentUpdate[];
}

export interface IncidentUpdate {
  id: string;
  incidentId: string;
  timestamp: Date;
  updateType: 'status_change' | 'severity_change' | 'information_update' | 'response_update';
  description: string;
  updatedBy: string;
  attachments?: string[];
}

export interface TrafficPattern {
  id: string;
  intersectionId: string;
  patternType: 'daily' | 'weekly' | 'monthly' | 'seasonal' | 'event_based' | 'weather_based';
  startTime: Date;
  endTime: Date;
  confidence: number;
  features: {
    peakHours: number[];
    lowTrafficHours: number[];
    averageFlow: number;
    maxFlow: number;
    minFlow: number;
    typicalCongestion: CongestionLevel;
    recurringEvents: string[];
    weatherSensitivity: number;
    dayTypePatterns: Record<string, TrafficFlowProfile>;
  };
}

export interface TrafficFlowProfile {
  hour: number;
  averageFlow: number;
  peakFlow: number;
  congestionProbability: number;
  typicalSpeed: number;
  queueLength: number;
  vehicleComposition: Record<VehicleType, number>;
}

export interface TrafficOptimization {
  id: string;
  intersectionId: string;
  timestamp: Date;
  optimizationType: 'signal_timing' | 'lane_assignment' | 'routing' | 'coordination' | 'emergency';
  currentState: TrafficData;
  optimizedState: TrafficData;
  expectedImprovement: {
    congestionReduction: number; // percentage
    travelTimeReduction: number; // seconds
    throughputIncrease: number; // vehicles per hour
    emissionsReduction: number; // kg CO2
    fuelSavings: number; // liters
  };
  confidence: number;
  implementationTime: number; // seconds
  duration: number; // minutes
  rollbackPlan: TrafficData;
  monitoring: boolean;
  status: 'proposed' | 'approved' | 'implemented' | 'monitoring' | 'completed' | 'failed';
}

export interface TrafficMetrics {
  intersectionId: string;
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
    optimizationCount: number;
  };
  performance: {
    levelOfService: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
    congestionIndex: number; // 0-1
    reliabilityIndex: number;
    efficiencyIndex: number;
    safetyIndex: number;
  };
  trends: {
    congestionTrend: 'improving' | 'stable' | 'worsening';
    speedTrend: 'improving' | 'stable' | 'worsening';
    incidentTrend: 'improving' | 'stable' | 'worsening';
  };
  benchmarks: {
    targetCongestionReduction: number;
    targetTravelTimeReduction: number;
    targetIncidentResponse: number;
  };
}

export interface TrafficSimulation {
  id: string;
  name: string;
  description: string;
  intersectionId: string;
  scenario: 'normal' | 'peak_hour' | 'incident' | 'construction' | 'weather' | 'event';
  parameters: {
    duration: number; // minutes
    vehicleGeneration: 'realistic' | 'uniform' | 'peak_distribution';
    driverBehavior: 'aggressive' | 'normal' | 'cautious' | 'mixed';
    signalTiming: 'current' | 'optimized' | 'adaptive';
    weather: string;
    incidents: TrafficIncident[];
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
  createdAt: Date;
  completedAt?: Date;
  status: 'running' | 'completed' | 'failed';
}
