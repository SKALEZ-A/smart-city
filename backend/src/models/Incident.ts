import mongoose, { Schema, Document } from 'mongoose';

export interface IIncident extends Document {
  id: string;
  title: string;
  description: string;
  incidentType: 'accident' | 'construction' | 'breakdown' | 'emergency' | 'congestion' | 'hazard' | 'weather' | 'utility' | 'event';
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'reported' | 'confirmed' | 'responding' | 'resolved' | 'closed' | 'cancelled';
  location: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
    address: string;
    intersectionId?: string;
    nearbyIntersections: string[];
  };
  impact: {
    affectedLanes: number;
    estimatedDuration: number; // minutes
    trafficDelay: number; // minutes
    affectedRadius: number; // meters
    vehiclesAffected: number;
    economicImpact: number; // estimated cost in currency
  };
  reporting: {
    reportedBy: string; // user ID or 'system' or 'sensor'
    reportedAt: Date;
    source: 'citizen' | 'operator' | 'sensor' | 'camera' | 'emergency_services' | 'system';
    contactInfo?: {
      name: string;
      phone: string;
      email: string;
    };
    evidence: Array<{
      type: 'image' | 'video' | 'audio' | 'document';
      url: string;
      description?: string;
      uploadedAt: Date;
    }>;
  };
  response: {
    assignedTo?: string[]; // operator/user IDs
    priority: 'low' | 'medium' | 'high' | 'critical';
    responseTime?: number; // minutes from report to response
    resolutionTime?: number; // minutes from report to resolution
    actions: Array<{
      action: string;
      performedBy: string;
      performedAt: Date;
      notes?: string;
    }>;
    resources: Array<{
      type: 'police' | 'fire' | 'ambulance' | 'tow_truck' | 'maintenance' | 'traffic_control';
      quantity: number;
      status: 'requested' | 'en_route' | 'on_scene' | 'completed';
      eta?: Date;
    }>;
  };
  updates: Array<{
    update: string;
    updatedBy: string;
    updatedAt: Date;
    isPublic: boolean;
    attachments?: Array<{
      type: 'image' | 'video' | 'document';
      url: string;
      description: string;
    }>;
  }>;
  traffic: {
    congestionBefore: number; // 0-100
    congestionAfter: number; // 0-100
    alternativeRoutes: Array<{
      routeId: string;
      delayIncrease: number; // minutes
      recommendation: 'avoid' | 'use' | 'preferred';
    }>;
    affectedRoutes: string[];
  };
  weather: {
    condition: string;
    visibility: number; // meters
    precipitation: number; // mm/h
    windSpeed: number; // km/h
    temperature: number; // celsius
    impact: 'none' | 'minor' | 'moderate' | 'severe';
  };
  metadata: {
    tags: string[];
    category: 'traffic' | 'safety' | 'infrastructure' | 'environmental' | 'public_service';
    zone: string; // city zone/district
    priority: number; // calculated priority score
    escalated: boolean;
    escalatedAt?: Date;
    escalatedTo?: string; // department or higher authority
    relatedIncidents: string[]; // incident IDs
    externalReferences: Array<{
      system: string;
      referenceId: string;
      url?: string;
    }>;
  };
  resolution: {
    resolvedAt?: Date;
    resolvedBy?: string;
    resolution: string;
    effectiveness: 'poor' | 'fair' | 'good' | 'excellent';
    lessonsLearned?: string;
    preventiveActions?: string[];
  };
  statistics: {
    views: number;
    reports: number; // duplicate reports
    socialMediaMentions: number;
    mediaCoverage: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const incidentSchema = new Schema<IIncident>({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true, maxlength: 200 },
  description: { type: String, required: true, maxlength: 2000 },
  incidentType: {
    type: String,
    enum: ['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'hazard', 'weather', 'utility', 'event'],
    required: true
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: true
  },
  status: {
    type: String,
    enum: ['reported', 'confirmed', 'responding', 'resolved', 'closed', 'cancelled'],
    default: 'reported'
  },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords: number[]) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid coordinates'
      }
    },
    address: { type: String, required: true },
    intersectionId: String,
    nearbyIntersections: [{ type: String }]
  },
  impact: {
    affectedLanes: { type: Number, default: 1, min: 0 },
    estimatedDuration: { type: Number, required: true, min: 0 },
    trafficDelay: { type: Number, default: 0, min: 0 },
    affectedRadius: { type: Number, default: 100, min: 0 },
    vehiclesAffected: { type: Number, default: 0, min: 0 },
    economicImpact: { type: Number, default: 0, min: 0 }
  },
  reporting: {
    reportedBy: { type: String, required: true },
    reportedAt: { type: Date, default: Date.now },
    source: {
      type: String,
      enum: ['citizen', 'operator', 'sensor', 'camera', 'emergency_services', 'system'],
      required: true
    },
    contactInfo: {
      name: String,
      phone: String,
      email: String
    },
    evidence: [{
      type: {
        type: String,
        enum: ['image', 'video', 'audio', 'document'],
        required: true
      },
      url: { type: String, required: true },
      description: String,
      uploadedAt: { type: Date, default: Date.now }
    }]
  },
  response: {
    assignedTo: [{ type: String }],
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: function() { return this.severity; }
    },
    responseTime: Number,
    resolutionTime: Number,
    actions: [{
      action: { type: String, required: true },
      performedBy: { type: String, required: true },
      performedAt: { type: Date, default: Date.now },
      notes: String
    }],
    resources: [{
      type: {
        type: String,
        enum: ['police', 'fire', 'ambulance', 'tow_truck', 'maintenance', 'traffic_control'],
        required: true
      },
      quantity: { type: Number, required: true, min: 1 },
      status: {
        type: String,
        enum: ['requested', 'en_route', 'on_scene', 'completed'],
        default: 'requested'
      },
      eta: Date
    }]
  },
  updates: [{
    update: { type: String, required: true },
    updatedBy: { type: String, required: true },
    updatedAt: { type: Date, default: Date.now },
    isPublic: { type: Boolean, default: true },
    attachments: [{
      type: {
        type: String,
        enum: ['image', 'video', 'document'],
        required: true
      },
      url: { type: String, required: true },
      description: { type: String, required: true }
    }]
  }],
  traffic: {
    congestionBefore: { type: Number, default: 0, min: 0, max: 100 },
    congestionAfter: { type: Number, default: 0, min: 0, max: 100 },
    alternativeRoutes: [{
      routeId: { type: String, required: true },
      delayIncrease: { type: Number, required: true, min: 0 },
      recommendation: {
        type: String,
        enum: ['avoid', 'use', 'preferred'],
        required: true
      }
    }],
    affectedRoutes: [{ type: String }]
  },
  weather: {
    condition: { type: String, default: 'clear' },
    visibility: { type: Number, default: 10000, min: 0 },
    precipitation: { type: Number, default: 0, min: 0 },
    windSpeed: { type: Number, default: 0, min: 0 },
    temperature: { type: Number, default: 20 },
    impact: {
      type: String,
      enum: ['none', 'minor', 'moderate', 'severe'],
      default: 'none'
    }
  },
  metadata: {
    tags: [{ type: String }],
    category: {
      type: String,
      enum: ['traffic', 'safety', 'infrastructure', 'environmental', 'public_service'],
      required: true
    },
    zone: { type: String, required: true },
    priority: { type: Number, default: 0, min: 0, max: 100 },
    escalated: { type: Boolean, default: false },
    escalatedAt: Date,
    escalatedTo: String,
    relatedIncidents: [{ type: String }],
    externalReferences: [{
      system: { type: String, required: true },
      referenceId: { type: String, required: true },
      url: String
    }]
  },
  resolution: {
    resolvedAt: Date,
    resolvedBy: String,
    resolution: String,
    effectiveness: {
      type: String,
      enum: ['poor', 'fair', 'good', 'excellent']
    },
    lessonsLearned: String,
    preventiveActions: [{ type: String }]
  },
  statistics: {
    views: { type: Number, default: 0, min: 0 },
    reports: { type: Number, default: 1, min: 1 },
    socialMediaMentions: { type: Number, default: 0, min: 0 },
    mediaCoverage: { type: Boolean, default: false }
  }
}, {
  timestamps: true,
  collection: 'incidents'
});

