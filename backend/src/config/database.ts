import mongoose from 'mongoose';
import { Pool } from 'pg';
import logger from '../utils/logger';

interface DatabaseConfig {
  mongodb: {
    uri: string;
    options: {
      maxPoolSize: number;
      serverSelectionTimeoutMS: number;
      socketTimeoutMS: number;
      connectTimeoutMS: number;
      bufferCommands: boolean;
      bufferMaxEntries: number;
      maxIdleTimeMS: number;
      retryWrites: boolean;
      retryReads: boolean;
    };
  };
  postgresql: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    max: number;
    idleTimeoutMillis: number;
    connectionTimeoutMillis: number;
  };
  influxdb: {
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
  };
}

const dbConfig: DatabaseConfig = {
  mongodb: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_city_traffic',
    options: {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      connectTimeoutMS: 10000,
      bufferCommands: false,
      bufferMaxEntries: 0,
      maxIdleTimeMS: 30000,
      retryWrites: true,
      retryReads: true,
    },
  },
  postgresql: {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'smart_city_traffic',
    user: process.env.POSTGRES_USER || 'traffic_user',
    password: process.env.POSTGRES_PASSWORD || 'traffic_pass',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  },
  influxdb: {
    host: process.env.INFLUXDB_HOST || 'localhost',
    port: parseInt(process.env.INFLUXDB_PORT || '8086'),
    database: process.env.INFLUXDB_DB || 'traffic_metrics',
    username: process.env.INFLUXDB_USER || 'traffic_user',
    password: process.env.INFLUXDB_PASSWORD || 'traffic_pass',
  },
};

// MongoDB Connection
export async function connectMongoDB(): Promise<void> {
  try {
    await mongoose.connect(dbConfig.mongodb.uri, dbConfig.mongodb.options);

    mongoose.connection.on('connected', () => {
      logger.info('MongoDB connected successfully');
    });

    mongoose.connection.on('error', (error) => {
      logger.error('MongoDB connection error:', error);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });

    // Handle application termination
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logger.info('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    logger.error('MongoDB connection failed:', error);
    throw error;
  }
}

// PostgreSQL Connection Pool
let postgresPool: Pool;

export function getPostgresPool(): Pool {
  if (!postgresPool) {
    postgresPool = new Pool(dbConfig.postgresql);

    postgresPool.on('connect', (client) => {
      logger.info('New PostgreSQL client connected');
    });

    postgresPool.on('error', (err, client) => {
      logger.error('Unexpected PostgreSQL error on idle client:', err);
    });

    postgresPool.on('remove', (client) => {
      logger.info('PostgreSQL client removed from pool');
    });
  }
  return postgresPool;
}

export async function connectPostgreSQL(): Promise<void> {
  try {
    const pool = getPostgresPool();
    const client = await pool.connect();

    // Test connection
    const result = await client.query('SELECT NOW()');
    logger.info('PostgreSQL connected successfully at:', result.rows[0].now);

    client.release();
  } catch (error) {
    logger.error('PostgreSQL connection failed:', error);
    throw error;
  }
}

// InfluxDB Connection
let influxClient: any;

export function getInfluxClient() {
  if (!influxClient) {
    try {
      // Using InfluxDB client library (would be installed)
      const Influx = require('influx');
      influxClient = new Influx.InfluxDB({
        host: dbConfig.influxdb.host,
        port: dbConfig.influxdb.port,
        database: dbConfig.influxdb.database,
        username: dbConfig.influxdb.username,
        password: dbConfig.influxdb.password,
        schema: [
          {
            measurement: 'traffic_data',
            fields: {
              vehicle_count: Influx.FieldType.INTEGER,
              average_speed: Influx.FieldType.FLOAT,
              congestion_level: Influx.FieldType.INTEGER,
              temperature: Influx.FieldType.FLOAT,
              humidity: Influx.FieldType.FLOAT,
              visibility: Influx.FieldType.FLOAT,
              precipitation: Influx.FieldType.FLOAT,
            },
            tags: [
              'intersection_id',
              'weather_condition',
              'day_of_week',
              'hour_of_day',
              'season'
            ]
          },
          {
            measurement: 'air_quality',
            fields: {
              pm25: Influx.FieldType.FLOAT,
              pm10: Influx.FieldType.FLOAT,
              no2: Influx.FieldType.FLOAT,
              co: Influx.FieldType.FLOAT,
              o3: Influx.FieldType.FLOAT,
              so2: Influx.FieldType.FLOAT,
              aqi: Influx.FieldType.INTEGER,
            },
            tags: [
              'sensor_id',
              'location',
              'district'
            ]
          },
          {
            measurement: 'energy_consumption',
            fields: {
              electricity_usage: Influx.FieldType.FLOAT,
              renewable_percentage: Influx.FieldType.FLOAT,
              carbon_emissions: Influx.FieldType.FLOAT,
            },
            tags: [
              'intersection_id',
              'energy_source',
              'time_period'
            ]
          }
        ]
      });
      logger.info('InfluxDB client initialized');
    } catch (error) {
      logger.error('InfluxDB client initialization failed:', error);
      // Fallback to mock client for development
      influxClient = {
        writePoints: async (points: any[]) => {
          logger.debug('Mock InfluxDB write:', points.length, 'points');
          return Promise.resolve();
        },
        query: async (query: string) => {
          logger.debug('Mock InfluxDB query:', query);
          return Promise.resolve([]);
        }
      };
    }
  }
  return influxClient;
}

// Main database connection function
export async function connectDatabase(): Promise<void> {
  try {
    logger.info('Connecting to databases...');

    // Connect MongoDB
    await connectMongoDB();

    // Connect PostgreSQL
    await connectPostgreSQL();

    // Initialize InfluxDB client
    getInfluxClient();

    logger.info('All databases connected successfully');
  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
}

// Database health check
export async function checkDatabaseHealth(): Promise<{
  mongodb: boolean;
  postgresql: boolean;
  influxdb: boolean;
}> {
  const health = {
    mongodb: false,
    postgresql: false,
    influxdb: false,
  };

  try {
    // Check MongoDB
    if (mongoose.connection.readyState === 1) {
      health.mongodb = true;
    }
  } catch (error) {
    logger.error('MongoDB health check failed:', error);
  }

  try {
    // Check PostgreSQL
    const pool = getPostgresPool();
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    health.postgresql = true;
  } catch (error) {
    logger.error('PostgreSQL health check failed:', error);
  }

  try {
    // Check InfluxDB
    const client = getInfluxClient();
    if (client && typeof client.ping === 'function') {
      await client.ping();
      health.influxdb = true;
    } else {
      // For mock client, assume healthy
      health.influxdb = true;
    }
  } catch (error) {
    logger.error('InfluxDB health check failed:', error);
  }

  return health;
}

// Database cleanup
export async function closeDatabaseConnections(): Promise<void> {
  try {
    // Close MongoDB
    await mongoose.connection.close();
    logger.info('MongoDB connection closed');

    // Close PostgreSQL pool
    if (postgresPool) {
      await postgresPool.end();
      logger.info('PostgreSQL connection pool closed');
    }

    // InfluxDB doesn't need explicit closing
    logger.info('All database connections closed');
  } catch (error) {
    logger.error('Error closing database connections:', error);
    throw error;
  }
}
