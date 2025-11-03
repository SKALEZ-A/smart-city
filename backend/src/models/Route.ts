import mongoose, { Schema, Document } from 'mongoose';

export interface IRoute extends Document {
  id: string;
  name: string;
  description?: string;
  origin: {
    coordinates: [number, number]; // [longitude, latitude]
    address: string;
    intersectionId?: string;
  };
  destination: {
    coordinates: [number, number]; // [longitude, latitude]
    address: string;
    intersectionId?: string;
  };
  waypoints: Array<{
    coordinates: [number, number];
    address: string;
    intersectionId?: string;
    order: number;
  }>;
  geometry: {
    type: 'LineString';
    coordinates: Array<[number, number]>; // Array of [longitude, latitude] points
  };
  distance: number; // meters
  estimatedDuration: number; // seconds
  trafficConditions: {
    currentCongestion: number; // 0-100
    averageSpeed: number; // km/h
    travelTime: number; // seconds
    reliability: number; // 0-100 (how reliable is the route)
  };
  restrictions: {
    vehicleType: 'car' | 'truck' | 'bus' | 'motorcycle' | 'bicycle' | 'pedestrian';
    maxWeight?: number; // kg
    maxHeight?: number; // meters
    maxWidth?: number; // meters
    hazardousMaterials: boolean;
    tollRequired: boolean;
    permitRequired: boolean;
  };
  attributes: {
    highway: boolean;
    urban: boolean;
    rural: boolean;
    scenic: boolean;
    bikeFriendly: boolean;
    pedestrianFriendly: boolean;
    wheelchairAccessible: boolean;
    parkingAvailable: boolean;
  };
  metadata: {
    createdBy: string;
    updatedBy: string;
    version: number;
    tags: string[];
    category: 'commute' | 'leisure' | 'emergency' | 'commercial' | 'public_transport';
    popularity: number; // usage count
    rating: number; // 1-5 stars
    difficulty: 'easy' | 'medium' | 'hard';
  };
  optimization: {
    ecoScore: number; // 0-100 (environmental impact)
    safetyScore: number; // 0-100
    efficiencyScore: number; // 0-100
    costEstimate: number; // estimated cost in currency
    carbonFootprint: number; // kg CO2
  };
  schedule: {
    activeHours: Array<{
      dayOfWeek: number; // 0-6 (Sunday = 0)
      startTime: string; // HH:mm
      endTime: string; // HH:mm
    }>;
    seasonalRestrictions: Array<{
      season: 'spring' | 'summer' | 'autumn' | 'winter';
      restriction: string;
    }>;
    specialEvents: Array<{
      eventId: string;
      eventName: string;
      startDate: Date;
      endDate: Date;
      impact: 'none' | 'minor' | 'moderate' | 'severe';
    }>;
  };
  analytics: {
    usageCount: number;
    averageRating: number;
    complaintsCount: number;
    incidentsCount: number;
    lastUsed: Date;
    performance: {
      onTimePercentage: number; // 0-100
      averageDelay: number; // minutes
      reliabilityScore: number; // 0-100
    };
  };
  status: 'active' | 'inactive' | 'under_maintenance' | 'closed';
  createdAt: Date;
  updatedAt: Date;
}

