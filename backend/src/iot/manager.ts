import mqtt from 'mqtt';
import { EventEmitter } from 'events';
import { TrafficData, ITrafficData, TrafficDataInflux } from '../models/TrafficData';
import { Intersection } from '../models/Intersection';
import logger from '../utils/logger';

interface SensorData {
  sensorId: string;
  sensorType: 'camera' | 'inductive_loop' | 'radar' | 'lidar' | 'ultrasonic' | 'environmental';
  intersectionId: string;
  timestamp: Date;
  readings: {
    vehicleCount?: number;
    averageSpeed?: number;
    queueLength?: number;
    occupancy?: number;
    temperature?: number;
    humidity?: number;
    airQuality?: {
      pm25: number;
      pm10: number;
      no2: number;
      co: number;
      o3: number;
      so2: number;
    };
    noiseLevel?: number;
  };
  metadata: {
    batteryLevel?: number;
    signalStrength?: number;
    dataQuality: number;
    errorFlags: string[];
  };
}

interface IoTDevice {
  id: string;
  type: string;
  intersectionId: string;
  location: [number, number];
  status: 'online' | 'offline' | 'maintenance' | 'error';
  lastSeen: Date;
  config: {
    samplingRate: number; // Hz
    reportingInterval: number; // seconds
    thresholds: {
      vehicleCount: { min: number; max: number };
      speed: { min: number; max: number };
      temperature: { min: number; max: number };
    };
  };
}

class IoTManager extends EventEmitter {
  private mqttClient: mqtt.MqttClient | null = null;
  private devices: Map<string, IoTDevice> = new Map();
  private sensorBuffers: Map<string, SensorData[]> = new Map();
  private simulationIntervals: Map<string, NodeJS.Timeout> = new Map();
  private isInitialized = false;

  constructor() {
    super();
    this.setupEventHandlers();
  }

  async initialize(): Promise<void> {
    try {
      logger.info('Initializing IoT Manager...');

      await this.connectToMQTT();
      await this.discoverDevices();
      await this.startSensorSimulation();

      this.isInitialized = true;
      logger.info('IoT Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize IoT Manager:', error);
      throw error;
    }
  }

  private setupEventHandlers(): void {
    this.on('sensorData', this.handleSensorData.bind(this));
    this.on('deviceStatus', this.handleDeviceStatus.bind(this));
    this.on('anomaly', this.handleAnomaly.bind(this));
  }

  private async connectToMQTT(): Promise<void> {
    const mqttUrl = process.env.MQTT_URL || 'mqtt://localhost:1883';
    const mqttOptions = {
      clientId: `traffic-iot-manager-${Date.now()}`,
      username: process.env.MQTT_USERNAME,
      password: process.env.MQTT_PASSWORD,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 30000,
    };

    return new Promise((resolve, reject) => {
      this.mqttClient = mqtt.connect(mqttUrl, mqttOptions);

      this.mqttClient.on('connect', () => {
        logger.info('Connected to MQTT broker');
        this.subscribeToTopics();
        resolve();
      });

      this.mqttClient.on('error', (error) => {
        logger.error('MQTT connection error:', error);
        reject(error);
      });

      this.mqttClient.on('message', this.handleMQTTMessage.bind(this));
    });
  }

  private subscribeToTopics(): void {
    if (!this.mqttClient) return;

    const topics = [
      'traffic/sensors/+/data',
      'traffic/sensors/+/status',
      'traffic/devices/+/config',
      'traffic/emergency/+',
      'traffic/control/+'
    ];

    topics.forEach(topic => {
      this.mqttClient!.subscribe(topic, { qos: 1 }, (err) => {
        if (err) {
          logger.error(`Failed to subscribe to ${topic}:`, err);
        } else {
          logger.debug(`Subscribed to ${topic}`);
        }
      });
    });
  }

  private async discoverDevices(): Promise<void> {
    try {
      // Query database for registered IoT devices
      const intersections = await Intersection.find({}, 'id name location');

      // Create virtual IoT devices for each intersection
      for (const intersection of intersections) {
        await this.createVirtualDevices(intersection);
      }

      logger.info(`Discovered ${this.devices.size} IoT devices`);
    } catch (error) {
      logger.error('Device discovery failed:', error);
      throw error;
    }
  }

