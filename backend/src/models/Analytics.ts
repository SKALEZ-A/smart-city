import mongoose, { Schema, Document } from 'mongoose';

export interface IAnalytics extends Document {
  id: string;
  type: 'traffic' | 'environmental' | 'safety' | 'efficiency' | 'economic' | 'user' | 'system';
  scope: 'intersection' | 'route' | 'zone' | 'city' | 'regional' | 'global';
  entityId?: string; // intersection ID, route ID, zone ID, etc.
  period: {
    startDate: Date;
    endDate: Date;
    granularity: 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';
  };
  metrics: {
    // Traffic metrics
    vehicleCount?: number;
    averageSpeed?: number;
    congestionLevel?: number;
    travelTime?: number;
    queueLength?: number;

    // Environmental metrics
    emissions?: number; // kg CO2
    airQuality?: number; // AQI
    noiseLevel?: number; // dB
    energyConsumption?: number; // kWh

    // Safety metrics
    incidentCount?: number;
    accidentRate?: number;
    emergencyResponseTime?: number;
    safetyScore?: number;

    // Efficiency metrics
    throughput?: number; // vehicles per hour
    utilization?: number; // percentage
    delayReduction?: number; // percentage
    signalOptimization?: number;

    // Economic metrics
    costSavings?: number;
    revenueGenerated?: number;
    economicImpact?: number;

    // User metrics
    userSatisfaction?: number;
    appUsage?: number;
    citizenEngagement?: number;

    // System metrics
    uptime?: number; // percentage
    responseTime?: number; // milliseconds
    errorRate?: number;
    dataQuality?: number;
  };
  trends: Array<{
    metric: string;
    direction: 'increasing' | 'decreasing' | 'stable';
    changePercent: number;
    significance: 'low' | 'medium' | 'high';
    period: string;
  }>;
  insights: Array<{
    type: 'pattern' | 'anomaly' | 'prediction' | 'recommendation';
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    confidence: number; // 0-100
    data: any;
  }>;
  comparisons: {
    baseline?: {
      period: string;
      metrics: Record<string, number>;
    };
    previousPeriod?: {
      period: string;
      metrics: Record<string, number>;
      changePercent: Record<string, number>;
    };
    targets?: {
      metrics: Record<string, number>;
      achievementPercent: Record<string, number>;
    };
  };
  metadata: {
    generatedBy: string; // system, user ID, or algorithm name
    generationTime: number; // milliseconds
    dataSources: string[];
    quality: number; // 0-100
    version: string;
    tags: string[];
  };
  visualizations: Array<{
    type: 'chart' | 'graph' | 'map' | 'table';
    title: string;
    data: any;
    config: any;
  }>;
  alerts: Array<{
    condition: string;
    threshold: any;
    currentValue: any;
    severity: 'info' | 'warning' | 'error' | 'critical';
    message: string;
    triggeredAt: Date;
    acknowledged: boolean;
    acknowledgedBy?: string;
    acknowledgedAt?: Date;
  }>;
  status: 'processing' | 'completed' | 'failed' | 'archived';
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const analyticsSchema = new Schema<IAnalytics>({
  id: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ['traffic', 'environmental', 'safety', 'efficiency', 'economic', 'user', 'system'],
    required: true
  },
  scope: {
    type: String,
    enum: ['intersection', 'route', 'zone', 'city', 'regional', 'global'],
    required: true
  },
  entityId: String,
  period: {
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    granularity: {
      type: String,
      enum: ['minute', 'hour', 'day', 'week', 'month', 'year'],
      required: true
    }
  },
  metrics: {
    // Traffic metrics
    vehicleCount: Number,
    averageSpeed: Number,
    congestionLevel: Number,
    travelTime: Number,
    queueLength: Number,

    // Environmental metrics
    emissions: Number,
    airQuality: Number,
    noiseLevel: Number,
    energyConsumption: Number,

    // Safety metrics
    incidentCount: Number,
    accidentRate: Number,
    emergencyResponseTime: Number,
    safetyScore: Number,

    // Efficiency metrics
    throughput: Number,
    utilization: Number,
    delayReduction: Number,
    signalOptimization: Number,

    // Economic metrics
    costSavings: Number,
    revenueGenerated: Number,
    economicImpact: Number,

    // User metrics
    userSatisfaction: Number,
    appUsage: Number,
    citizenEngagement: Number,

    // System metrics
    uptime: Number,
    responseTime: Number,
    errorRate: Number,
    dataQuality: Number
  },
  trends: [{
    metric: { type: String, required: true },
    direction: {
      type: String,
      enum: ['increasing', 'decreasing', 'stable'],
      required: true
    },
    changePercent: { type: Number, required: true },
    significance: {
      type: String,
      enum: ['low', 'medium', 'high'],
      required: true
    },
    period: { type: String, required: true }
  }],
  insights: [{
    type: {
      type: String,
      enum: ['pattern', 'anomaly', 'prediction', 'recommendation'],
      required: true
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      required: true
    },
    confidence: { type: Number, required: true, min: 0, max: 100 },
    data: Schema.Types.Mixed
  }],
  comparisons: {
    baseline: {
      period: String,
      metrics: Schema.Types.Mixed
    },
    previousPeriod: {
      period: String,
      metrics: Schema.Types.Mixed,
      changePercent: Schema.Types.Mixed
    },
    targets: {
      metrics: Schema.Types.Mixed,
      achievementPercent: Schema.Types.Mixed
    }
  },
  metadata: {
    generatedBy: { type: String, required: true },
    generationTime: { type: Number, required: true },
    dataSources: [{ type: String }],
    quality: { type: Number, required: true, min: 0, max: 100 },
    version: { type: String, default: '1.0.0' },
    tags: [{ type: String }]
  },
  visualizations: [{
    type: {
      type: String,
      enum: ['chart', 'graph', 'map', 'table'],
      required: true
    },
    title: { type: String, required: true },
    data: Schema.Types.Mixed,
    config: Schema.Types.Mixed
  }],
  alerts: [{
    condition: { type: String, required: true },
    threshold: Schema.Types.Mixed,
    currentValue: Schema.Types.Mixed,
    severity: {
      type: String,
      enum: ['info', 'warning', 'error', 'critical'],
      required: true
    },
    message: { type: String, required: true },
    triggeredAt: { type: Date, default: Date.now },
    acknowledged: { type: Boolean, default: false },
    acknowledgedBy: String,
    acknowledgedAt: Date
  }],
  status: {
    type: String,
    enum: ['processing', 'completed', 'failed', 'archived'],
    default: 'processing'
  },
  error: String
}, {
  timestamps: true,
  collection: 'analytics'
});

