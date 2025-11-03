import mongoose, { Schema, Document } from 'mongoose';
import { getPostgresPool } from '../config/database';

export interface IIntersection extends Document {
  id: string;
  name: string;
  location: {
    type: string;
    coordinates: [number, number]; // [longitude, latitude]
  };
  intersectionType: 'signalized' | 'roundabout' | 'stop_sign' | 'yield' | 'uncontrolled';
  lanesCount: number;
  trafficVolumeDaily: number;
  signalTiming: {
    cycleLength: number; // in seconds
    phases: Array<{
      id: string;
      duration: number;
      movements: string[]; // ['north-south', 'east-west', 'pedestrian']
    }>;
  };
  connectedRoads: Array<{
    roadId: string;
    direction: 'north' | 'south' | 'east' | 'west' | 'northeast' | 'northwest' | 'southeast' | 'southwest';
    lanes: number;
    speedLimit: number;
  }>;
  sensors: Array<{
    sensorId: string;
    type: 'camera' | 'inductive_loop' | 'radar' | 'lidar' | 'ultrasonic';
    location: {
      type: string;
      coordinates: [number, number];
    };
    status: 'active' | 'inactive' | 'maintenance';
    lastReading: Date;
  }>;
  environmentalData: {
    airQualityIndex: number;
    noiseLevel: number;
    temperature: number;
    humidity: number;
    windSpeed: number;
    windDirection: number;
  };
  energyConsumption: {
    trafficLights: number; // watts
    cameras: number;
    sensors: number;
    total: number;
  };
  maintenanceSchedule: Array<{
    type: 'routine' | 'repair' | 'upgrade';
    scheduledDate: Date;
    completedDate?: Date;
    description: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
  }>;
  performanceMetrics: {
    averageWaitTime: number; // seconds
    throughput: number; // vehicles per hour
    congestionIndex: number; // 0-100
    safetyScore: number; // 0-100
  };
  adaptiveSettings: {
    enabled: boolean;
    algorithm: 'fixed_time' | 'actuated' | 'adaptive' | 'predictive';
    parameters: {
      minGreen: number;
      maxGreen: number;
      yellowTime: number;
      allRedTime: number;
      pedestrianTiming: boolean;
      emergencyPriority: boolean;
    };
  };
  createdAt: Date;
  updatedAt: Date;
}

// MongoDB Schema
const intersectionSchema = new Schema<IIntersection>({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  intersectionType: {
    type: String,
    enum: ['signalized', 'roundabout', 'stop_sign', 'yield', 'uncontrolled'],
    required: true
  },
  lanesCount: { type: Number, required: true, min: 1 },
  trafficVolumeDaily: { type: Number, default: 0 },
  signalTiming: {
    cycleLength: { type: Number, default: 120 },
    phases: [{
      id: { type: String, required: true },
      duration: { type: Number, required: true },
      movements: [{ type: String }]
    }]
  },
  connectedRoads: [{
    roadId: { type: String, required: true },
    direction: {
      type: String,
      enum: ['north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest']
    },
    lanes: { type: Number, required: true },
    speedLimit: { type: Number, required: true }
  }],
  sensors: [{
    sensorId: { type: String, required: true },
    type: {
      type: String,
      enum: ['camera', 'inductive_loop', 'radar', 'lidar', 'ultrasonic']
    },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] }
    },
    status: { type: String, enum: ['active', 'inactive', 'maintenance'], default: 'active' },
    lastReading: { type: Date }
  }],
  environmentalData: {
    airQualityIndex: { type: Number, default: 50 },
    noiseLevel: { type: Number, default: 60 },
    temperature: { type: Number, default: 20 },
    humidity: { type: Number, default: 50 },
    windSpeed: { type: Number, default: 5 },
    windDirection: { type: Number, default: 0 }
  },
  energyConsumption: {
    trafficLights: { type: Number, default: 150 },
    cameras: { type: Number, default: 50 },
    sensors: { type: Number, default: 25 },
    total: { type: Number, default: 225 }
  },
  maintenanceSchedule: [{
    type: { type: String, enum: ['routine', 'repair', 'upgrade'], required: true },
    scheduledDate: { type: Date, required: true },
    completedDate: { type: Date },
    description: { type: String, required: true },
    priority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' }
  }],
  performanceMetrics: {
    averageWaitTime: { type: Number, default: 30 },
    throughput: { type: Number, default: 1800 },
    congestionIndex: { type: Number, default: 25, min: 0, max: 100 },
    safetyScore: { type: Number, default: 85, min: 0, max: 100 }
  },
  adaptiveSettings: {
    enabled: { type: Boolean, default: false },
    algorithm: {
      type: String,
      enum: ['fixed_time', 'actuated', 'adaptive', 'predictive'],
      default: 'fixed_time'
    },
    parameters: {
      minGreen: { type: Number, default: 10 },
      maxGreen: { type: Number, default: 60 },
      yellowTime: { type: Number, default: 4 },
      allRedTime: { type: Number, default: 2 },
      pedestrianTiming: { type: Boolean, default: true },
      emergencyPriority: { type: Boolean, default: true }
    }
  }
}, {
  timestamps: true,
  collection: 'intersections'
});