// Indexes for performance
incidentSchema.index({ 'location': '2dsphere' });
incidentSchema.index({ incidentType: 1 });
incidentSchema.index({ status: 1 });
incidentSchema.index({ severity: 1 });
incidentSchema.index({ 'reporting.reportedAt': -1 });
incidentSchema.index({ 'metadata.priority': -1 });
incidentSchema.index({ 'metadata.zone': 1 });
incidentSchema.index({ intersectionId: 1 });

// Compound indexes
incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ incidentType: 1, status: 1 });
incidentSchema.index({ 'metadata.zone': 1, status: 1 });
incidentSchema.index({ 'reporting.source': 1, 'reporting.reportedAt': -1 });

// Virtual for age in minutes
incidentSchema.virtual('ageMinutes').get(function() {
  return Math.floor((Date.now() - this.reporting.reportedAt.getTime()) / (1000 * 60));
});

// Virtual for isActive
incidentSchema.virtual('isActive').get(function() {
  return ['reported', 'confirmed', 'responding'].includes(this.status);
});

// Virtual for response efficiency
incidentSchema.virtual('responseEfficiency').get(function() {
  if (!this.response.responseTime) return null;

  const expectedTime = {
    'low': 60,      // 1 hour
    'medium': 30,   // 30 minutes
    'high': 15,     // 15 minutes
    'critical': 5   // 5 minutes
  }[this.severity];

  return Math.max(0, ((expectedTime - this.response.responseTime) / expectedTime) * 100);
});

