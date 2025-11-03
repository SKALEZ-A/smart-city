import mongoose, { Schema, Document } from 'mongoose';
import { getPostgresPool, getInfluxClient } from '../config/database';

export interface ITrafficData extends Document {
  id: string;
  intersectionId: string;
  timestamp: Date;
  vehicleCount: number;
  averageSpeed: number; // km/h
  congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  queueLength: number; // meters
  travelTime: number; // seconds
  weatherCondition: 'clear' | 'rain' | 'snow' | 'fog' | 'wind' | 'storm';
  visibility: number; // meters
  temperature: number; // celsius
  humidity: number; // percentage
  windSpeed: number; // km/h
  precipitation: number; // mm/h
  vehicleTypes: {
    cars: number;
    trucks: number;
    buses: number;
    motorcycles: number;
    bicycles: number;
    pedestrians: number;
  };
  laneData: Array<{
    laneId: string;
    vehicleCount: number;
    averageSpeed: number;
    occupancy: number; // percentage
    flow: number; // vehicles per hour per lane
  }>;
  incidentDetected: boolean;
  incidentType?: 'accident' | 'construction' | 'breakdown' | 'emergency' | 'congestion';
  emergencyVehicles: {
    ambulance: number;
    fire_truck: number;
    police: number;
    other: number;
  };
  airQualityData: {
    pm25: number; // µg/m³
    pm10: number;
    no2: number; // ppb
    co: number;
    o3: number;
    so2: number;
    aqi: number; // air quality index
  };
  noiseLevel: number; // dB
  energyConsumption: number; // kWh
  carbonEmissions: number; // kg CO2
  predictiveData: {
    predictedCongestion: number; // 0-100
    predictedTravelTime: number; // seconds
    confidence: number; // 0-100
    factors: string[]; // influencing factors
  };
  metadata: {
    dataSource: 'sensor' | 'camera' | 'crowdsourced' | 'simulation';
    processingTime: number; // milliseconds
    dataQuality: number; // 0-100
    anomalies: string[]; // detected anomalies
  };
}

// MongoDB Schema for recent traffic data
const trafficDataSchema = new Schema<ITrafficData>({
  id: { type: String, required: true, unique: true },
  intersectionId: { type: String, required: true, index: true },
  timestamp: { type: Date, required: true, index: true },
  vehicleCount: { type: Number, required: true, min: 0 },
  averageSpeed: { type: Number, required: true, min: 0 },
  congestionLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'severe'],
    required: true
  },
  queueLength: { type: Number, default: 0, min: 0 },
  travelTime: { type: Number, required: true, min: 0 },
  weatherCondition: {
    type: String,
    enum: ['clear', 'rain', 'snow', 'fog', 'wind', 'storm'],
    default: 'clear'
  },
  visibility: { type: Number, default: 10000, min: 0 },
  temperature: { type: Number, default: 20 },
  humidity: { type: Number, default: 50, min: 0, max: 100 },
  windSpeed: { type: Number, default: 5, min: 0 },
  precipitation: { type: Number, default: 0, min: 0 },
  vehicleTypes: {
    cars: { type: Number, default: 0 },
    trucks: { type: Number, default: 0 },
    buses: { type: Number, default: 0 },
    motorcycles: { type: Number, default: 0 },
    bicycles: { type: Number, default: 0 },
    pedestrians: { type: Number, default: 0 }
  },
  laneData: [{
    laneId: { type: String, required: true },
    vehicleCount: { type: Number, required: true },
    averageSpeed: { type: Number, required: true },
    occupancy: { type: Number, required: true, min: 0, max: 100 },
    flow: { type: Number, required: true }
  }],
  incidentDetected: { type: Boolean, default: false },
  incidentType: {
    type: String,
    enum: ['accident', 'construction', 'breakdown', 'emergency', 'congestion']
  },
  emergencyVehicles: {
    ambulance: { type: Number, default: 0 },
    fire_truck: { type: Number, default: 0 },
    police: { type: Number, default: 0 },
    other: { type: Number, default: 0 }
  },
  airQualityData: {
    pm25: { type: Number, default: 10 },
    pm10: { type: Number, default: 20 },
    no2: { type: Number, default: 20 },
    co: { type: Number, default: 0.5 },
    o3: { type: Number, default: 30 },
    so2: { type: Number, default: 5 },
    aqi: { type: Number, default: 50 }
  },
  noiseLevel: { type: Number, default: 65 },
  energyConsumption: { type: Number, default: 0 },
  carbonEmissions: { type: Number, default: 0 },
  predictiveData: {
    predictedCongestion: { type: Number, default: 25, min: 0, max: 100 },
    predictedTravelTime: { type: Number, required: true },
    confidence: { type: Number, default: 80, min: 0, max: 100 },
    factors: [{ type: String }]
  },
  metadata: {
    dataSource: {
      type: String,
      enum: ['sensor', 'camera', 'crowdsourced', 'simulation'],
      default: 'sensor'
    },
    processingTime: { type: Number, default: 0 },
    dataQuality: { type: Number, default: 90, min: 0, max: 100 },
    anomalies: [{ type: String }]
  }
}, {
  timestamps: true,
  collection: 'traffic_data'
});