  private async createVirtualDevices(intersection: any): Promise<void> {
    const deviceTypes = [
      { type: 'camera', count: 2 },
      { type: 'inductive_loop', count: 4 },
      { type: 'radar', count: 2 },
      { type: 'environmental', count: 1 }
    ];

    for (const deviceType of deviceTypes) {
      for (let i = 0; i < deviceType.count; i++) {
        const deviceId = `sensor_${intersection.id}_${deviceType.type}_${i + 1}`;
        const device: IoTDevice = {
          id: deviceId,
          type: deviceType.type,
          intersectionId: intersection.id,
          location: [
            intersection.location.coordinates[0] + (Math.random() - 0.5) * 0.001,
            intersection.location.coordinates[1] + (Math.random() - 0.5) * 0.001
          ],
          status: 'online',
          lastSeen: new Date(),
          config: {
            samplingRate: 10, // 10 Hz
            reportingInterval: 30, // 30 seconds
            thresholds: {
              vehicleCount: { min: 0, max: 50 },
              speed: { min: 0, max: 120 },
              temperature: { min: -10, max: 50 }
            }
          }
        };

        this.devices.set(deviceId, device);
      }
    }
  }

  private async startSensorSimulation(): Promise<void> {
    logger.info('Starting sensor data simulation...');

    for (const [deviceId, device] of this.devices) {
      if (device.type !== 'environmental') {
        this.startDeviceSimulation(deviceId, device);
      }
    }

    // Start environmental sensor simulation (slower update rate)
    this.startEnvironmentalSimulation();
  }

  private startDeviceSimulation(deviceId: string, device: IoTDevice): void {
    const interval = setInterval(async () => {
      try {
        const sensorData = this.generateSensorData(deviceId, device);
        await this.processSensorData(sensorData);
      } catch (error) {
        logger.error(`Sensor simulation error for ${deviceId}:`, error);
      }
    }, device.config.reportingInterval * 1000);

    this.simulationIntervals.set(deviceId, interval);
  }

  private startEnvironmentalSimulation(): void {
    // Environmental sensors update every 5 minutes
    const interval = setInterval(async () => {
      try {
        for (const [deviceId, device] of this.devices) {
          if (device.type === 'environmental') {
            const sensorData = this.generateEnvironmentalData(deviceId, device);
            await this.processSensorData(sensorData);
          }
        }
      } catch (error) {
        logger.error('Environmental sensor simulation error:', error);
      }
    }, 5 * 60 * 1000);

    this.simulationIntervals.set('environmental', interval);
  }

  private generateSensorData(deviceId: string, device: IoTDevice): SensorData {
    const now = new Date();
    const baseData = this.getBaseTrafficData(device.intersectionId);

    let readings: any = {};

    switch (device.type) {
      case 'camera':
        readings = this.generateCameraData(baseData);
        break;
      case 'inductive_loop':
        readings = this.generateInductiveLoopData(baseData);
        break;
      case 'radar':
        readings = this.generateRadarData(baseData);
        break;
      case 'lidar':
        readings = this.generateLidarData(baseData);
        break;
    }

    return {
      sensorId: deviceId,
      sensorType: device.type,
      intersectionId: device.intersectionId,
      timestamp: now,
      readings,
      metadata: {
        batteryLevel: 85 + Math.random() * 10,
        signalStrength: 70 + Math.random() * 25,
        dataQuality: 0.85 + Math.random() * 0.1,
        errorFlags: Math.random() > 0.95 ? ['signal_interference'] : []
      }
    };
  }

  private generateEnvironmentalData(deviceId: string, device: IoTDevice): SensorData {
    const now = new Date();

    return {
      sensorId: deviceId,
      sensorType: 'environmental',
      intersectionId: device.intersectionId,
      timestamp: now,
      readings: {
        temperature: 15 + Math.random() * 20, // 15-35°C
        humidity: 40 + Math.random() * 40, // 40-80%
        airQuality: {
          pm25: 5 + Math.random() * 20,
          pm10: 10 + Math.random() * 30,
          no2: 10 + Math.random() * 30,
          co: 0.1 + Math.random() * 0.9,
          o3: 20 + Math.random() * 40,
          so2: 2 + Math.random() * 8
        },
        noiseLevel: 50 + Math.random() * 30 // 50-80 dB
      },
      metadata: {
        batteryLevel: 90 + Math.random() * 8,
        signalStrength: 80 + Math.random() * 15,
        dataQuality: 0.9 + Math.random() * 0.08,
        errorFlags: Math.random() > 0.98 ? ['calibration_needed'] : []
      }
    };
  }

