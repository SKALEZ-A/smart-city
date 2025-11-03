export interface TrafficDataPoint {
  id: string;
  zone: string;
  timestamp: Date;
  speed: number;
  congestion: number;
  volume: number;
  coordinates: {
    lat: number;
    lng: number;
  };
  weather?: {
    temperature: number;
    humidity: number;
    precipitation: number;
    visibility: number;
    windSpeed: number;
    condition: string;
  };
  incidents?: Array<{
    id: string;
    type: string;
    severity: string;
    location: string;
  }>;
  metadata?: Record<string, any>;
  enriched?: Record<string, any>;
  analytics?: {
    trend: 'increasing' | 'decreasing' | 'stable';
    anomaly: boolean;
    prediction: number;
    confidence: number;
  };
}

export interface StreamEvent {
  type: 'dataPointAdded' | 'batchProcessed' | 'batchStored' | 'error';
  timestamp: Date;
  data: any;
  metadata?: Record<string, any>;
}

export interface BatchProcessingResult {
  batchId: string;
  originalSize: number;
  processedSize: number;
  processingTime: number;
  compressionRatio?: number;
  qualityMetrics: {
    completeness: number;
    accuracy: number;
    consistency: number;
  };
  data: TrafficDataPoint[];
}

export interface StreamAnalytics {
  totalDataPoints: number;
  totalBatches: number;
  averageProcessingTime: number;
  throughput: number; // data points per second
  errorRate: number;
  dataQuality: {
    completeness: number;
    accuracy: number;
    timeliness: number;
  };
  performanceMetrics: {
    cpuUsage: number;
    memoryUsage: number;
    diskUsage: number;
  };
  timeWindows: {
    lastHour: number;
    last24Hours: number;
    last7Days: number;
  };
}

export interface StreamFilter {
  zones?: string[];
  timeRange?: {
    start: Date;
    end: Date;
  };
  congestionRange?: {
    min: number;
    max: number;
  };
  speedRange?: {
    min: number;
    max: number;
  };
  volumeRange?: {
    min: number;
    max: number;
  };
  weatherConditions?: string[];
  excludeIncidents?: boolean;
  minQuality?: number;
}

export interface StreamSubscription {
  id: string;
  filters: StreamFilter;
  callback: (data: TrafficDataPoint | BatchProcessingResult) => void;
  options: {
    batchSize?: number;
    realTime?: boolean;
    includeAnalytics?: boolean;
    compression?: boolean;
  };
}

export interface StreamHealthCheck {
  status: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    dataFlow: boolean;
    processing: boolean;
    storage: boolean;
    memory: boolean;
  };
  metrics: {
    uptime: number;
    lastDataReceived: Date;
    queueLength: number;
    errorCount: number;
  };
  recommendations: string[];
}

export interface StreamConfiguration {
  id: string;
  name: string;
  description?: string;
  source: 'iot' | 'cameras' | 'sensors' | 'api' | 'manual';
  destination: 'database' | 'cache' | 'analytics' | 'realtime';
  processing: {
    enabled: boolean;
    batchSize: number;
    flushInterval: number;
    compression: boolean;
    validation: boolean;
    enrichment: boolean;
    analytics: boolean;
  };
  retention: {
    period: number; // in milliseconds
    policy: 'delete' | 'archive' | 'compress';
  };
  monitoring: {
    enabled: boolean;
    metrics: string[];
    alerts: Array<{
      condition: string;
      threshold: number;
      action: string;
    }>;
  };
  security: {
    encryption: boolean;
    accessControl: string[];
    auditLog: boolean;
  };
}

export interface StreamPipeline {
  id: string;
  name: string;
  description?: string;
  stages: Array<{
    id: string;
    name: string;
    type: 'filter' | 'transform' | 'aggregate' | 'enrich' | 'validate' | 'store';
    config: Record<string, any>;
    enabled: boolean;
    order: number;
  }>;
  inputStream: string;
  outputStreams: string[];
  errorHandling: {
    onError: 'skip' | 'retry' | 'fail';
    maxRetries: number;
    deadLetterQueue: string;
  };
  monitoring: {
    enabled: boolean;
    metrics: string[];
  };
}

export interface StreamConnection {
  id: string;
  sourceStream: string;
  destinationStream: string;
  type: 'direct' | 'filtered' | 'transformed' | 'aggregated';
  config: {
    bufferSize: number;
    batchSize: number;
    timeout: number;
    retryPolicy: {
      maxRetries: number;
      backoffMultiplier: number;
    };
  };
  status: 'active' | 'inactive' | 'error';
  metrics: {
    messagesSent: number;
    messagesReceived: number;
    errors: number;
    latency: number;
  };
}

export interface StreamAlert {
  id: string;
  streamId: string;
  type: 'performance' | 'quality' | 'security' | 'operational';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
  actions: Array<{
    type: 'notification' | 'auto_fix' | 'manual_intervention';
    description: string;
    executed: boolean;
    executedAt?: Date;
  }>;
}

export interface StreamBackup {
  id: string;
  streamId: string;
  timestamp: Date;
  type: 'full' | 'incremental';
  size: number;
  location: string;
  checksum: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  metadata: {
    dataPoints: number;
    timeRange: {
      start: Date;
      end: Date;
    };
    compressionRatio: number;
  };
}

export interface StreamReplay {
  id: string;
  streamId: string;
  backupId: string;
  startTime: Date;
  endTime: Date;
  speed: number; // 1x, 2x, etc.
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  currentTimestamp: Date;
  eventsProcessed: number;
  errors: number;
}

export type StreamEventType =
  | 'stream_started'
  | 'stream_stopped'
  | 'batch_processed'
  | 'error_occurred'
  | 'config_updated'
  | 'health_check_failed'
  | 'backup_completed'
  | 'replay_started'
  | 'replay_completed';

export interface StreamEventLog {
  id: string;
  streamId: string;
  type: StreamEventType;
  timestamp: Date;
  data: Record<string, any>;
  severity: 'info' | 'warning' | 'error' | 'critical';
  source: string;
  userId?: string;
}
