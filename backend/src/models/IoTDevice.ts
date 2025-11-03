import mongoose, { Schema, Document } from 'mongoose';

export interface IIoTDevice extends Document {
  deviceId: string;
  name: string;
  type: 'traffic_sensor' | 'air_quality' | 'weather_station' | 'camera' | 'radar' | 'induction_loop' | 'smart_light' | 'parking_sensor' | 'noise_monitor' | 'vibration_sensor';
  manufacturer: string;
  model: string;
  firmwareVersion: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
    address: string;
    intersectionId?: string;
    zone: string;
    installationHeight: number; // meters
    installationAngle: number; // degrees
  };
  configuration: {
    samplingRate: number; // readings per minute
    transmissionInterval: number; // seconds
    batteryLevel?: number; // percentage
    powerSource: 'battery' | 'solar' | 'grid' | 'wireless';
    communicationProtocol: 'mqtt' | 'coap' | 'http' | 'websocket' | 'lorawan' | 'sigfox';
    encryptionEnabled: boolean;
    compressionEnabled: boolean;
  };
  capabilities: {
    sensors: Array<{
      type: string;
      unit: string;
      range: {
        min: number;
        max: number;
      };
      accuracy: number; // percentage
      precision: number;
    }>;
    actuators: Array<{
      type: string;
      controlRange: {
        min: number;
        max: number;
      };
      responseTime: number; // milliseconds
    }>;
    cameras?: Array<{
      resolution: string;
      nightVision: boolean;
      fieldOfView: number; // degrees
      frameRate: number; // fps
    }>;
  };
  connectivity: {
    networkType: 'wifi' | 'cellular' | 'ethernet' | 'bluetooth' | 'zigbee' | 'lorawan';
    signalStrength?: number; // dBm
    dataUsage: number; // MB per month
    lastConnected: Date;
    connectionStatus: 'online' | 'offline' | 'intermittent' | 'maintenance';
    ipAddress?: string;
    macAddress?: string;
  };
  status: {
    operational: boolean;
    health: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
    lastMaintenance?: Date;
    nextMaintenance?: Date;
    errorCount: number;
    warningCount: number;
    uptime: number; // percentage
    batteryHealth?: number; // percentage
  };
  data: {
    lastReading?: any;
    readingCount: number;
    dataQuality: number; // 0-100
    anomalies: Array<{
      timestamp: Date;
      type: string;
      severity: 'low' | 'medium' | 'high';
      description: string;
    }>;
    calibrationHistory: Array<{
      date: Date;
      performedBy: string;
      results: any;
    }>;
  };
  maintenance: {
    schedule: Array<{
      type: 'routine' | 'preventive' | 'corrective' | 'calibration';
      frequency: number; // days
      lastPerformed?: Date;
      nextDue: Date;
      description: string;
    }>;
    alerts: Array<{
      type: string;
      severity: 'info' | 'warning' | 'error';
      message: string;
      triggeredAt: Date;
      acknowledged: boolean;
    }>;
    workOrders: Array<{
      id: string;
      type: string;
      status: 'open' | 'in_progress' | 'completed' | 'cancelled';
      assignedTo?: string;
      createdAt: Date;
      completedAt?: Date;
      notes: string;
    }>;
  };
  security: {
    authenticationKey?: string;
    encryptionKey?: string;
    lastSecurityAudit?: Date;
    vulnerabilities: Array<{
      cve: string;
      severity: string;
      description: string;
      discoveredAt: Date;
      patched: boolean;
    }>;
    accessLogs: Array<{
      timestamp: Date;
      action: string;
      userId?: string;
      ipAddress: string;
      success: boolean;
    }>;
  };
  metadata: {
    installedAt: Date;
    installedBy: string;
    warranty: {
      provider: string;
      expiresAt: Date;
      coverage: string;
    };
    cost: {
      purchasePrice: number;
      installationCost: number;
      maintenanceCostPerYear: number;
    };
    tags: string[];
    notes?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const iotDeviceSchema = new Schema<IIoTDevice>({
  deviceId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['traffic_sensor', 'air_quality', 'weather_station', 'camera', 'radar', 'induction_loop', 'smart_light', 'parking_sensor', 'noise_monitor', 'vibration_sensor'],
    required: true
  },
  manufacturer: { type: String, required: true },
  model: { type: String, required: true },
  firmwareVersion: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: function(coords: number[]) {
          return coords.length === 2 &&
                 coords[0] >= -180 && coords[0] <= 180 &&
                 coords[1] >= -90 && coords[1] <= 90;
        },
        message: 'Invalid coordinates'
      }
    },
    address: { type: String, required: true },
    intersectionId: String,
    zone: { type: String, required: true },
    installationHeight: { type: Number, default: 0 },
    installationAngle: { type: Number, default: 0 }
  },
  configuration: {
    samplingRate: { type: Number, required: true, min: 0.1 },
    transmissionInterval: { type: Number, required: true, min: 1 },
    batteryLevel: { type: Number, min: 0, max: 100 },
    powerSource: {
      type: String,
      enum: ['battery', 'solar', 'grid', 'wireless'],
      required: true
    },
    communicationProtocol: {
      type: String,
      enum: ['mqtt', 'coap', 'http', 'websocket', 'lorawan', 'sigfox'],
      required: true
    },
    encryptionEnabled: { type: Boolean, default: true },
    compressionEnabled: { type: Boolean, default: false }
  },
  capabilities: {
    sensors: [{
      type: { type: String, required: true },
      unit: { type: String, required: true },
      range: {
        min: { type: Number, required: true },
        max: { type: Number, required: true }
      },
      accuracy: { type: Number, required: true, min: 0, max: 100 },
      precision: { type: Number, required: true, min: 0 }
    }],
    actuators: [{
      type: { type: String, required: true },
      controlRange: {
        min: { type: Number, required: true },
        max: { type: Number, required: true }
      },
      responseTime: { type: Number, required: true, min: 0 }
    }],
    cameras: [{
      resolution: { type: String, required: true },
      nightVision: { type: Boolean, default: false },
      fieldOfView: { type: Number, required: true, min: 0, max: 360 },
      frameRate: { type: Number, required: true, min: 1 }
    }]
  },
  connectivity: {
    networkType: {
      type: String,
      enum: ['wifi', 'cellular', 'ethernet', 'bluetooth', 'zigbee', 'lorawan'],
      required: true
    },
    signalStrength: { type: Number, min: -100, max: 0 },
    dataUsage: { type: Number, default: 0, min: 0 },
    lastConnected: { type: Date, default: Date.now },
    connectionStatus: {
      type: String,
      enum: ['online', 'offline', 'intermittent', 'maintenance'],
      default: 'offline'
    },
    ipAddress: String,
    macAddress: String
  },
  status: {
    operational: { type: Boolean, default: true },
    health: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor', 'critical'],
      default: 'good'
    },
    lastMaintenance: Date,
    nextMaintenance: Date,
    errorCount: { type: Number, default: 0 },
    warningCount: { type: Number, default: 0 },
    uptime: { type: Number, default: 100, min: 0, max: 100 },
    batteryHealth: { type: Number, min: 0, max: 100 }
  },
  data: {
    lastReading: Schema.Types.Mixed,
    readingCount: { type: Number, default: 0 },
    dataQuality: { type: Number, default: 90, min: 0, max: 100 },
    anomalies: [{
      timestamp: { type: Date, default: Date.now },
      type: { type: String, required: true },
      severity: {
        type: String,
        enum: ['low', 'medium', 'high'],
        required: true
      },
      description: { type: String, required: true }
    }],
    calibrationHistory: [{
      date: { type: Date, default: Date.now },
      performedBy: { type: String, required: true },
      results: Schema.Types.Mixed
    }]
  },
  maintenance: {
    schedule: [{
      type: {
        type: String,
        enum: ['routine', 'preventive', 'corrective', 'calibration'],
        required: true
      },
      frequency: { type: Number, required: true, min: 1 },
      lastPerformed: Date,
      nextDue: { type: Date, required: true },
      description: { type: String, required: true }
    }],
    alerts: [{
      type: { type: String, required: true },
      severity: {
        type: String,
        enum: ['info', 'warning', 'error'],
        required: true
      },
      message: { type: String, required: true },
      triggeredAt: { type: Date, default: Date.now },
      acknowledged: { type: Boolean, default: false }
    }],
    workOrders: [{
      id: { type: String, required: true },
      type: { type: String, required: true },
      status: {
        type: String,
        enum: ['open', 'in_progress', 'completed', 'cancelled'],
        required: true
      },
      assignedTo: String,
      createdAt: { type: Date, default: Date.now },
      completedAt: Date,
      notes: { type: String, required: true }
    }]
  },
  security: {
    authenticationKey: String,
    encryptionKey: String,
    lastSecurityAudit: Date,
    vulnerabilities: [{
      cve: { type: String, required: true },
      severity: { type: String, required: true },
      description: { type: String, required: true },
      discoveredAt: { type: Date, default: Date.now },
      patched: { type: Boolean, default: false }
    }],
    accessLogs: [{
      timestamp: { type: Date, default: Date.now },
      action: { type: String, required: true },
      userId: String,
      ipAddress: { type: String, required: true },
      success: { type: Boolean, required: true }
    }]
  },
  metadata: {
    installedAt: { type: Date, default: Date.now },
    installedBy: { type: String, required: true },
    warranty: {
      provider: { type: String, required: true },
      expiresAt: { type: Date, required: true },
      coverage: { type: String, required: true }
    },
    cost: {
      purchasePrice: { type: Number, required: true },
      installationCost: { type: Number, required: true },
      maintenanceCostPerYear: { type: Number, required: true }
    },
    tags: [{ type: String }],
    notes: String
  }
}, {
  timestamps: true,
  collection: 'iot_devices'
});