  private getBaseTrafficData(intersectionId: string): any {
    // Simulate realistic traffic patterns based on time of day
    const hour = new Date().getHours();
    const isPeakHour = (hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 18);
    const isNightTime = hour >= 22 || hour <= 5;

    let baseVehicleCount = 15;
    let baseSpeed = 45;

    if (isPeakHour) {
      baseVehicleCount = 35 + Math.random() * 20;
      baseSpeed = 25 + Math.random() * 15;
    } else if (isNightTime) {
      baseVehicleCount = 5 + Math.random() * 10;
      baseSpeed = 55 + Math.random() * 10;
    } else {
      baseVehicleCount = 20 + Math.random() * 15;
      baseSpeed = 40 + Math.random() * 20;
    }

    return {
      vehicleCount: Math.floor(baseVehicleCount),
      averageSpeed: Math.floor(baseSpeed),
      queueLength: Math.max(0, (baseVehicleCount - 20) * 5),
      occupancy: Math.min(1, baseVehicleCount / 50)
    };
  }

  private generateCameraData(baseData: any): any {
    return {
      vehicleCount: baseData.vehicleCount + Math.floor(Math.random() * 6 - 3), // ±3 variation
      averageSpeed: baseData.averageSpeed + Math.floor(Math.random() * 10 - 5), // ±5 variation
      queueLength: baseData.queueLength,
      vehicleTypes: {
        cars: Math.floor(baseData.vehicleCount * 0.7),
        trucks: Math.floor(baseData.vehicleCount * 0.15),
        buses: Math.floor(baseData.vehicleCount * 0.05),
        motorcycles: Math.floor(baseData.vehicleCount * 0.08),
        bicycles: Math.floor(baseData.vehicleCount * 0.02)
      }
    };
  }

  private generateInductiveLoopData(baseData: any): any {
    return {
      vehicleCount: baseData.vehicleCount + Math.floor(Math.random() * 4 - 2), // ±2 variation
      occupancy: baseData.occupancy + (Math.random() - 0.5) * 0.1, // ±0.05 variation
      averageSpeed: baseData.averageSpeed + Math.floor(Math.random() * 6 - 3) // ±3 variation
    };
  }

  private generateRadarData(baseData: any): any {
    return {
      averageSpeed: baseData.averageSpeed + Math.floor(Math.random() * 8 - 4), // ±4 variation
      vehicleCount: baseData.vehicleCount + Math.floor(Math.random() * 5 - 2), // ±2 variation
      queueLength: Math.max(0, baseData.queueLength + Math.floor(Math.random() * 10 - 5))
    };
  }

  private generateLidarData(baseData: any): any {
    return {
      vehicleCount: baseData.vehicleCount + Math.floor(Math.random() * 3 - 1), // ±1 variation
      queueLength: Math.max(0, baseData.queueLength + Math.floor(Math.random() * 6 - 3)),
      occupancy: Math.max(0, Math.min(1, baseData.occupancy + (Math.random() - 0.5) * 0.05))
    };
  }

  private async processSensorData(sensorData: SensorData): Promise<void> {
    try {
      // Buffer data for aggregation
      if (!this.sensorBuffers.has(sensorData.intersectionId)) {
        this.sensorBuffers.set(sensorData.intersectionId, []);
      }

      const buffer = this.sensorBuffers.get(sensorData.intersectionId)!;
      buffer.push(sensorData);

      // Process buffer when it reaches threshold or time limit
      if (buffer.length >= 5) {
        await this.aggregateAndStoreSensorData(sensorData.intersectionId);
      }

      // Emit sensor data event
      this.emit('sensorData', sensorData);

      // Publish to MQTT
      this.publishToMQTT(sensorData);

    } catch (error) {
      logger.error('Sensor data processing error:', error);
    }
  }

  private async aggregateAndStoreSensorData(intersectionId: string): Promise<void> {
    const buffer = this.sensorBuffers.get(intersectionId);
    if (!buffer || buffer.length === 0) return;

    try {
      // Aggregate data from multiple sensors
      const aggregatedData = this.aggregateSensorReadings(buffer);

      // Create traffic data record
      const trafficData = await this.createTrafficDataRecord(intersectionId, aggregatedData);

      // Store in database
      await TrafficData.create(trafficData);

      // Store in InfluxDB for time-series analysis
      await TrafficDataInflux.writeTrafficMetrics(trafficData as ITrafficData);

      // Clear buffer
      this.sensorBuffers.set(intersectionId, []);

      logger.debug(`Stored aggregated traffic data for intersection ${intersectionId}`);

    } catch (error) {
      logger.error('Sensor data aggregation error:', error);
    }
  }