const routeSchema = new Schema<IRoute>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true, maxlength: 200 },
  description: { type: String, maxlength: 1000 },
  origin: {
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords: number[]) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid origin coordinates'
      }
    },
    address: { type: String, required: true },
    intersectionId: String
  },
  destination: {
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords: number[]) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid destination coordinates'
      }
    },
    address: { type: String, required: true },
    intersectionId: String
  },
  waypoints: [{
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords: number[]) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 &&
                 coords[1] >= -90 && coords[1] <= 90;
        },
        message: 'Invalid waypoint coordinates'
      }
    },
    address: { type: String, required: true },
    intersectionId: String,
    order: { type: Number, required: true, min: 0 }
  }],
  geometry: {
    type: { type: String, enum: ['LineString'], default: 'LineString' },
    coordinates: {
      type: [[Number]],
      required: true,
      validate: {
        validator: function(coords: number[][]) {
          return coords.length >= 2 && coords.every(coord =>
            coord.length === 2 &&
            coord[0] >= -180 && coord[0] <= 180 &&
            coord[1] >= -90 && coord[1] <= 90
          );
        },
        message: 'Invalid route geometry'
      }
    }
  },
  distance: { type: Number, required: true, min: 0 },
  estimatedDuration: { type: Number, required: true, min: 0 },
  trafficConditions: {
    currentCongestion: { type: Number, default: 0, min: 0, max: 100 },
    averageSpeed: { type: Number, default: 50, min: 0 },
    travelTime: { type: Number, required: true, min: 0 },
    reliability: { type: Number, default: 80, min: 0, max: 100 }
  },
  restrictions: {
    vehicleType: {
      type: String,
      enum: ['car', 'truck', 'bus', 'motorcycle', 'bicycle', 'pedestrian'],
      default: 'car'
    },
    maxWeight: Number,
    maxHeight: Number,
    maxWidth: Number,
    hazardousMaterials: { type: Boolean, default: false },
    tollRequired: { type: Boolean, default: false },
    permitRequired: { type: Boolean, default: false }
  },
  attributes: {
    highway: { type: Boolean, default: false },
    urban: { type: Boolean, default: true },
    rural: { type: Boolean, default: false },
    scenic: { type: Boolean, default: false },
    bikeFriendly: { type: Boolean, default: false },
    pedestrianFriendly: { type: Boolean, default: false },
    wheelchairAccessible: { type: Boolean, default: false },
    parkingAvailable: { type: Boolean, default: false }
  },
  metadata: {
    createdBy: { type: String, required: true },
    updatedBy: String,
    version: { type: Number, default: 1, min: 1 },
    tags: [{ type: String }],
    category: {
      type: String,
      enum: ['commute', 'leisure', 'emergency', 'commercial', 'public_transport'],
      default: 'commute'
    },
    popularity: { type: Number, default: 0, min: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'easy'
    }
  },
  optimization: {
    ecoScore: { type: Number, default: 50, min: 0, max: 100 },
    safetyScore: { type: Number, default: 80, min: 0, max: 100 },
    efficiencyScore: { type: Number, default: 75, min: 0, max: 100 },
    costEstimate: { type: Number, default: 0, min: 0 },
    carbonFootprint: { type: Number, default: 0, min: 0 }
  },
  schedule: {
    activeHours: [{
      dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
      startTime: { type: String, required: true, match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/ },
      endTime: { type: String, required: true, match: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/ }
    }],
    seasonalRestrictions: [{
      season: {
        type: String,
        enum: ['spring', 'summer', 'autumn', 'winter'],
        required: true
      },
      restriction: { type: String, required: true }
    }],
    specialEvents: [{
      eventId: { type: String, required: true },
      eventName: { type: String, required: true },
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
      impact: {
        type: String,
        enum: ['none', 'minor', 'moderate', 'severe'],
        default: 'minor'
      }
    }]
  },
  analytics: {
    usageCount: { type: Number, default: 0, min: 0 },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    complaintsCount: { type: Number, default: 0, min: 0 },
    incidentsCount: { type: Number, default: 0, min: 0 },
    lastUsed: Date,
    performance: {
      onTimePercentage: { type: Number, default: 85, min: 0, max: 100 },
      averageDelay: { type: Number, default: 0, min: 0 },
      reliabilityScore: { type: Number, default: 80, min: 0, max: 100 }
    }
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'under_maintenance', 'closed'],
    default: 'active'
  }
}, {
  timestamps: true,
  collection: 'routes'
});