// Indexes for performance
iotDeviceSchema.index({ 'location': '2dsphere' });
iotDeviceSchema.index({ deviceId: 1 }, { unique: true });
iotDeviceSchema.index({ type: 1 });
iotDeviceSchema.index({ 'connectivity.connectionStatus': 1 });
iotDeviceSchema.index({ 'status.operational': 1 });
iotDeviceSchema.index({ 'status.health': 1 });
iotDeviceSchema.index({ intersectionId: 1 });
iotDeviceSchema.index({ 'location.zone': 1 });

// Compound indexes
iotDeviceSchema.index({ type: 1, 'connectivity.connectionStatus': 1 });
iotDeviceSchema.index({ 'status.operational': 1, 'status.health': 1 });
iotDeviceSchema.index({ intersectionId: 1, type: 1 });

// Virtual for age in days
iotDeviceSchema.virtual('ageDays').get(function() {
  return Math.floor((Date.now() - this.metadata.installedAt.getTime()) / (1000 * 60 * 60 * 24));
});

// Virtual for warranty status
iotDeviceSchema.virtual('warrantyStatus').get(function() {
  const now = new Date();
  return this.metadata.warranty.expiresAt > now ? 'active' : 'expired';
});

// Virtual for maintenance status
iotDeviceSchema.virtual('maintenanceStatus').get(function() {
  const now = new Date();
  const urgentMaintenance = this.maintenance.schedule.some(s =>
    s.nextDue <= now && s.type !== 'routine'
  );
  const routineMaintenance = this.maintenance.schedule.some(s =>
    s.nextDue <= new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) // Next 7 days
  );

  if (urgentMaintenance) return 'urgent';
  if (routineMaintenance) return 'due_soon';
  return 'up_to_date';
});

