import mongoose, { Schema, Document } from 'mongoose';

export interface IPrediction extends Document {
  id: string;
  intersectionId: string;
  predictionType: 'congestion' | 'volume' | 'speed' | 'travel_time' | 'incident_probability' | 'air_quality' | 'noise_level' | 'energy_consumption';
  predictedValue: number;
  confidence: number; // 0-100
  predictionHorizon: number; // minutes ahead
  timestamp: Date;
  actualValue?: number; // actual value when available
  accuracy?: number; // prediction accuracy when actual value is known
  factors: Array<{
    factor: string;
    impact: number; // -100 to 100
    weight: number; // 0-1
  }>;
  model: {
    name: string;
    version: string;
    algorithm: string;
    hyperparameters: Record<string, any>;
  };
  inputData: {
    historicalData: Array<{
      timestamp: Date;
      value: number;
      weather?: any;
      incidents?: any;
    }>;
    currentConditions: {
      weather: any;
      traffic: any;
      timeOfDay: string;
      dayOfWeek: string;
      season: string;
      events: any[];
    };
  };
  metadata: {
    processingTime: number; // milliseconds
    dataQuality: number; // 0-100
    confidenceInterval: {
      lower: number;
      upper: number;
    };
    featureImportance: Record<string, number>;
    anomalies: string[];
  };
  status: 'pending' | 'completed' | 'failed' | 'validated';
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const predictionSchema = new Schema<IPrediction>({
  id: { type: String, required: true, unique: true },
  intersectionId: { type: String, required: true, index: true },
  predictionType: {
    type: String,
    enum: ['congestion', 'volume', 'speed', 'travel_time', 'incident_probability', 'air_quality', 'noise_level', 'energy_consumption'],
    required: true
  },
  predictedValue: { type: Number, required: true },
  confidence: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  predictionHorizon: {
    type: Number,
    required: true,
    min: 1,
    max: 1440 // 24 hours in minutes
  },
  timestamp: { type: Date, required: true, index: true },
  actualValue: { type: Number },
  accuracy: {
    type: Number,
    min: 0,
    max: 100
  },
  factors: [{
    factor: { type: String, required: true },
    impact: {
      type: Number,
      required: true,
      min: -100,
      max: 100
    },
    weight: {
      type: Number,
      required: true,
      min: 0,
      max: 1
    }
  }],
  model: {
    name: { type: String, required: true },
    version: { type: String, required: true },
    algorithm: { type: String, required: true },
    hyperparameters: { type: Schema.Types.Mixed, default: {} }
  },
  inputData: {
    historicalData: [{
      timestamp: { type: Date, required: true },
      value: { type: Number, required: true },
      weather: Schema.Types.Mixed,
      incidents: Schema.Types.Mixed
    }],
    currentConditions: {
      weather: { type: Schema.Types.Mixed, default: {} },
      traffic: { type: Schema.Types.Mixed, default: {} },
      timeOfDay: { type: String, required: true },
      dayOfWeek: { type: String, required: true },
      season: { type: String, required: true },
      events: [{ type: Schema.Types.Mixed, default: [] }]
    }
  },
  metadata: {
    processingTime: { type: Number, required: true, min: 0 },
    dataQuality: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    confidenceInterval: {
      lower: { type: Number, required: true },
      upper: { type: Number, required: true }
    },
    featureImportance: { type: Schema.Types.Mixed, default: {} },
    anomalies: [{ type: String }]
  },
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed', 'validated'],
    default: 'pending'
  },
  error: { type: String }
}, {
  timestamps: true,
  collection: 'predictions'
});

// Indexes for performance
predictionSchema.index({ intersectionId: 1, timestamp: -1 });
predictionSchema.index({ predictionType: 1 });
predictionSchema.index({ status: 1 });
predictionSchema.index({ confidence: -1 });
predictionSchema.index({ 'model.name': 1 });
predictionSchema.index({ timestamp: -1 });

// Compound indexes for common queries
predictionSchema.index({ intersectionId: 1, predictionType: 1, timestamp: -1 });
predictionSchema.index({ status: 1, timestamp: -1 });

// TTL index for old predictions (keep for 30 days)
predictionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

// Virtual for prediction age in minutes
predictionSchema.virtual('ageMinutes').get(function() {
  return Math.floor((Date.now() - this.timestamp.getTime()) / (1000 * 60));
});