// Indexes for performance
intersectionSchema.index({ location: '2dsphere' });
intersectionSchema.index({ 'sensors.sensorId': 1 });
intersectionSchema.index({ intersectionType: 1 });
intersectionSchema.index({ 'adaptiveSettings.enabled': 1 });
intersectionSchema.index({ createdAt: -1 });

// PostgreSQL queries and functions
export class IntersectionPostgres {
  static async createIntersection(intersectionData: Partial<IIntersection>): Promise<any> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        INSERT INTO intersections (
          id, name, location, intersection_type, lanes_count,
          traffic_volume_daily, created_at, updated_at
        ) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4, $5, $6, NOW(), NOW())
        RETURNING *
      `;

      const values = [
        intersectionData.id,
        intersectionData.name,
        `POINT(${intersectionData.location?.coordinates[0]} ${intersectionData.location?.coordinates[1]})`,
        intersectionData.intersectionType,
        intersectionData.lanesCount,
        intersectionData.trafficVolumeDaily || 0
      ];

      const result = await client.query(query, values);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  static async getIntersectionById(id: string): Promise<any> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT
          id, name, intersection_type, lanes_count, traffic_volume_daily,
          ST_AsGeoJSON(location) as location,
          created_at, updated_at
        FROM intersections
        WHERE id = $1
      `;

      const result = await client.query(query, [id]);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  static async getIntersectionsInRadius(longitude: number, latitude: number, radiusMeters: number): Promise<any[]> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT
          id, name, intersection_type, lanes_count, traffic_volume_daily,
          ST_AsGeoJSON(location) as location,
          ST_Distance(location, ST_GeomFromText($1, 4326)) as distance,
          created_at, updated_at
        FROM intersections
        WHERE ST_DWithin(location, ST_GeomFromText($1, 4326), $2)
        ORDER BY distance
      `;

      const point = `POINT(${longitude} ${latitude})`;
      const result = await client.query(query, [point, radiusMeters]);
      return result.rows;
    } finally {
      client.release();
    }
  }

  static async updateTrafficVolume(id: string, volume: number): Promise<void> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        UPDATE intersections
        SET traffic_volume_daily = $2, updated_at = NOW()
        WHERE id = $1
      `;

      await client.query(query, [id, volume]);
    } finally {
      client.release();
    }
  }

  static async getIntersectionStats(): Promise<any> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT
          COUNT(*) as total_intersections,
          AVG(traffic_volume_daily) as avg_daily_volume,
          SUM(traffic_volume_daily) as total_daily_volume,
          intersection_type,
          COUNT(*) as count_by_type
        FROM intersections
        GROUP BY intersection_type
      `;

      const result = await client.query(query);
      return result.rows;
    } finally {
      client.release();
    }
  }

  static async getNearbyIntersectionsForRouting(startLng: number, startLat: number, endLng: number, endLat: number): Promise<any[]> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT
          id, name, intersection_type, lanes_count,
          ST_AsGeoJSON(location) as location,
          ST_Distance(location, ST_GeomFromText($1, 4326)) as distance_from_start,
          ST_Distance(location, ST_GeomFromText($2, 4326)) as distance_from_end
        FROM intersections
        WHERE ST_DWithin(location, ST_GeomFromText($1, 4326), 5000)
           OR ST_DWithin(location, ST_GeomFromText($2, 4326), 5000)
        ORDER BY
          LEAST(
            ST_Distance(location, ST_GeomFromText($1, 4326)),
            ST_Distance(location, ST_GeomFromText($2, 4326))
          )
        LIMIT 50
      `;

      const startPoint = `POINT(${startLng} ${startLat})`;
      const endPoint = `POINT(${endLng} ${endLat})`;

      const result = await client.query(query, [startPoint, endPoint]);
      return result.rows;
    } finally {
      client.release();
    }
  }
}

// Create and export the model
export const Intersection = mongoose.model<IIntersection>('Intersection', intersectionSchema);

// Export types
export type { IIntersection };