// Instance methods
iotDeviceSchema.methods.updateConnectivity = function(status: string, signalStrength?: number) {
  this.connectivity.connectionStatus = status as any;
  if (signalStrength !== undefined) {
    this.connectivity.signalStrength = signalStrength;
  }
  this.connectivity.lastConnected = new Date();

  // Log access
  this.security.accessLogs.push({
    timestamp: new Date(),
    action: 'connectivity_update',
    ipAddress: 'system',
    success: true
  });

  return this.save();
};

iotDeviceSchema.methods.recordReading = function(reading: any) {
  this.data.lastReading = reading;
  this.data.readingCount += 1;

  // Update connectivity status
  this.connectivity.lastConnected = new Date();
  if (this.connectivity.connectionStatus !== 'online') {
    this.connectivity.connectionStatus = 'online';
  }

  return this.save();
};

iotDeviceSchema.methods.reportAnomaly = function(type: string, severity: string, description: string) {
  this.data.anomalies.push({
    timestamp: new Date(),
    type,
    severity: severity as any,
    description
  });

  // Keep only last 100 anomalies
  if (this.data.anomalies.length > 100) {
    this.data.anomalies = this.data.anomalies.slice(-100);
  }

  return this.save();
};

iotDeviceSchema.methods.addMaintenanceAlert = function(type: string, severity: string, message: string) {
  this.maintenance.alerts.push({
    type,
    severity: severity as any,
    message,
    triggeredAt: new Date(),
    acknowledged: false
  });

  return this.save();
};

iotDeviceSchema.methods.createWorkOrder = function(
  type: string,
  assignedTo: string,
  notes: string
) {
  const workOrderId = `wo_${this.deviceId}_${Date.now()}`;

  this.maintenance.workOrders.push({
    id: workOrderId,
    type,
    status: 'open',
    assignedTo,
    createdAt: new Date(),
    notes
  });

  return this.save();
};

