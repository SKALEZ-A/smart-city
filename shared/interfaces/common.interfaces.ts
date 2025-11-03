// Common interfaces used across the application
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export interface AuditableEntity extends BaseEntity {
  createdBy: string;
  updatedBy: string;
  deletedAt?: Date;
  deletedBy?: string;
}

export interface GeoEntity extends BaseEntity {
  latitude: number;
  longitude: number;
  altitude?: number;
  geohash?: string;
}

export interface TimeSeriesEntity extends BaseEntity {
  timestamp: Date;
  interval?: string; // '1m', '5m', '1h', '1d'
  quality?: number; // 0-1
}

export interface ConfigurableEntity extends BaseEntity {
  config: Record<string, any>;
  metadata: Record<string, any>;
  tags: string[];
}

export interface SearchableEntity extends BaseEntity {
  name: string;
  description?: string;
  category?: string;
  keywords: string[];
  searchableText: string;
}

export interface VersionedEntity extends BaseEntity {
  version: string;
  previousVersion?: string;
  isLatest: boolean;
  publishedAt?: Date;
  deprecatedAt?: Date;
}

export interface StatusTrackedEntity extends BaseEntity {
  status: string;
  statusUpdatedAt: Date;
  statusReason?: string;
  isActive: boolean;
}

export interface OwnedEntity extends BaseEntity {
  ownerId: string;
  organizationId?: string;
  permissions: Permission[];
}

export interface NotifiableEntity extends BaseEntity {
  notificationsEnabled: boolean;
  notificationChannels: string[];
  alertThresholds: AlertThreshold[];
}

export interface MeasurableEntity extends BaseEntity {
  metrics: Metric[];
  benchmarks: Benchmark[];
  kpis: KPI[];
}

export interface CacheableEntity extends BaseEntity {
  cacheKey: string;
  cacheTtl: number;
  lastCached?: Date;
  cacheVersion: string;
}

export interface ValidatableEntity extends BaseEntity {
  isValid: boolean;
  validationErrors: ValidationError[];
  lastValidated?: Date;
  validationRules: ValidationRule[];
}

export interface ExportableEntity extends BaseEntity {
  exportFormats: string[];
  lastExported?: Date;
  exportMetadata: Record<string, any>;
}

export interface ImportableEntity extends BaseEntity {
  importSource?: string;
  importMetadata: Record<string, any>;
  importedAt?: Date;
  importVersion: string;
}

// Common data structures
export interface Coordinate {
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  timestamp?: Date;
}

export interface BoundingBox {
  north: number;
  south: number;
  east: number;
  west: number;
  center: Coordinate;
  area: number;
}

export interface TimeRange {
  start: Date;
  end: Date;
  timezone?: string;
  granularity?: string;
}

export interface DataRange {
  min: number;
  max: number;
  average: number;
  median?: number;
  standardDeviation?: number;
  count: number;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: string;
  order?: 'asc' | 'desc';
  filters?: Record<string, any>;
}

export interface PaginationResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  metadata?: Record<string, any>;
}

export interface FilterOptions {
  field: string;
  operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'nin' | 'contains' | 'regex';
  value: any;
  caseSensitive?: boolean;
}

export interface SortOptions {
  field: string;
  order: 'asc' | 'desc';
  nullsFirst?: boolean;
}

export interface SearchOptions {
  query: string;
  fields?: string[];
  fuzzy?: boolean;
  boost?: Record<string, number>;
  filters?: FilterOptions[];
  sort?: SortOptions[];
  pagination?: PaginationOptions;
}

export interface BulkOperation<T> {
  operation: 'create' | 'update' | 'delete' | 'upsert';
  data: T[];
  options?: {
    skipValidation?: boolean;
    skipHooks?: boolean;
    atomic?: boolean;
    rollbackOnError?: boolean;
  };
}

export interface BulkResult {
  success: boolean;
  processed: number;
  failed: number;
  errors: BulkError[];
  duration: number;
}

export interface BulkError {
  index: number;
  id?: string;
  error: string;
  details?: Record<string, any>;
}

// Validation interfaces
export interface ValidationRule {
  field: string;
  rule: string;
  value?: any;
  message?: string;
  severity: 'error' | 'warning' | 'info';
}

export interface ValidationError {
  field: string;
  code: string;
  message: string;
  value?: any;
  expected?: any;
  received?: any;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  score?: number;
}

// Permission interfaces
export interface Permission {
  resource: string;
  action: string;
  conditions?: Record<string, any>;
  grantedAt: Date;
  expiresAt?: Date;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  hierarchy: number;
  isSystemRole: boolean;
}

export interface Policy {
  id: string;
  name: string;
  description: string;
  rules: PolicyRule[];
  effect: 'allow' | 'deny';
  priority: number;
}

export interface PolicyRule {
  condition: string;
  actions: string[];
  resources: string[];
  effect: 'allow' | 'deny';
}