  private aggregateSensorReadings(sensorReadings: SensorData[]): any {
    const vehicleCounts: number[] = [];
    const speeds: number[] = [];
    const queueLengths: number[] = [];
    const temperatures: number[] = [];
    const humidities: number[] = [];

    sensorReadings.forEach(reading => {
      if (reading.readings.vehicleCount) vehicleCounts.push(reading.readings.vehicleCount);
      if (reading.readings.averageSpeed) speeds.push(reading.readings.averageSpeed);
      if (reading.readings.queueLength) queueLengths.push(reading.readings.queueLength);
      if (reading.readings.temperature) temperatures.push(reading.readings.temperature);
      if (reading.readings.humidity) humidities.push(reading.readings.humidity);
    });

    const avgVehicleCount = vehicleCounts.length > 0 ? vehicleCounts.reduce((a, b) => a + b) / vehicleCounts.length : 0;
    const avgSpeed = speeds.length > 0 ? speeds.reduce((a, b) => a + b) / speeds.length : 0;
    const maxQueueLength = queueLengths.length > 0 ? Math.max(...queueLengths) : 0;
    const avgTemperature = temperatures.length > 0 ? temperatures.reduce((a, b) => a + b) / temperatures.length : 20;
    const avgHumidity = humidities.length > 0 ? humidities.reduce((a, b) => a + b) / humidities.length : 50;

    return {
      vehicleCount: Math.round(avgVehicleCount),
      averageSpeed: Math.round(avgSpeed),
      queueLength: Math.round(maxQueueLength),
      temperature: Math.round(avgTemperature * 10) / 10,
      humidity: Math.round(avgHumidity * 10) / 10,
      congestionLevel: this.calculateCongestionLevel(avgVehicleCount, avgSpeed),
      timestamp: new Date()
    };
  }

  private calculateCongestionLevel(vehicleCount: number, speed: number): string {
    // Simple congestion calculation based on vehicle count and speed
    if (vehicleCount > 40 || speed < 20) return 'severe';
    if (vehicleCount > 30 || speed < 30) return 'high';
    if (vehicleCount > 20 || speed < 40) return 'medium';
    return 'low';
  }

  private async createTrafficDataRecord(intersectionId: string, aggregatedData: any): Promise<Partial<ITrafficData>> {
    const intersection = await Intersection.findOne({ id: intersectionId });

    return {
      id: `traffic_${intersectionId}_${Date.now()}`,
      intersectionId,
      timestamp: aggregatedData.timestamp,
      vehicleCount: aggregatedData.vehicleCount,
      averageSpeed: aggregatedData.averageSpeed,
      congestionLevel: aggregatedData.congestionLevel as any,
      queueLength: aggregatedData.queueLength,
      travelTime: Math.max(30, 120 - aggregatedData.averageSpeed), // Simplified travel time calculation
      weatherCondition: this.getWeatherCondition(),
      temperature: aggregatedData.temperature,
      humidity: aggregatedData.humidity,
      visibility: 10000, // Default good visibility
      vehicleTypes: {
        cars: Math.floor(aggregatedData.vehicleCount * 0.7),
        trucks: Math.floor(aggregatedData.vehicleCount * 0.15),
        buses: Math.floor(aggregatedData.vehicleCount * 0.05),
        motorcycles: Math.floor(aggregatedData.vehicleCount * 0.08),
        bicycles: Math.floor(aggregatedData.vehicleCount * 0.02),
        pedestrians: Math.floor(Math.random() * 5)
      },
      laneData: [], // Would be populated with actual lane data
      incidentDetected: Math.random() > 0.95, // 5% chance of incident
      airQualityData: {
        pm25: 5 + Math.random() * 15,
        pm10: 10 + Math.random() * 20,
        no2: 10 + Math.random() * 20,
        co: 0.1 + Math.random() * 0.8,
        o3: 20 + Math.random() * 30,
        so2: 2 + Math.random() * 6,
        aqi: 30 + Math.random() * 40
      },
      noiseLevel: 55 + Math.random() * 20,
      energyConsumption: 200 + Math.random() * 100,
      carbonEmissions: 50 + Math.random() * 30,
      metadata: {
        dataSource: 'sensor',
        processingTime: Math.floor(Math.random() * 100),
        dataQuality: 0.85 + Math.random() * 0.1,
        anomalies: []
      }
    };
  }

