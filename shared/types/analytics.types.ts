// Analytics and reporting type definitions
export type AnalyticsType = 'traffic' | 'environmental' | 'economic' | 'safety' | 'operational' | 'predictive' | 'comparative' | 'trend' | 'anomaly';

export type ReportFormat = 'pdf' | 'excel' | 'csv' | 'json' | 'html' | 'dashboard' | 'api';

export type TimeGranularity = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year';

export type MetricType = 'count' | 'sum' | 'average' | 'median' | 'min' | 'max' | 'percentile' | 'rate' | 'ratio' | 'trend' | 'variance' | 'correlation';

export type VisualizationType = 'line' | 'bar' | 'pie' | 'scatter' | 'heatmap' | 'histogram' | 'boxplot' | 'area' | 'radar' | 'gauge' | 'table' | 'map' | 'timeline';

export interface AnalyticsQuery {
  id: string;
  name: string;
  description: string;
  type: AnalyticsType;
  dataSource: string;
  filters: {
    timeRange: {
      start: Date;
      end: Date;
      granularity: TimeGranularity;
    };
    spatial: {
      geometry: any; // GeoJSON
      zones: string[];
      radius?: number;
    };
    conditions: {
      field: string;
      operator: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'nin' | 'contains' | 'regex';
      value: any;
    }[];
  };
  aggregations: {
    field: string;
    type: MetricType;
    alias?: string;
    parameters?: Record<string, any>;
  }[];
  groupings: {
    field: string;
    alias?: string;
  }[];
  sorting: {
    field: string;
    order: 'asc' | 'desc';
  }[];
  limit?: number;
  offset?: number;
}

export interface AnalyticsResult {
  id: string;
  queryId: string;
  timestamp: Date;
  executionTime: number; // milliseconds
  data: any[];
  metadata: {
    totalRows: number;
    columns: {
      name: string;
      type: string;
      description?: string;
    }[];
    summary: {
      rowCount: number;
      dataSize: number; // bytes
      cacheHit: boolean;
    };
  };
  aggregations: Record<string, any>;
  visualizations: Visualization[];
}

export interface Visualization {
  id: string;
  type: VisualizationType;
  title: string;
  data: any;
  config: {
    xAxis?: {
      field: string;
      label: string;
      type: 'linear' | 'log' | 'category' | 'time';
    };
    yAxis?: {
      field: string;
      label: string;
      type: 'linear' | 'log' | 'category';
    };
    colors?: string[];
    legend?: boolean;
    grid?: boolean;
    animation?: boolean;
  };
  styling: {
    theme: string;
    palette: string;
    fontSize: number;
    width: number;
    height: number;
  };
}

export interface Report {
  id: string;
  name: string;
  description: string;
  type: AnalyticsType;
  schedule?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
    time: string; // HH:MM format
    timezone: string;
    recipients: string[];
  };
  sections: ReportSection[];
  format: ReportFormat;
  template: string;
  parameters: Record<string, any>;
  metadata: {
    author: string;
    createdAt: Date;
    updatedAt: Date;
    version: string;
    tags: string[];
  };
  status: 'draft' | 'published' | 'archived';
}

export interface ReportSection {
  id: string;
  title: string;
  type: 'text' | 'chart' | 'table' | 'metric' | 'map' | 'image';
  content: any;
  position: number;
  config: Record<string, any>;
}

export interface Dashboard {
  id: string;
  name: string;
  description: string;
  layout: {
    type: 'grid' | 'masonry' | 'flex';
    columns: number;
    gap: number;
  };
  widgets: DashboardWidget[];
  filters: {
    global: Record<string, any>;
    perWidget: Record<string, Record<string, any>>;
  };
  theme: {
    colors: Record<string, string>;
    fonts: Record<string, string>;
    spacing: Record<string, number>;
  };
  permissions: {
    view: string[];
    edit: string[];
    share: string[];
  };
  refresh: {
    interval: number; // seconds
    autoRefresh: boolean;
  };
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    tags: string[];
    category: string;
  };
}

export interface DashboardWidget {
  id: string;
  type: 'kpi' | 'chart' | 'table' | 'map' | 'text' | 'image' | 'filter';
  title: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  dataSource: AnalyticsQuery;
  visualization: Visualization;
  interactions: {
    drilldown?: string;
    filter?: Record<string, any>;
    link?: string;
  };
  styling: Record<string, any>;
}

export interface KPI {
  id: string;
  name: string;
  description: string;
  value: number;
  unit: string;
  format: 'number' | 'currency' | 'percentage' | 'duration';
  target?: {
    value: number;
    direction: 'higher' | 'lower';
    tolerance: number;
  };
  trend: {
    direction: 'up' | 'down' | 'stable';
    change: number;
    period: string;
  };
  benchmark?: {
    value: number;
    source: string;
    percentile: number;
  };
  status: 'good' | 'warning' | 'critical';
  lastUpdated: Date;
}

