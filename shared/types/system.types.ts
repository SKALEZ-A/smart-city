// System management and infrastructure type definitions
export type SystemStatus = 'operational' | 'degraded' | 'maintenance' | 'outage' | 'unknown';

export type ComponentStatus = 'healthy' | 'warning' | 'critical' | 'unknown' | 'maintenance';

export type EnvironmentType = 'development' | 'staging' | 'production' | 'testing' | 'demo';

export type DeploymentType = 'blue_green' | 'rolling' | 'canary' | 'recreate' | 'stateful';

export type ScalingType = 'horizontal' | 'vertical' | 'auto' | 'manual';

export interface SystemHealth {
  id: string;
  timestamp: Date;
  overall: SystemStatus;
  components: SystemComponent[];
  metrics: SystemMetrics;
  alerts: SystemAlert[];
  uptime: {
    total: number; // seconds
    percentage: number; // last 30 days
    incidents: number;
  };
  performance: {
    responseTime: number; // ms
    throughput: number; // requests/second
    errorRate: number; // percentage
    availability: number; // percentage
  };
}

export interface SystemComponent {
  id: string;
  name: string;
  type: 'api' | 'database' | 'cache' | 'queue' | 'storage' | 'network' | 'compute' | 'load_balancer' | 'monitoring' | 'logging';
  status: ComponentStatus;
  health: {
    responseTime: number;
    errorRate: number;
    throughput: number;
    availability: number;
  };
  dependencies: string[]; // component IDs
  lastChecked: Date;
  version: string;
  location: string; // region/zone
  configuration: Record<string, any>;
}

export interface SystemMetrics {
  infrastructure: {
    cpu: {
      usage: number; // percentage
      cores: number;
      load: number[];
    };
    memory: {
      used: number; // GB
      total: number; // GB
      usage: number; // percentage
    };
    storage: {
      used: number; // GB
      total: number; // GB
      usage: number; // percentage
    };
    network: {
      inbound: number; // Mbps
      outbound: number; // Mbps
      latency: number; // ms
      packetLoss: number; // percentage
    };
  };
  application: {
    requests: {
      total: number;
      perSecond: number;
      responseTime: {
        avg: number;
        p50: number;
        p95: number;
        p99: number;
      };
      errorRate: number;
    };
    database: {
      connections: number;
      queryTime: number;
      slowQueries: number;
      deadlocks: number;
    };
    cache: {
      hitRate: number;
      missRate: number;
      evictionRate: number;
    };
  };
  business: {
    activeUsers: number;
    trafficVolume: number;
    predictions: number;
    incidents: number;
  };
}

export interface SystemAlert {
  id: string;
  timestamp: Date;
  severity: 'info' | 'warning' | 'error' | 'critical';
  component: string;
  message: string;
  description: string;
  value: any;
  threshold: any;
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
  tags: string[];
  metadata: Record<string, any>;
}

export interface SystemConfiguration {
  environment: EnvironmentType;
  version: string;
  build: {
    number: string;
    timestamp: Date;
    commit: string;
    branch: string;
  };
  features: Record<string, boolean>;
  limits: {
    maxConnections: number;
    maxRequestsPerSecond: number;
    maxDataRetention: number; // days
    maxFileSize: number; // MB
  };
  timeouts: {
    request: number; // seconds
    connection: number; // seconds
    session: number; // minutes
  };
  security: {
    encryption: boolean;
    auditLogging: boolean;
    rateLimiting: boolean;
    cors: boolean;
  };
  integrations: {
    database: string;
    cache: string;
    queue: string;
    storage: string;
    monitoring: string;
  };
}

export interface Deployment {
  id: string;
  name: string;
  type: DeploymentType;
  environment: EnvironmentType;
  version: string;
  status: 'planned' | 'in_progress' | 'successful' | 'failed' | 'rolled_back';
  startTime: Date;
  endTime?: Date;
  duration?: number; // seconds
  initiator: string;
  approvers: string[];
  changes: DeploymentChange[];
  rollback: {
    available: boolean;
    executed: boolean;
    success: boolean;
  };
  testing: {
    automated: boolean;
    manual: boolean;
    results: string;
  };
  impact: {
    downtime: number; // seconds
    affectedUsers: number;
    criticalServices: boolean;
  };
}

export interface DeploymentChange {
  type: 'feature' | 'bug_fix' | 'security' | 'performance' | 'infrastructure' | 'configuration';
  component: string;
  description: string;
  risk: 'low' | 'medium' | 'high' | 'critical';
  testing: string;
  rollback: string;
}

export interface ScalingEvent {
  id: string;
  timestamp: Date;
  type: ScalingType;
  component: string;
  action: 'scale_up' | 'scale_down' | 'auto_scale';
  reason: string;
  metrics: {
    current: number;
    target: number;
    threshold: number;
  };
  result: {
    success: boolean;
    previousCapacity: number;
    newCapacity: number;
    duration: number; // seconds
  };
  triggeredBy: 'manual' | 'auto' | 'scheduled' | 'alert';
}