// Alert and notification interfaces
export interface AlertThreshold {
  metric: string;
  operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'ne';
  value: number;
  duration?: number; // minutes
  severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface Alert {
  id: string;
  name: string;
  description: string;
  condition: AlertThreshold;
  status: 'active' | 'inactive' | 'triggered';
  lastTriggered?: Date;
  cooldown: number; // minutes
  channels: string[];
  recipients: string[];
  template: string;
  metadata: Record<string, any>;
}

export interface Notification {
  id: string;
  type: 'alert' | 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  data?: Record<string, any>;
  read: boolean;
  readAt?: Date;
  expiresAt?: Date;
  actionRequired: boolean;
  actionUrl?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

// Metric and KPI interfaces
export interface Metric {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  tags: Record<string, string>;
  metadata?: Record<string, any>;
}

export interface KPI {
  id: string;
  name: string;
  description: string;
  formula: string;
  target: number;
  current: number;
  trend: 'improving' | 'stable' | 'declining';
  status: 'good' | 'warning' | 'critical';
  lastCalculated: Date;
  calculationPeriod: string;
}

export interface Benchmark {
  name: string;
  value: number;
  source: string;
  percentile: number;
  category: string;
  date: Date;
  metadata: Record<string, any>;
}

// Configuration interfaces
export interface ConfigOption {
  key: string;
  value: any;
  type: 'string' | 'number' | 'boolean' | 'object' | 'array';
  required: boolean;
  default?: any;
  validation?: ValidationRule[];
  description: string;
  category: string;
  sensitive: boolean;
}

export interface ConfigGroup {
  name: string;
  description: string;
  options: ConfigOption[];
  version: string;
  schema: string;
}

// Event interfaces
export interface Event {
  id: string;
  type: string;
  source: string;
  timestamp: Date;
  data: Record<string, any>;
  metadata: Record<string, any>;
  correlationId?: string;
  causationId?: string;
}

export interface EventHandler {
  eventType: string;
  handler: (event: Event) => Promise<void>;
  priority: number;
  filters?: Record<string, any>;
}

export interface EventStream {
  id: string;
  name: string;
  events: Event[];
  position: number;
  filters: Record<string, any>;
  subscribers: EventHandler[];
}

// Error interfaces
export interface AppError extends Error {
  code: string;
  statusCode: number;
  isOperational: boolean;
  details?: Record<string, any>;
  stack?: string;
  timestamp: Date;
  requestId?: string;
  userId?: string;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: Date;
    requestId?: string;
    path?: string;
    method?: string;
  };
}

// Logging interfaces
export interface LogEntry {
  timestamp: Date;
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  message: string;
  context: Record<string, any>;
  userId?: string;
  requestId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  duration?: number;
  error?: Error;
  tags: string[];
}

// Performance interfaces
export interface PerformanceMetric {
  name: string;
  value: number;
  unit: string;
  timestamp: Date;
  tags: Record<string, string>;
  percentiles?: {
    p50: number;
    p95: number;
    p99: number;
  };
}

export interface PerformanceProfile {
  id: string;
  name: string;
  duration: number;
  startTime: Date;
  endTime: Date;
  metrics: PerformanceMetric[];
  bottlenecks: string[];
  recommendations: string[];
  score: number;
}

// API interfaces
export interface APIRequest {
  id: string;
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: any;
  query: Record<string, any>;
  params: Record<string, any>;
  userId?: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
}

export interface APIResponse {
  id: string;
  requestId: string;
  statusCode: number;
  headers: Record<string, string>;
  body?: any;
  duration: number;
  timestamp: Date;
  error?: AppError;
}

// File interfaces
export interface FileInfo {
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  encoding: string;
  extension: string;
  hash: string;
  uploadedAt: Date;
  uploadedBy: string;
  metadata: Record<string, any>;
}

export interface FileUpload {
  fieldname: string;
  originalname: string;
  encoding: string;
  mimetype: string;
  buffer: Buffer;
  size: number;
  filename?: string;
  path?: string;
}

// Cache interfaces
export interface CacheEntry {
  key: string;
  value: any;
  ttl: number;
  createdAt: Date;
  accessedAt: Date;
  accessCount: number;
  size: number;
  tags: string[];
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  totalRequests: number;
  evictions: number;
  memoryUsage: number;
  itemCount: number;
  uptime: number;
}

// Queue interfaces
export interface QueueMessage {
  id: string;
  type: string;
  data: Record<string, any>;
  priority: number;
  delay?: number;
  ttl?: number;
  retryCount: number;
  maxRetries: number;
  createdAt: Date;
  processedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export interface QueueStats {
  name: string;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  throughput: number;
  latency: {
    avg: number;
    p95: number;
    p99: number;
  };
}

// Job interfaces
export interface Job {
  id: string;
  name: string;
  type: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  priority: number;
  data: Record<string, any>;
  result?: any;
  error?: string;
  progress: number;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  duration?: number;
  retryCount: number;
  maxRetries: number;
  timeout?: number;
}

export interface JobQueue {
  name: string;
  concurrency: number;
  jobs: Job[];
  stats: {
    pending: number;
    running: number;
    completed: number;
    failed: number;
    throughput: number;
  };
}