iotDeviceSchema.methods.updateFirmware = function(newVersion: string, performedBy: string) {
  this.firmwareVersion = newVersion;

  // Log security event
  this.security.accessLogs.push({
    timestamp: new Date(),
    action: 'firmware_update',
    userId: performedBy,
    ipAddress: 'system',
    success: true
  });

  return this.save();
};

iotDeviceSchema.methods.calibrate = function(performedBy: string, results: any) {
  this.data.calibrationHistory.push({
    date: new Date(),
    performedBy,
    results
  });

  // Update next calibration date
  const calibrationSchedule = this.maintenance.schedule.find(s => s.type === 'calibration');
  if (calibrationSchedule) {
    calibrationSchedule.lastPerformed = new Date();
    calibrationSchedule.nextDue = new Date(Date.now() + calibrationSchedule.frequency * 24 * 60 * 60 * 1000);
  }

  return this.save();
};

// Static methods
iotDeviceSchema.statics.findByLocation = function(longitude: number, latitude: number, radiusMeters: number = 1000) {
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

iotDeviceSchema.statics.findByType = function(type: string, operationalOnly: boolean = false) {
  const query: any = { type };
  if (operationalOnly) {
    query['status.operational'] = true;
    query['connectivity.connectionStatus'] = 'online';
  }

  return this.find(query);
};

iotDeviceSchema.statics.findDevicesNeedingMaintenance = function() {
  const now = new Date();
  const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  return this.find({
    $or: [
      { 'maintenance.schedule.nextDue': { $lte: nextWeek } },
      { 'status.health': { $in: ['poor', 'critical'] } },
      { 'connectivity.connectionStatus': 'offline' },
      { 'status.errorCount': { $gt: 10 } }
    ]
  });
};

iotDeviceSchema.statics.getDeviceStatistics = function() {
  return this.aggregate([
    {
      $group: {
        _id: null,
        totalDevices: { $sum: 1 },
        byType: {
          $push: '$type'
        },
        byStatus: {
          $push: '$connectivity.connectionStatus'
        },
        byHealth: {
          $push: '$status.health'
        },
        operationalCount: {
          $sum: { $cond: ['$status.operational', 1, 0] }
        },
        averageUptime: { $avg: '$status.uptime' },
        averageDataQuality: { $avg: '$data.dataQuality' }
      }
    },
    {
      $project: {
        totalDevices: 1,
        operationalCount: 1,
        operationalPercentage: {
          $multiply: [{ $divide: ['$operationalCount', '$totalDevices'] }, 100]
        },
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
        healthBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: '$byHealth' },
              as: 'health',
              in: {
                k: '$$health',
                v: {
                  $size: {
                    $filter: {
                      input: '$byHealth',
                      cond: { $eq: ['$$this', '$$health'] }
                    }
                  }
                }
              }
            }
          }
        },
        averageUptime: 1,
        averageDataQuality: 1
      }
    }
  ]);
};

iotDeviceSchema.statics.findOfflineDevices = function(thresholdMinutes: number = 30) {
  const threshold = new Date(Date.now() - thresholdMinutes * 60 * 1000);

  return this.find({
    'connectivity.lastConnected': { $lt: threshold },
    'connectivity.connectionStatus': { $ne: 'maintenance' }
  });
};

// Pre-save middleware
iotDeviceSchema.pre('save', function(next) {
  // Validate device ID format
  if (!/^iot_[a-zA-Z0-9_-]+$/.test(this.deviceId)) {
    return next(new Error('Invalid device ID format. Must start with "iot_" and contain only alphanumeric characters, hyphens, and underscores.'));
  }

  // Auto-generate maintenance schedule if not present
  if (this.isNew && (!this.maintenance.schedule || this.maintenance.schedule.length === 0)) {
    const now = new Date();
    this.maintenance.schedule = [
      {
        type: 'routine',
        frequency: 90, // 90 days
        nextDue: new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000),
        description: 'Routine maintenance and inspection'
      },
      {
        type: 'calibration',
        frequency: 180, // 180 days
        nextDue: new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000),
        description: 'Sensor calibration and accuracy check'
      }
    ];
  }

  // Update uptime calculation
  if (this.isModified('connectivity.lastConnected') || this.isNew) {
    // This would be calculated based on historical connectivity data
    // For now, we'll use a simple approximation
    this.status.uptime = this.connectivity.connectionStatus === 'online' ? 95 : 80;
  }

  next();
});

export const IoTDevice = mongoose.model<IIoTDevice>('IoTDevice', iotDeviceSchema);

// Export types
export type { IIoTDevice };