// Indexes for performance
trafficDataSchema.index({ intersectionId: 1, timestamp: -1 });
trafficDataSchema.index({ timestamp: -1 });
trafficDataSchema.index({ congestionLevel: 1 });
trafficDataSchema.index({ 'metadata.dataSource': 1 });
trafficDataSchema.index({ incidentDetected: 1 });

// TTL index for automatic cleanup (keep data for 30 days)
trafficDataSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

// PostgreSQL functions for traffic data
export class TrafficDataPostgres {
  static async insertTrafficData(data: Partial<ITrafficData>): Promise<any> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        INSERT INTO traffic_data (
          id, intersection_id, vehicle_count, average_speed, congestion_level,
          queue_length, travel_time, timestamp, weather_condition, temperature,
          humidity, wind_speed, precipitation, incident_detected, incident_type,
          created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15, NOW(), NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          vehicle_count = EXCLUDED.vehicle_count,
          average_speed = EXCLUDED.average_speed,
          congestion_level = EXCLUDED.congestion_level,
          queue_length = EXCLUDED.queue_length,
          travel_time = EXCLUDED.travel_time,
          weather_condition = EXCLUDED.weather_condition,
          temperature = EXCLUDED.temperature,
          humidity = EXCLUDED.humidity,
          wind_speed = EXCLUDED.wind_speed,
          precipitation = EXCLUDED.precipitation,
          incident_detected = EXCLUDED.incident_detected,
          incident_type = EXCLUDED.incident_type,
          updated_at = NOW()
        RETURNING *
      `;

      const values = [
        data.id,
        data.intersectionId,
        data.vehicleCount,
        data.averageSpeed,
        data.congestionLevel,
        data.queueLength || 0,
        data.travelTime,
        data.timestamp,
        data.weatherCondition || 'clear',
        data.temperature || 20,
        data.humidity || 50,
        data.windSpeed || 5,
        data.precipitation || 0,
        data.incidentDetected || false,
        data.incidentType
      ];

      const result = await client.query(query, values);
      return result.rows[0];
    } finally {
      client.release();
    }
  }

  static async getTrafficDataByIntersection(intersectionId: string, hours: number = 24): Promise<any[]> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT * FROM traffic_data
        WHERE intersection_id = $1
          AND timestamp >= NOW() - INTERVAL '${hours} hours'
        ORDER BY timestamp DESC
      `;

      const result = await client.query(query, [intersectionId]);
      return result.rows;
    } finally {
      client.release();
    }
  }

  static async getCongestionStats(timeRange: string = '1 hour'): Promise<any[]> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT
          intersection_id,
          congestion_level,
          COUNT(*) as count,
          AVG(vehicle_count) as avg_vehicle_count,
          AVG(average_speed) as avg_speed,
          AVG(queue_length) as avg_queue_length,
          MAX(timestamp) as last_update
        FROM traffic_data
        WHERE timestamp >= NOW() - INTERVAL '${timeRange}'
        GROUP BY intersection_id, congestion_level
        ORDER BY intersection_id, count DESC
      `;

      const result = await client.query(query);
      return result.rows;
    } finally {
      client.release();
    }
  }

  static async getTrafficTrends(intersectionId: string, days: number = 7): Promise<any[]> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        SELECT
          DATE(timestamp) as date,
          EXTRACT(hour FROM timestamp) as hour,
          AVG(vehicle_count) as avg_vehicle_count,
          AVG(average_speed) as avg_speed,
          AVG(queue_length) as avg_queue_length,
          MODE() WITHIN GROUP (ORDER BY congestion_level) as dominant_congestion
        FROM traffic_data
        WHERE intersection_id = $1
          AND timestamp >= NOW() - INTERVAL '${days} days'
        GROUP BY DATE(timestamp), EXTRACT(hour FROM timestamp)
        ORDER BY date, hour
      `;

      const result = await client.query(query, [intersectionId]);
      return result.rows;
    } finally {
      client.release();
    }
  }

  static async detectAnomalies(intersectionId: string): Promise<any[]> {
    const pool = getPostgresPool();
    const client = await pool.connect();

    try {
      const query = `
        WITH stats AS (
          SELECT
            AVG(vehicle_count) as avg_count,
            STDDEV(vehicle_count) as stddev_count,
            AVG(average_speed) as avg_speed,
            STDDEV(average_speed) as stddev_speed
          FROM traffic_data
          WHERE intersection_id = $1
            AND timestamp >= NOW() - INTERVAL '7 days'
        )
        SELECT
          td.*,
          CASE
            WHEN ABS(td.vehicle_count - s.avg_count) > 2 * s.stddev_count THEN 'vehicle_count_anomaly'
            WHEN ABS(td.average_speed - s.avg_speed) > 2 * s.stddev_speed THEN 'speed_anomaly'
            ELSE NULL
          END as anomaly_type
        FROM traffic_data td, stats s
        WHERE td.intersection_id = $1
          AND td.timestamp >= NOW() - INTERVAL '1 hour'
          AND (
            ABS(td.vehicle_count - s.avg_count) > 2 * s.stddev_count
            OR ABS(td.average_speed - s.avg_speed) > 2 * s.stddev_speed
          )
        ORDER BY td.timestamp DESC
      `;

      const result = await client.query(query, [intersectionId]);
      return result.rows;
    } finally {
      client.release();
    }
  }
}