export interface Alert {
  id: string;
  name: string;
  description: string;
  type: 'threshold' | 'anomaly' | 'trend' | 'prediction';
  severity: 'low' | 'medium' | 'high' | 'critical';
  condition: {
    metric: string;
    operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'ne';
    value: any;
    duration?: number; // minutes
  };
  scope: {
    locations: string[];
    timeRange: {
      start: string;
      end: string;
    };
  };
  actions: {
    type: 'email' | 'sms' | 'webhook' | 'notification' | 'automation';
    recipients: string[];
    template: string;
    parameters: Record<string, any>;
  }[];
  status: 'active' | 'inactive' | 'triggered' | 'acknowledged';
  lastTriggered?: Date;
  cooldown: number; // minutes
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    author: string;
  };
}

export interface TrendAnalysis {
  id: string;
  name: string;
  metric: string;
  timeRange: {
    start: Date;
    end: Date;
    granularity: TimeGranularity;
  };
  method: 'linear' | 'exponential' | 'polynomial' | 'seasonal' | 'moving_average';
  results: {
    trend: 'increasing' | 'decreasing' | 'stable' | 'cyclical';
    slope: number;
    rSquared: number;
    seasonality: {
      detected: boolean;
      period: number;
      strength: number;
    };
    forecast: {
      values: number[];
      confidence: {
        upper: number[];
        lower: number[];
      };
    };
  };
  anomalies: {
    detected: boolean;
    points: {
      timestamp: Date;
      value: number;
      deviation: number;
      significance: number;
    }[];
  };
  insights: string[];
}

export interface ComparativeAnalysis {
  id: string;
  name: string;
  type: 'benchmark' | 'peer' | 'historical' | 'scenario';
  baseline: {
    name: string;
    data: AnalyticsResult;
  };
  comparisons: {
    name: string;
    data: AnalyticsResult;
    difference: {
      absolute: number;
      relative: number;
      significance: number;
    };
  }[];
  metrics: {
    name: string;
    baseline: number;
    comparison: number;
    difference: number;
    ranking: number;
  }[];
  insights: {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    recommendations: string[];
  };
}

export interface PredictiveAnalytics {
  id: string;
  name: string;
  target: string;
  horizon: number; // periods ahead
  method: 'time_series' | 'regression' | 'machine_learning' | 'ensemble';
  model: {
    type: string;
    parameters: Record<string, any>;
    performance: {
      accuracy: number;
      precision: number;
      recall: number;
      f1Score: number;
    };
  };
  forecast: {
    values: number[];
    confidence: {
      level: number; // 95, 80, etc.
      upper: number[];
      lower: number[];
    };
    scenarios: {
      name: string;
      probability: number;
      values: number[];
    }[];
  };
  assumptions: string[];
  limitations: string[];
  recommendations: string[];
}

export interface DataQualityMetrics {
  completeness: number; // percentage
  accuracy: number; // percentage
  consistency: number; // percentage
  timeliness: number; // percentage
  validity: number; // percentage
  uniqueness: number; // percentage
  integrity: number; // percentage
  issues: {
    type: 'missing' | 'invalid' | 'duplicate' | 'outlier' | 'inconsistent';
    count: number;
    percentage: number;
    fields: string[];
    examples: any[];
  }[];
  trends: {
    field: string;
    direction: 'improving' | 'degrading' | 'stable';
    rate: number;
  }[];
}

export interface AnalyticsPipeline {
  id: string;
  name: string;
  description: string;
  steps: PipelineStep[];
  schedule?: {
    frequency: 'realtime' | 'hourly' | 'daily' | 'weekly';
    cron?: string;
  };
  dependencies: string[]; // other pipeline IDs
  triggers: {
    type: 'manual' | 'scheduled' | 'event' | 'data';
    condition: string;
  }[];
  status: 'active' | 'inactive' | 'error' | 'running';
  lastRun?: Date;
  nextRun?: Date;
  metrics: {
    executionTime: number;
    successRate: number;
    dataProcessed: number;
    errors: number;
  };
}

export interface PipelineStep {
  id: string;
  name: string;
  type: 'extract' | 'transform' | 'load' | 'analyze' | 'visualize' | 'notify';
  config: Record<string, any>;
  dependencies: string[]; // step IDs within pipeline
  retry: {
    attempts: number;
    delay: number; // seconds
  };
  timeout: number; // seconds
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  output?: any;
  error?: string;
}

export interface AnalyticsModel {
  id: string;
  name: string;
  type: 'descriptive' | 'diagnostic' | 'predictive' | 'prescriptive';
  algorithm: string;
  parameters: Record<string, any>;
  training: {
    data: string; // dataset ID
    startTime: Date;
    endTime?: Date;
    metrics: Record<string, number>;
  };
  validation: {
    method: string;
    metrics: Record<string, number>;
    crossValidation: {
      folds: number;
      scores: number[];
    };
  };
  deployment: {
    status: 'development' | 'staging' | 'production';
    endpoint?: string;
    version: string;
  };
  performance: {
    accuracy: number;
    precision: number;
    recall: number;
    latency: number; // ms
    throughput: number; // requests/second
  };
  monitoring: {
    drift: number;
    accuracy: number;
    usage: number;
  };
}