// Virtual for isExpired
predictionSchema.virtual('isExpired').get(function() {
  const ageMinutes = Math.floor((Date.now() - this.timestamp.getTime()) / (1000 * 60));
  return ageMinutes > this.predictionHorizon;
});

// Instance methods
predictionSchema.methods.validatePrediction = function(actualValue: number): void {
  this.actualValue = actualValue;

  // Calculate accuracy based on prediction type
  switch (this.predictionType) {
    case 'congestion':
    case 'volume':
      // Percentage accuracy
      this.accuracy = Math.max(0, 100 - Math.abs(this.predictedValue - actualValue));
      break;
    case 'speed':
      // Speed accuracy (within 5 km/h = 100% accuracy)
      const speedDiff = Math.abs(this.predictedValue - actualValue);
      this.accuracy = Math.max(0, 100 - (speedDiff / 5) * 100);
      break;
    case 'travel_time':
      // Time accuracy (within 2 minutes = 100% accuracy)
      const timeDiff = Math.abs(this.predictedValue - actualValue);
      this.accuracy = Math.max(0, 100 - (timeDiff / 2) * 100);
      break;
    default:
      // Generic percentage accuracy
      this.accuracy = Math.max(0, 100 - Math.abs(this.predictedValue - actualValue));
  }

  this.status = 'validated';
};

predictionSchema.methods.getPredictionQuality = function(): 'excellent' | 'good' | 'fair' | 'poor' {
  if (this.confidence >= 90) return 'excellent';
  if (this.confidence >= 75) return 'good';
  if (this.confidence >= 60) return 'fair';
  return 'poor';
};

predictionSchema.methods.getAccuracyRating = function(): 'excellent' | 'good' | 'fair' | 'poor' | null {
  if (!this.accuracy) return null;
  if (this.accuracy >= 95) return 'excellent';
  if (this.accuracy >= 85) return 'good';
  if (this.accuracy >= 70) return 'fair';
  return 'poor';
};

// Static methods
predictionSchema.statics.getLatestPredictions = function(intersectionId: string, type?: string, limit: number = 10) {
  const query: any = { intersectionId, status: 'completed' };
  if (type) query.predictionType = type;

  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(limit);
};

predictionSchema.statics.getPredictionsByTimeRange = function(
  intersectionId: string,
  startTime: Date,
  endTime: Date,
  type?: string
) {
  const query: any = {
    intersectionId,
    timestamp: { $gte: startTime, $lte: endTime },
    status: 'completed'
  };
  if (type) query.predictionType = type;

  return this.find(query).sort({ timestamp: 1 });
};

predictionSchema.statics.getAverageAccuracy = function(intersectionId: string, type?: string, days: number = 7) {
  const query: any = {
    intersectionId,
    status: 'validated',
    createdAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
  };
  if (type) query.predictionType = type;

  return this.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        averageAccuracy: { $avg: '$accuracy' },
        totalPredictions: { $sum: 1 },
        highAccuracyCount: {
          $sum: { $cond: [{ $gte: ['$accuracy', 90] }, 1, 0] }
        }
      }
    }
  ]);
};

predictionSchema.statics.getModelPerformance = function(modelName: string, days: number = 30) {
  return this.aggregate([
    {
      $match: {
        'model.name': modelName,
        status: 'validated',
        createdAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
      }
    },
    {
      $group: {
        _id: '$predictionType',
        averageAccuracy: { $avg: '$accuracy' },
        averageConfidence: { $avg: '$confidence' },
        totalPredictions: { $sum: 1 },
        averageProcessingTime: { $avg: '$metadata.processingTime' }
      }
    },
    {
      $sort: { averageAccuracy: -1 }
    }
  ]);
};

predictionSchema.statics.findAnomalousPredictions = function(intersectionId: string, threshold: number = 50) {
  return this.find({
    intersectionId,
    status: 'validated',
    accuracy: { $lt: threshold },
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
  }).sort({ accuracy: 1 });
};

// Pre-save middleware
predictionSchema.pre('save', function(next) {
  // Generate unique ID if not provided
  if (!this.id) {
    this.id = `pred_${this.intersectionId}_${this.predictionType}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Validate confidence interval
  if (this.metadata.confidenceInterval.lower > this.predictedValue ||
      this.metadata.confidenceInterval.upper < this.predictedValue) {
    return next(new Error('Predicted value must be within confidence interval'));
  }

  next();
});

export const Prediction = mongoose.model<IPrediction>('Prediction', predictionSchema);

// Export types
export type { IPrediction };