// Instance methods
incidentSchema.methods.addUpdate = function(update: string, updatedBy: string, isPublic: boolean = true) {
  this.updates.push({
    update,
    updatedBy,
    updatedAt: new Date(),
    isPublic
  });
  return this.save();
};

incidentSchema.methods.assignTo = function(userIds: string[]) {
  this.response.assignedTo = userIds;
  this.status = 'confirmed';
  return this.save();
};

incidentSchema.methods.resolve = function(resolution: string, resolvedBy: string) {
  this.resolution.resolvedAt = new Date();
  this.resolution.resolvedBy = resolvedBy;
  this.resolution.resolution = resolution;
  this.status = 'resolved';

  // Calculate resolution time
  this.response.resolutionTime = Math.floor(
    (this.resolution.resolvedAt.getTime() - this.reporting.reportedAt.getTime()) / (1000 * 60)
  );

  return this.save();
};

incidentSchema.methods.escalate = function(escalatedTo: string, reason: string) {
  this.metadata.escalated = true;
  this.metadata.escalatedAt = new Date();
  this.metadata.escalatedTo = escalatedTo;

  this.addUpdate(`Incident escalated to ${escalatedTo}. Reason: ${reason}`, 'system', false);
  return this.save();
};

incidentSchema.methods.calculatePriority = function() {
  // Priority calculation based on multiple factors
  let priority = 0;

  // Severity weight (40%)
  const severityWeights = { 'low': 10, 'medium': 25, 'high': 40, 'critical': 50 };
  priority += severityWeights[this.severity] * 0.4;

  // Incident type weight (20%)
  const typeWeights = {
    'accident': 30, 'emergency': 40, 'breakdown': 15, 'congestion': 10,
    'construction': 5, 'hazard': 20, 'weather': 15, 'utility': 25, 'event': 5
  };
  priority += typeWeights[this.incidentType] * 0.2;

  // Impact weight (25%)
  const impactScore = Math.min(25,
    (this.impact.affectedLanes * 2) +
    (this.impact.estimatedDuration / 60) + // hours
    (this.impact.trafficDelay / 10) +
    (this.impact.vehiclesAffected / 100)
  );
  priority += impactScore * 0.25;

  // Weather impact weight (10%)
  const weatherWeights = { 'none': 0, 'minor': 2, 'moderate': 5, 'severe': 10 };
  priority += weatherWeights[this.weather.impact] * 0.1;

  // Age factor (5%) - older incidents get higher priority if not resolved
  const ageHours = (Date.now() - this.reporting.reportedAt.getTime()) / (1000 * 60 * 60);
  const ageBonus = Math.min(5, ageHours / 24); // Max 5 points for incidents older than 24 hours
  priority += ageBonus * 0.05;

  this.metadata.priority = Math.min(100, Math.round(priority));
  return this.metadata.priority;
};