  private getWeatherCondition(): string {
    const conditions = ['clear', 'rain', 'snow', 'fog', 'wind', 'storm'];
    const weights = [0.7, 0.15, 0.05, 0.05, 0.03, 0.02]; // Probability weights

    const random = Math.random();
    let cumulative = 0;

    for (let i = 0; i < conditions.length; i++) {
      cumulative += weights[i];
      if (random <= cumulative) {
        return conditions[i];
      }
    }

    return 'clear';
  }

  private publishToMQTT(sensorData: SensorData): void {
    if (!this.mqttClient) return;

    const topic = `traffic/sensors/${sensorData.sensorId}/data`;
    const message = JSON.stringify(sensorData);

    this.mqttClient.publish(topic, message, { qos: 1, retain: false }, (error) => {
      if (error) {
        logger.error(`MQTT publish error for ${topic}:`, error);
      }
    });
  }

  private handleMQTTMessage(topic: string, message: Buffer): void {
    try {
      const payload = JSON.parse(message.toString());

      if (topic.includes('/data')) {
        this.emit('sensorData', payload);
      } else if (topic.includes('/status')) {
        this.emit('deviceStatus', payload);
      } else if (topic.includes('/emergency')) {
        this.emit('emergency', payload);
      }
    } catch (error) {
      logger.error('MQTT message parsing error:', error);
    }
  }

  private handleSensorData(sensorData: SensorData): void {
    // Additional processing for sensor data
    logger.debug(`Received sensor data from ${sensorData.sensorId}`);
  }

  private handleDeviceStatus(statusData: any): void {
    // Handle device status updates
    logger.debug(`Device status update:`, statusData);
  }

  private handleAnomaly(anomalyData: any): void {
    // Handle anomaly detection
    logger.warn(`Anomaly detected:`, anomalyData);
  }

  // Public API methods
  async getDeviceStatus(deviceId: string): Promise<IoTDevice | null> {
    return this.devices.get(deviceId) || null;
  }

  async getAllDevices(): Promise<IoTDevice[]> {
    return Array.from(this.devices.values());
  }

  async getDevicesByIntersection(intersectionId: string): Promise<IoTDevice[]> {
    return Array.from(this.devices.values()).filter(device => device.intersectionId === intersectionId);
  }

  async updateDeviceConfig(deviceId: string, config: Partial<IoTDevice['config']>): Promise<boolean> {
    const device = this.devices.get(deviceId);
    if (!device) return false;

    Object.assign(device.config, config);
    this.devices.set(deviceId, device);

    // Publish config update to MQTT
    if (this.mqttClient) {
      const topic = `traffic/devices/${deviceId}/config`;
      this.mqttClient.publish(topic, JSON.stringify(config), { qos: 1 });
    }

    return true;
  }

  async sendCommand(deviceId: string, command: string, parameters: any = {}): Promise<boolean> {
    if (!this.mqttClient) return false;

    const topic = `traffic/control/${deviceId}`;
    const message = JSON.stringify({
      command,
      parameters,
      timestamp: new Date()
    });

    this.mqttClient.publish(topic, message, { qos: 1 });
    return true;
  }

  async shutdown(): Promise<void> {
    logger.info('Shutting down IoT Manager...');

    // Clear all simulation intervals
    for (const interval of this.simulationIntervals.values()) {
      clearInterval(interval);
    }
    this.simulationIntervals.clear();

    // Disconnect MQTT client
    if (this.mqttClient) {
      this.mqttClient.end();
    }

    this.isInitialized = false;
    logger.info('IoT Manager shut down');
  }

  getStatus(): {
    initialized: boolean;
    deviceCount: number;
    activeSimulations: number;
    mqttConnected: boolean;
  } {
    return {
      initialized: this.isInitialized,
      deviceCount: this.devices.size,
      activeSimulations: this.simulationIntervals.size,
      mqttConnected: this.mqttClient?.connected || false
    };
  }
}

// Export singleton instance
export const iotManager = new IoTManager();
export const initializeIoT = () => iotManager.initialize();
