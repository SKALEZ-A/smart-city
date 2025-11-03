// Frontend API type definitions
export interface ApiResponse<T = any> {
  status: 'success' | 'error';
  data?: T;
  message?: string;
  timestamp: string;
  requestId: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  meta?: Record<string, any>;
}

export interface ApiError {
  status: 'error';
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
    path: string;
    method: string;
  };
}

export interface ApiRequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD';
  headers?: Record<string, string>;
  params?: Record<string, any>;
  data?: any;
  timeout?: number;
  withCredentials?: boolean;
  responseType?: 'json' | 'text' | 'blob' | 'arraybuffer';
  onUploadProgress?: (progressEvent: any) => void;
  onDownloadProgress?: (progressEvent: any) => void;
  cancelToken?: any;
  signal?: AbortSignal;
}

export interface ApiClientConfig {
  baseURL: string;
  timeout: number;
  headers: Record<string, string>;
  withCredentials: boolean;
  retries: number;
  retryDelay: number;
  interceptors: {
    request: Array<(config: ApiRequestConfig) => ApiRequestConfig | Promise<ApiRequestConfig>>;
    response: Array<(response: ApiResponse) => ApiResponse | Promise<ApiResponse>>;
  };
}

// Authentication API types
export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
  deviceInfo?: {
    userAgent: string;
    ipAddress: string;
    fingerprint: string;
  };
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
  sessionId: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  organization?: string;
  role?: string;
  termsAccepted: boolean;
  marketingConsent?: boolean;
}

export interface RegisterResponse {
  user: User;
  verificationRequired: boolean;
  verificationToken?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
  deviceInfo?: Record<string, any>;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: string;
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  avatar?: string;
  role: string;
  organization?: string;
  department?: string;
  jobTitle?: string;
  permissions: string[];
  preferences: UserPreferences;
  status: 'active' | 'inactive' | 'pending' | 'suspended';
  emailVerified: boolean;
  phoneVerified: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto';
  language: string;
  timezone: string;
  notifications: {
    email: boolean;
    sms: boolean;
    push: boolean;
    alerts: Record<string, boolean>;
    frequency: 'immediate' | 'hourly' | 'daily' | 'weekly';
  };
  dashboard: {
    widgets: string[];
    layout: Record<string, any>;
    refreshInterval: number;
  };
  units: {
    distance: 'metric' | 'imperial';
    speed: 'kmh' | 'mph';
    temperature: 'celsius' | 'fahrenheit';
  };
}

// Traffic API types
export interface TrafficDataRequest {
  intersectionIds?: string[];
  timeRange?: {
    start: string;
    end: string;
    granularity?: string;
  };
  filters?: {
    congestionLevel?: string[];
    vehicleType?: string[];
    weatherCondition?: string[];
  };
  includePredictions?: boolean;
  includeWeather?: boolean;
}

export interface TrafficDataResponse {
  intersections: Array<{
    id: string;
    name: string;
    location: {
      latitude: number;
      longitude: number;
    };
    current: {
      vehicleCount: number;
      averageSpeed: number;
      congestionLevel: string;
      queueLength: number;
      occupancy: number;
      lastUpdate: string;
    };
    predictions?: Array<{
      timestamp: string;
      vehicleCount: number;
      averageSpeed: number;
      congestionLevel: string;
      confidence: number;
    }>;
    historical: Array<{
      timestamp: string;
      vehicleCount: number;
      averageSpeed: number;
      congestionLevel: string;
    }>;
  }>;
  summary: {
    totalIntersections: number;
    averageCongestion: string;
    totalVehicles: number;
    averageSpeed: number;
  };
}

export interface RouteRequest {
  origin: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  destination: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  waypoints?: Array<{
    latitude: number;
    longitude: number;
    stopover?: boolean;
  }>;
  mode?: 'driving' | 'walking' | 'bicycling' | 'transit';
  alternatives?: boolean;
  avoid?: string[];
  units?: 'metric' | 'imperial';
  departureTime?: string;
  arrivalTime?: string;
  trafficModel?: 'best_guess' | 'pessimistic' | 'optimistic';
  transitMode?: string[];
  transitRoutingPreference?: 'less_walking' | 'fewer_transfers';
}