// Indexes for performance
routeSchema.index({ 'origin': '2dsphere' });
routeSchema.index({ 'destination': '2dsphere' });
routeSchema.index({ 'geometry': '2dsphere' });
routeSchema.index({ 'restrictions.vehicleType': 1 });
routeSchema.index({ 'metadata.category': 1 });
routeSchema.index({ 'metadata.popularity': -1 });
routeSchema.index({ status: 1 });
routeSchema.index({ 'optimization.ecoScore': -1 });
routeSchema.index({ 'analytics.usageCount': -1 });

// Compound indexes
routeSchema.index({ 'origin.coordinates': '2d', 'destination.coordinates': '2d' });
routeSchema.index({ status: 1, 'metadata.category': 1 });
routeSchema.index({ 'restrictions.vehicleType': 1, status: 1 });

// Virtual for total waypoints
routeSchema.virtual('totalWaypoints').get(function() {
  return this.waypoints.length;
});

// Virtual for isActive
routeSchema.virtual('isActive').get(function() {
  return this.status === 'active';
});

// Virtual for route complexity
routeSchema.virtual('complexity').get(function() {
  let score = 0;
  score += this.distance / 1000; // km
  score += this.totalWaypoints * 10;
  score += this.estimatedDuration / 3600 * 5; // hours
  return Math.round(score);
});

// Instance methods
routeSchema.methods.calculateEcoScore = function() {
  // Calculate eco-friendliness based on various factors
  let score = 100;

  // Distance factor (longer routes have higher emissions)
  const distancePenalty = Math.min(30, this.distance / 10000); // Max 30 points for 100km+
  score -= distancePenalty;

  // Highway factor (highways are less eco-friendly)
  if (this.attributes.highway) score -= 15;

  // Urban factor (urban routes have more stops, better for eco)
  if (this.attributes.urban) score += 10;

  // Vehicle type factor
  const vehicleFactors = {
    'pedestrian': 20, 'bicycle': 15, 'motorcycle': 5,
    'car': 0, 'bus': -5, 'truck': -10
  };
  score += vehicleFactors[this.restrictions.vehicleType] || 0;

  // Time of day factor (off-peak is better)
  // This would be calculated based on usage patterns

  this.optimization.ecoScore = Math.max(0, Math.min(100, Math.round(score)));
  return this.optimization.ecoScore;
};

routeSchema.methods.calculateSafetyScore = function() {
  // Calculate safety based on attributes and restrictions
  let score = 50; // Base score

  // Pedestrian and bike friendly routes are safer
  if (this.attributes.pedestrianFriendly) score += 20;
  if (this.attributes.bikeFriendly) score += 15;
  if (this.attributes.wheelchairAccessible) score += 10;

  // Highway routes are generally less safe
  if (this.attributes.highway) score -= 20;

  // Urban routes have more traffic controls
  if (this.attributes.urban) score += 15;

  // Vehicle type safety factors
  const vehicleSafety = {
    'pedestrian': 100, 'bicycle': 85, 'motorcycle': 30,
    'car': 70, 'bus': 60, 'truck': 40
  };
  score = (score + vehicleSafety[this.restrictions.vehicleType]) / 2;

  this.optimization.safetyScore = Math.max(0, Math.min(100, Math.round(score)));
  return this.optimization.safetyScore;
};

routeSchema.methods.updateTrafficConditions = function(currentData: any) {
  // Update real-time traffic conditions
  this.trafficConditions.currentCongestion = currentData.congestion || 0;
  this.trafficConditions.averageSpeed = currentData.averageSpeed || this.trafficConditions.averageSpeed;
  this.trafficConditions.travelTime = currentData.travelTime || this.trafficConditions.travelTime;

  // Recalculate reliability based on recent performance
  // This would use historical data to calculate reliability

  return this.save();
};

routeSchema.methods.addRating = function(rating: number, userId: string) {
  // Simple rating system - in production, you'd want more sophisticated logic
  const currentTotal = this.analytics.averageRating * (this.analytics.usageCount || 1);
  this.analytics.usageCount += 1;
  this.analytics.averageRating = (currentTotal + rating) / this.analytics.usageCount;
  this.analytics.lastUsed = new Date();

  return this.save();
};