// InfluxDB functions for time-series data
export class TrafficDataInflux {
  static async writeTrafficMetrics(data: ITrafficData): Promise<void> {
    const client = getInfluxClient();

    try {
      const points = [{
        measurement: 'traffic_data',
        tags: {
          intersection_id: data.intersectionId,
          weather_condition: data.weatherCondition,
          day_of_week: new Date(data.timestamp).getDay().toString(),
          hour_of_day: new Date(data.timestamp).getHours().toString(),
          season: getSeason(data.timestamp)
        },
        fields: {
          vehicle_count: data.vehicleCount,
          average_speed: data.averageSpeed,
          congestion_level: getCongestionLevelValue(data.congestionLevel),
          queue_length: data.queueLength,
          travel_time: data.travelTime,
          temperature: data.temperature,
          humidity: data.humidity,
          visibility: data.visibility,
          precipitation: data.precipitation
        },
        timestamp: data.timestamp
      }];

      await client.writePoints(points);
    } catch (error) {
      console.error('Error writing to InfluxDB:', error);
      // Continue without throwing to avoid breaking the flow
    }
  }

  static async writeAirQualityData(intersectionId: string, data: any): Promise<void> {
    const client = getInfluxClient();

    try {
      const points = [{
        measurement: 'air_quality',
        tags: {
          sensor_id: `aq_${intersectionId}`,
          location: intersectionId,
          district: 'urban'
        },
        fields: {
          pm25: data.pm25,
          pm10: data.pm10,
          no2: data.no2,
          co: data.co,
          o3: data.o3,
          so2: data.so2,
          aqi: data.aqi
        },
        timestamp: new Date()
      }];

      await client.writePoints(points);
    } catch (error) {
      console.error('Error writing air quality data to InfluxDB:', error);
    }
  }

  static async queryTrafficData(intersectionId: string, hours: number = 24): Promise<any[]> {
    const client = getInfluxClient();

    try {
      const query = `
        SELECT * FROM traffic_data
        WHERE intersection_id = '${intersectionId}'
        AND time >= now() - ${hours}h
        ORDER BY time DESC
      `;

      const result = await client.query(query);
      return result;
    } catch (error) {
      console.error('Error querying InfluxDB:', error);
      return [];
    }
  }

  static async getCongestionHeatmap(hours: number = 1): Promise<any[]> {
    const client = getInfluxClient();

    try {
      const query = `
        SELECT
          MEAN(congestion_level) as avg_congestion,
          MEAN(vehicle_count) as avg_vehicles
        FROM traffic_data
        WHERE time >= now() - ${hours}h
        GROUP BY intersection_id
      `;

      const result = await client.query(query);
      return result;
    } catch (error) {
      console.error('Error querying congestion heatmap:', error);
      return [];
    }
  }
}

// Helper functions
function getSeason(date: Date): string {
  const month = date.getMonth();
  if (month >= 2 && month <= 4) return 'spring';
  if (month >= 5 && month <= 7) return 'summer';
  if (month >= 8 && month <= 10) return 'autumn';
  return 'winter';
}

function getCongestionLevelValue(level: string): number {
  switch (level) {
    case 'low': return 25;
    case 'medium': return 50;
    case 'high': return 75;
    case 'severe': return 100;
    default: return 0;
  }
}

// Create and export the model
export const TrafficData = mongoose.model<ITrafficData>('TrafficData', trafficDataSchema);

// Export types
export type { ITrafficData };