export interface RouteResponse {
  routes: Array<{
    summary: {
      distance: {
        text: string;
        value: number; // meters
      };
      duration: {
        text: string;
        value: number; // seconds
      };
      durationInTraffic?: {
        text: string;
        value: number;
      };
    };
    legs: Array<{
      distance: {
        text: string;
        value: number;
      };
      duration: {
        text: string;
        value: number;
      };
      durationInTraffic?: {
        text: string;
        value: number;
      };
      startLocation: {
        lat: number;
        lng: number;
      };
      endLocation: {
        lat: number;
        lng: number;
      };
      startAddress: string;
      endAddress: string;
      steps: Array<{
        distance: {
          text: string;
          value: number;
        };
        duration: {
          text: string;
          value: number;
        };
        startLocation: {
          lat: number;
          lng: number;
        };
        endLocation: {
          lat: number;
          lng: number;
        };
        htmlInstructions: string;
        maneuver?: string;
        polyline: {
          points: string;
        };
        travelMode: string;
      }>;
      viaWaypoint?: any[];
    }>;
    overviewPolyline: {
      points: string;
    };
    bounds: {
      northeast: {
        lat: number;
        lng: number;
      };
      southwest: {
        lat: number;
        lng: number;
      };
    };
    copyrights: string;
    warnings?: string[];
  }>;
  status: string;
  errorMessage?: string;
}

export interface IncidentReportRequest {
  type: 'accident' | 'construction' | 'hazard' | 'weather' | 'emergency' | 'maintenance' | 'event' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  photos?: File[];
  videos?: File[];
  affectedRoutes?: string[];
  estimatedDuration?: number; // minutes
  contactInfo?: {
    name: string;
    phone: string;
    email: string;
  };
  anonymous?: boolean;
}

export interface IncidentReportResponse {
  id: string;
  status: 'pending' | 'investigating' | 'resolved' | 'rejected';
  referenceNumber: string;
  estimatedResponseTime: number; // minutes
  assignedTo?: string;
  createdAt: string;
  updatedAt: string;
}

// Analytics API types
export interface AnalyticsRequest {
  metrics: string[];
  dimensions: string[];
  filters: Record<string, any>;
  timeRange: {
    start: string;
    end: string;
    granularity: 'minute' | 'hour' | 'day' | 'week' | 'month';
  };
  groupBy?: string[];
  sortBy?: {
    field: string;
    order: 'asc' | 'desc';
  };
  limit?: number;
  offset?: number;
  includeTrends?: boolean;
  includeComparisons?: boolean;
}

export interface AnalyticsResponse {
  data: Array<Record<string, any>>;
  summary: Record<string, any>;
  trends?: {
    direction: 'increasing' | 'decreasing' | 'stable';
    rate: number;
    confidence: number;
  };
  comparisons?: {
    baseline: Record<string, any>;
    current: Record<string, any>;
    difference: Record<string, any>;
    percentageChange: Record<string, any>;
  };
  metadata: {
    totalRecords: number;
    executionTime: number;
    dataFreshness: string;
    cacheHit: boolean;
  };
}

export interface DashboardDataRequest {
  dashboardId: string;
  timeRange?: {
    start: string;
    end: string;
  };
  filters?: Record<string, any>;
  refresh?: boolean;
}

export interface DashboardDataResponse {
  widgets: Array<{
    id: string;
    type: string;
    title: string;
    data: any;
    config: Record<string, any>;
    lastUpdated: string;
    refreshInterval?: number;
  }>;
  summary: {
    totalWidgets: number;
    dataPoints: number;
    lastUpdated: string;
  };
}

// IoT API types
export interface IoTDeviceRequest {
  deviceIds?: string[];
  types?: string[];
  status?: string[];
  location?: {
    latitude: number;
    longitude: number;
    radius: number; // meters
  };
  includeReadings?: boolean;
  timeRange?: {
    start: string;
    end: string;
  };
  limit?: number;
  offset?: number;
}

export interface IoTDeviceResponse {
  devices: Array<{
    id: string;
    name: string;
    type: string;
    status: string;
    location: {
      latitude: number;
      longitude: number;
    };
    lastSeen: string;
    batteryLevel?: number;
    signalStrength?: number;
    firmwareVersion: string;
    sensors: Array<{
      id: string;
      type: string;
      unit: string;
      lastReading: {
        value: number;
        timestamp: string;
        quality: number;
      };
    }>;
    actuators?: Array<{
      id: string;
      type: string;
      state: any;
      lastCommand: {
        command: string;
        timestamp: string;
        result: string;
      };
    }>;
  }>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface IoTCommandRequest {
  deviceId: string;
  actuatorId: string;
  command: string;
  parameters?: Record<string, any>;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  timeout?: number; // seconds
  scheduledTime?: string;
}

export interface IoTCommandResponse {
  commandId: string;
  status: 'queued' | 'executing' | 'completed' | 'failed' | 'timeout';
  deviceId: string;
  actuatorId: string;
  result?: any;
  error?: string;
  executedAt?: string;
  completedAt?: string;
  duration?: number;
}

// Notification API types
export interface NotificationRequest {
  userId?: string;
  types?: string[];
  status?: 'unread' | 'read' | 'archived';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  limit?: number;
  offset?: number;
}

export interface NotificationResponse {
  notifications: Array<{
    id: string;
    type: 'alert' | 'info' | 'warning' | 'error' | 'success';
    title: string;
    message: string;
    data?: Record<string, any>;
    priority: string;
    read: boolean;
    readAt?: string;
    actionRequired: boolean;
    actionUrl?: string;
    expiresAt?: string;
    createdAt: string;
  }>;
  summary: {
    total: number;
    unread: number;
    urgent: number;
  };
}

export interface NotificationUpdateRequest {
  notificationIds: string[];
  action: 'mark_read' | 'mark_unread' | 'archive' | 'delete';
}

// System API types
export interface SystemHealthResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  services: Array<{
    name: string;
    status: 'healthy' | 'degraded' | 'unhealthy';
    uptime: number;
    responseTime: number;
    errorRate: number;
    lastChecked: string;
  }>;
  metrics: {
    cpu: {
      usage: number;
      cores: number;
    };
    memory: {
      used: number;
      total: number;
      usage: number;
    };
    disk: {
      used: number;
      total: number;
      usage: number;
    };
    network: {
      inbound: number;
      outbound: number;
      connections: number;
    };
  };
}