routeSchema.methods.reportIncident = function() {
  this.analytics.incidentsCount += 1;
  return this.save();
};

routeSchema.methods.reportComplaint = function() {
  this.analytics.complaintsCount += 1;
  return this.save();
};

// Static methods
routeSchema.statics.findRoutesBetweenPoints = function(
  originLng: number,
  originLat: number,
  destLng: number,
  destLat: number,
  vehicleType?: string,
  maxDistance?: number
) {
  const query: any = {
    status: 'active',
    'origin.coordinates': {
      $near: {
        $geometry: { type: 'Point', coordinates: [originLng, originLat] },
        $maxDistance: maxDistance || 1000
      }
    },
    'destination.coordinates': {
      $near: {
        $geometry: { type: 'Point', coordinates: [destLng, destLat] },
        $maxDistance: maxDistance || 1000
      }
    }
  };

  if (vehicleType) {
    query['restrictions.vehicleType'] = vehicleType;
  }

  return this.find(query).sort({ 'optimization.efficiencyScore': -1 });
};

routeSchema.statics.findEcoFriendlyRoutes = function(
  originLng: number,
  originLat: number,
  destLng: number,
  destLat: number,
  maxRoutes: number = 5
) {
  return this.find({
    status: 'active',
    'origin.coordinates': {
      $near: { $geometry: { type: 'Point', coordinates: [originLng, originLat] } }
    },
    'destination.coordinates': {
      $near: { $geometry: { type: 'Point', coordinates: [destLng, destLat] } }
    }
  })
  .sort({ 'optimization.ecoScore': -1 })
  .limit(maxRoutes);
};

routeSchema.statics.findSafestRoutes = function(
  originLng: number,
  originLat: number,
  destLng: number,
  destLat: number,
  maxRoutes: number = 5
) {
  return this.find({
    status: 'active',
    'origin.coordinates': {
      $near: { $geometry: { type: 'Point', coordinates: [originLng, originLat] } }
    },
    'destination.coordinates': {
      $near: { $geometry: { type: 'Point', coordinates: [destLng, destLat] } }
    }
  })
  .sort({ 'optimization.safetyScore': -1 })
  .limit(maxRoutes);
};

routeSchema.statics.getPopularRoutes = function(category?: string, limit: number = 10) {
  const query: any = { status: 'active' };
  if (category) query['metadata.category'] = category;

  return this.find(query)
    .sort({ 'analytics.usageCount': -1 })
    .limit(limit);
};

routeSchema.statics.getRouteAnalytics = function(startDate: Date, endDate: Date) {
  return this.aggregate([
    {
      $match: {
        status: 'active',
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$metadata.category',
        totalRoutes: { $sum: 1 },
        averageRating: { $avg: '$analytics.averageRating' },
        averageUsage: { $avg: '$analytics.usageCount' },
        averageEcoScore: { $avg: '$optimization.ecoScore' },
        averageSafetyScore: { $avg: '$optimization.safetyScore' },
        totalComplaints: { $sum: '$analytics.complaintsCount' },
        totalIncidents: { $sum: '$analytics.incidentsCount' }
      }
    },
    {
      $sort: { totalRoutes: -1 }
    }
  ]);
};

// Pre-save middleware
routeSchema.pre('save', function(next) {
  // Generate unique ID if not provided
  if (!this.id) {
    this.id = `route_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Calculate optimization scores if not set
  if (this.isModified('attributes') || this.isModified('restrictions') || this.isNew) {
    this.calculateEcoScore();
    this.calculateSafetyScore();
  }

  // Increment version on update
  if (!this.isNew && this.isModified()) {
    this.metadata.version += 1;
  }

  next();
});

export const Route = mongoose.model<IRoute>('Route', routeSchema);

// Export types
export type { IRoute };