// Static methods
incidentSchema.statics.findActiveIncidents = function() {
  return this.find({
    status: { $in: ['reported', 'confirmed', 'responding'] }
  }).sort({ 'metadata.priority': -1 });
};

incidentSchema.statics.findIncidentsByLocation = function(longitude: number, latitude: number, radiusMeters: number = 1000) {
  return this.find({
    'location': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: radiusMeters
      }
    }
  });
};

incidentSchema.statics.findIncidentsByZone = function(zone: string, status?: string) {
  const query: any = { 'metadata.zone': zone };
  if (status) query.status = status;

  return this.find(query).sort({ 'reporting.reportedAt': -1 });
};

incidentSchema.statics.getIncidentStatistics = function(startDate: Date, endDate: Date) {
  return this.aggregate([
    {
      $match: {
        'reporting.reportedAt': { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: null,
        totalIncidents: { $sum: 1 },
        byType: {
          $push: '$incidentType'
        },
        bySeverity: {
          $push: '$severity'
        },
        byStatus: {
          $push: '$status'
        },
        averageResponseTime: { $avg: '$response.responseTime' },
        averageResolutionTime: { $avg: '$response.resolutionTime' }
      }
    },
    {
      $project: {
        totalIncidents: 1,
        typeBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: '$byType' },
              as: 'type',
              in: {
                k: '$$type',
                v: {
                  $size: {
                    $filter: {
                      input: '$byType',
                      cond: { $eq: ['$$this', '$$type'] }
                    }
                  }
                }
              }
            }
          }
        },
        severityBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: '$bySeverity' },
              as: 'severity',
              in: {
                k: '$$severity',
                v: {
                  $size: {
                    $filter: {
                      input: '$bySeverity',
                      cond: { $eq: ['$$this', '$$severity'] }
                    }
                  }
                }
              }
            }
          }
        },
        statusBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: '$byStatus' },
              as: 'status',
              in: {
                k: '$$status',
                v: {
                  $size: {
                    $filter: {
                      input: '$byStatus',
                      cond: { $eq: ['$$this', '$$status'] }
                    }
                  }
                }
              }
            }
          }
        },
        averageResponseTime: 1,
        averageResolutionTime: 1
      }
    }
  ]);
};

// Pre-save middleware
incidentSchema.pre('save', function(next) {
  // Generate unique ID if not provided
  if (!this.id) {
    this.id = `inc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Calculate priority if not set
  if (this.isModified('severity') || this.isModified('incidentType') || this.isModified('impact') || this.isNew) {
    this.calculatePriority();
  }

  // Update timestamps
  if (this.status === 'resolved' && !this.resolution.resolvedAt) {
    this.resolution.resolvedAt = new Date();
  }

  next();
});

export const Incident = mongoose.model<IIncident>('Incident', incidentSchema);

// Export types
export type { IIncident };