export interface SystemMetricsRequest {
  metrics: string[];
  timeRange: {
    start: string;
    end: string;
    granularity: '1m' | '5m' | '1h' | '1d';
  };
  filters?: Record<string, any>;
}

export interface SystemMetricsResponse {
  metrics: Array<{
    name: string;
    timestamp: string;
    value: number;
    tags: Record<string, string>;
    metadata?: Record<string, any>;
  }>;
  aggregations: {
    avg: Record<string, number>;
    min: Record<string, number>;
    max: Record<string, number>;
    percentiles: {
      p50: Record<string, number>;
      p95: Record<string, number>;
      p99: Record<string, number>;
    };
  };
}

// File upload types
export interface FileUploadRequest {
  file: File;
  type: 'image' | 'video' | 'document' | 'data';
  category?: string;
  metadata?: Record<string, any>;
  public?: boolean;
  expiration?: string;
}

export interface FileUploadResponse {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  type: string;
  url: string;
  thumbnailUrl?: string;
  metadata: Record<string, any>;
  uploadedAt: string;
  expiresAt?: string;
}

// Search API types
export interface SearchRequest {
  query: string;
  type?: 'traffic' | 'incidents' | 'routes' | 'devices' | 'users' | 'all';
  filters?: Record<string, any>;
  sort?: {
    field: string;
    order: 'asc' | 'desc';
  };
  limit?: number;
  offset?: number;
  highlight?: boolean;
  facets?: string[];
}

export interface SearchResponse {
  results: Array<{
    id: string;
    type: string;
    title: string;
    description?: string;
    location?: {
      latitude: number;
      longitude: number;
    };
    score: number;
    highlights?: Record<string, string[]>;
    metadata: Record<string, any>;
  }>;
  facets?: Record<string, Array<{
    value: string;
    count: number;
  }>>;
  total: number;
  took: number; // milliseconds
  maxScore: number;
}

// Real-time API types
export interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: string;
  sequence: number;
  correlationId?: string;
}

export interface RealTimeSubscription {
  id: string;
  topics: string[];
  filters?: Record<string, any>;
  options?: {
    batch?: boolean;
    batchSize?: number;
    batchInterval?: number;
    compression?: boolean;
  };
}

export interface RealTimeEvent {
  topic: string;
  event: string;
  data: any;
  timestamp: string;
  source: string;
  metadata?: Record<string, any>;
}

// Export/Import API types
export interface ExportRequest {
  type: 'traffic' | 'incidents' | 'analytics' | 'devices' | 'users';
  format: 'json' | 'csv' | 'excel' | 'pdf';
  filters?: Record<string, any>;
  fields?: string[];
  timeRange?: {
    start: string;
    end: string;
  };
  includeMetadata?: boolean;
  compression?: boolean;
}

export interface ExportResponse {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  downloadUrl?: string;
  expiresAt?: string;
  size?: number;
  records?: number;
  error?: string;
}

export interface ImportRequest {
  type: 'traffic' | 'incidents' | 'devices' | 'users';
  format: 'json' | 'csv' | 'excel';
  file: File;
  options?: {
    skipValidation?: boolean;
    updateExisting?: boolean;
    dryRun?: boolean;
    batchSize?: number;
  };
}

export interface ImportResponse {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  records: {
    total: number;
    processed: number;
    successful: number;
    failed: number;
    skipped: number;
  };
  errors?: Array<{
    row: number;
    field: string;
    message: string;
  }>;
  warnings?: string[];
}