// Indexes for performance
analyticsSchema.index({ type: 1, scope: 1 });
analyticsSchema.index({ entityId: 1 });
analyticsSchema.index({ 'period.startDate': 1, 'period.endDate': 1 });
analyticsSchema.index({ status: 1 });
analyticsSchema.index({ 'metadata.generatedBy': 1 });
analyticsSchema.index({ createdAt: -1 });

// Compound indexes
analyticsSchema.index({ type: 1, scope: 1, entityId: 1 });
analyticsSchema.index({ status: 1, createdAt: -1 });
analyticsSchema.index({ 'period.granularity': 1, 'period.startDate': 1 });

// Virtual for duration
analyticsSchema.virtual('duration').get(function() {
  return this.period.endDate.getTime() - this.period.startDate.getTime();
});

// Virtual for period string
analyticsSchema.virtual('periodString').get(function() {
  const start = this.period.startDate.toISOString().split('T')[0];
  const end = this.period.endDate.toISOString().split('T')[0];
  return `${start} to ${end}`;
});

// Instance methods
analyticsSchema.methods.addInsight = function(
  type: string,
  title: string,
  description: string,
  severity: string,
  confidence: number,
  data?: any
) {
  this.insights.push({
    type,
    title,
    description,
    severity,
    confidence,
    data
  });
  return this.save();
};

analyticsSchema.methods.addAlert = function(
  condition: string,
  threshold: any,
  currentValue: any,
  severity: string,
  message: string
) {
  this.alerts.push({
    condition,
    threshold,
    currentValue,
    severity,
    message,
    triggeredAt: new Date(),
    acknowledged: false
  });
  return this.save();
};

analyticsSchema.methods.acknowledgeAlert = function(alertIndex: number, userId: string) {
  if (this.alerts[alertIndex]) {
    this.alerts[alertIndex].acknowledged = true;
    this.alerts[alertIndex].acknowledgedBy = userId;
    this.alerts[alertIndex].acknowledgedAt = new Date();
  }
  return this.save();
};

analyticsSchema.methods.calculateTrends = function(previousData: any) {
  // Calculate trends compared to previous period
  const metrics = Object.keys(this.metrics);

  metrics.forEach(metric => {
    const currentValue = (this.metrics as any)[metric];
    const previousValue = previousData[metric];

    if (currentValue !== undefined && previousValue !== undefined && previousValue !== 0) {
      const changePercent = ((currentValue - previousValue) / previousValue) * 100;
      const direction = changePercent > 5 ? 'increasing' :
                       changePercent < -5 ? 'decreasing' : 'stable';
      const significance = Math.abs(changePercent) > 20 ? 'high' :
                          Math.abs(changePercent) > 10 ? 'medium' : 'low';

      this.trends.push({
        metric,
        direction,
        changePercent: Math.round(changePercent * 100) / 100,
        significance,
        period: 'previous_period'
      });
    }
  });

  return this.save();
};