export interface Backup {
  id: string;
  name: string;
  type: 'full' | 'incremental' | 'differential';
  component: string;
  status: 'scheduled' | 'running' | 'completed' | 'failed';
  startTime: Date;
  endTime?: Date;
  size: number; // GB
  location: string;
  retention: number; // days
  verification: {
    performed: boolean;
    success: boolean;
    checksum: string;
  };
  restore: {
    tested: boolean;
    lastTest: Date;
    success: boolean;
  };
}

export interface MaintenanceWindow {
  id: string;
  name: string;
  description: string;
  schedule: {
    startTime: Date;
    endTime: Date;
    timezone: string;
    recurrence: 'once' | 'daily' | 'weekly' | 'monthly';
  };
  components: string[];
  impact: 'none' | 'reduced' | 'full_outage';
  notification: {
    advance: number; // hours
    channels: string[];
    recipients: string[];
  };
  approval: {
    required: boolean;
    approvers: string[];
    status: 'pending' | 'approved' | 'rejected';
  };
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  actualImpact?: {
    downtime: number;
    affectedUsers: number;
    issues: string[];
  };
}

export interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  component: string;
  service: string;
  message: string;
  context: Record<string, any>;
  userId?: string;
  requestId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  stackTrace?: string;
  metadata: {
    environment: string;
    version: string;
    host: string;
    thread: string;
  };
}

export interface PerformanceProfile {
  id: string;
  name: string;
  component: string;
  metrics: {
    timestamp: Date;
    cpu: number;
    memory: number;
    disk: number;
    network: number;
    requests: number;
    responseTime: number;
    errorRate: number;
  }[];
  analysis: {
    bottlenecks: string[];
    recommendations: string[];
    optimization: {
      potential: number; // percentage improvement
      actions: string[];
      priority: 'low' | 'medium' | 'high';
    };
  };
  baseline: {
    established: Date;
    metrics: Record<string, number>;
  };
  trends: {
    direction: 'improving' | 'degrading' | 'stable';
    rate: number;
    predictions: Record<string, number>;
  };
}

export interface ResourceQuota {
  component: string;
  limits: {
    cpu: number; // cores
    memory: number; // GB
    storage: number; // GB
    network: number; // Mbps
    requests: number; // per second
  };
  usage: {
    current: Record<string, number>;
    peak: Record<string, number>;
    average: Record<string, number>;
  };
  alerts: {
    threshold: number; // percentage
    actions: string[];
  };
  enforcement: 'soft' | 'hard' | 'warning';
}

export interface SystemIntegration {
  id: string;
  name: string;
  type: 'api' | 'webhook' | 'database' | 'message_queue' | 'file_transfer' | 'streaming';
  provider: string;
  endpoint: string;
  authentication: {
    type: 'api_key' | 'oauth' | 'basic' | 'certificate';
    credentials: Record<string, string>;
  };
  configuration: Record<string, any>;
  status: 'active' | 'inactive' | 'error' | 'maintenance';
  health: {
    lastCheck: Date;
    status: ComponentStatus;
    responseTime: number;
    errorCount: number;
  };
  usage: {
    requests: number;
    dataTransferred: number; // GB
    errors: number;
  };
  monitoring: {
    enabled: boolean;
    metrics: string[];
    alerts: SystemAlert[];
  };
}

export interface DisasterRecovery {
  id: string;
  name: string;
  type: 'backup' | 'replication' | 'failover' | 'cloud_migration';
  scope: 'component' | 'service' | 'system' | 'region';
  strategy: {
    rto: number; // Recovery Time Objective in minutes
    rpo: number; // Recovery Point Objective in minutes
    method: string;
    automation: boolean;
  };
  resources: {
    primary: string[];
    secondary: string[];
    backup: string[];
  };
  testing: {
    schedule: string;
    lastTest: Date;
    success: boolean;
    report: string;
  };
  status: 'planned' | 'tested' | 'active' | 'failed';
  cost: {
    monthly: number;
    setup: number;
  };
}

export interface ComplianceCheck {
  id: string;
  standard: 'GDPR' | 'HIPAA' | 'SOX' | 'PCI_DSS' | 'ISO27001' | 'NIST' | 'local_regulation';
  component: string;
  requirement: string;
  status: 'compliant' | 'non_compliant' | 'pending' | 'exempted';
  evidence: string[];
  lastChecked: Date;
  nextCheck: Date;
  risk: 'low' | 'medium' | 'high' | 'critical';
  remediation: {
    required: boolean;
    plan: string;
    deadline: Date;
    assignedTo: string;
  };
  audit: {
    auditor: string;
    findings: string;
    recommendations: string;
  };
}