analyticsSchema.methods.generateRecommendations = function() {
  // Generate insights based on metrics and trends
  const insights = [];

  // Traffic efficiency insights
  if (this.metrics.congestionLevel && this.metrics.congestionLevel > 70) {
    insights.push({
      type: 'recommendation',
      title: 'High Congestion Detected',
      description: 'Traffic congestion levels are above optimal thresholds. Consider signal timing adjustments.',
      severity: 'high',
      confidence: 85,
      data: { congestionLevel: this.metrics.congestionLevel }
    });
  }

  // Safety insights
  if (this.metrics.incidentCount && this.metrics.incidentCount > 5) {
    insights.push({
      type: 'pattern',
      title: 'Increased Incident Frequency',
      description: 'Incident count is higher than normal. Review safety measures and traffic controls.',
      severity: 'medium',
      confidence: 75,
      data: { incidentCount: this.metrics.incidentCount }
    });
  }

  // Environmental insights
  if (this.metrics.emissions && this.metrics.emissions > 1000) {
    insights.push({
      type: 'recommendation',
      title: 'High Emission Levels',
      description: 'Carbon emissions are elevated. Consider promoting eco-friendly transportation options.',
      severity: 'medium',
      confidence: 80,
      data: { emissions: this.metrics.emissions }
    });
  }

  // Efficiency insights
  if (this.metrics.throughput && this.metrics.throughput < 500) {
    insights.push({
      type: 'recommendation',
      title: 'Low Traffic Throughput',
      description: 'Intersection throughput is below optimal levels. Signal optimization may improve flow.',
      severity: 'low',
      confidence: 70,
      data: { throughput: this.metrics.throughput }
    });
  }

  // Add insights to the document
  insights.forEach(insight => this.insights.push(insight));

  return this.save();
};

// Static methods
analyticsSchema.statics.getAnalyticsByEntity = function(
  entityId: string,
  type?: string,
  limit: number = 10
) {
  const query: any = { entityId };
  if (type) query.type = type;

  return this.find(query)
    .sort({ 'period.startDate': -1 })
    .limit(limit);
};

analyticsSchema.statics.getAnalyticsByTypeAndScope = function(
  type: string,
  scope: string,
  startDate: Date,
  endDate: Date
) {
  return this.find({
    type,
    scope,
    'period.startDate': { $gte: startDate },
    'period.endDate': { $lte: endDate },
    status: 'completed'
  }).sort({ 'period.startDate': -1 });
};

analyticsSchema.statics.getLatestAnalytics = function(
  type?: string,
  scope?: string,
  entityId?: string
) {
  const query: any = { status: 'completed' };
  if (type) query.type = type;
  if (scope) query.scope = scope;
  if (entityId) query.entityId = entityId;

  return this.find(query)
    .sort({ createdAt: -1 })
    .limit(1);
};

analyticsSchema.statics.getAnalyticsSummary = function(
  startDate: Date,
  endDate: Date,
  groupBy: 'type' | 'scope' | 'entity' = 'type'
) {
  const groupField = groupBy === 'entity' ? '$entityId' :
                    groupBy === 'scope' ? '$scope' : '$type';

  return this.aggregate([
    {
      $match: {
        'period.startDate': { $gte: startDate },
        'period.endDate': { $lte: endDate },
        status: 'completed'
      }
    },
    {
      $group: {
        _id: groupField,
        count: { $sum: 1 },
        averageQuality: { $avg: '$metadata.quality' },
        averageGenerationTime: { $avg: '$metadata.generationTime' },
        totalInsights: { $sum: { $size: '$insights' } },
        totalAlerts: { $sum: { $size: '$alerts' } }
      }
    },
    {
      $sort: { count: -1 }
    }
  ]);
};

analyticsSchema.statics.getPerformanceMetrics = function(
  startDate: Date,
  endDate: Date
) {
  return this.aggregate([
    {
      $match: {
        type: 'system',
        'period.startDate': { $gte: startDate },
        'period.endDate': { $lte: endDate },
        status: 'completed'
      }
    },
    {
      $group: {
        _id: null,
        averageUptime: { $avg: '$metrics.uptime' },
        averageResponseTime: { $avg: '$metrics.responseTime' },
        averageErrorRate: { $avg: '$metrics.errorRate' },
        averageDataQuality: { $avg: '$metrics.dataQuality' },
        totalAnalyticsGenerated: { $sum: 1 }
      }
    }
  ]);
};

// Pre-save middleware
analyticsSchema.pre('save', function(next) {
  // Generate unique ID if not provided
  if (!this.id) {
    this.id = `analytics_${this.type}_${this.scope}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Validate period
  if (this.period.startDate >= this.period.endDate) {
    return next(new Error('Start date must be before end date'));
  }

  // Auto-generate insights if metrics are available
  if (this.isModified('metrics') && this.metrics && Object.keys(this.metrics).length > 0) {
    // Note: generateRecommendations() will be called after save in practice
  }

  next();
});

// TTL index for old analytics (keep for 90 days)
analyticsSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const Analytics = mongoose.model<IAnalytics>('Analytics', analyticsSchema);

// Export types
export type { IAnalytics };
