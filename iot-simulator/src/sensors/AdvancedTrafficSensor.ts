// Advanced Traffic Sensor Implementation
import { EventEmitter } from 'events';
import { SensorReading } from '../../../shared/interfaces/IoTReading';
import logger from '../../../backend/src/utils/logger';

export interface AdvancedTrafficSensorConfig {
  sensorId: string;
  location: {
    latitude: number;
    longitude: number;
    lane: number;
    direction: string;
  };
  detectionCapabilities: {
    vehicleClassification: boolean;
    speedMeasurement: boolean;
    occupancyDetection: boolean;
    queueLength: boolean;
    pedestrianDetection: boolean;
    bicycleDetection: boolean;
  };
  hardware: {
    cameraResolution: string;
    fieldOfView: number;
    detectionRange: number;
    frameRate: number;
    nightVision: boolean;
    weatherResistance: boolean;
  };
  processing: {
    edgeComputing: boolean;
    aiEnabled: boolean;
    realTimeProcessing: boolean;
    batchProcessing: boolean;
  };
  connectivity: {
    primaryProtocol: string;
    backupProtocol: string;
    powerSource: string;
    batteryLevel?: number;
  };
  calibration: {
    lastCalibrated: Date;
    accuracy: number;
    driftCorrection: boolean;
  };
}

export interface VehicleDetection {
  id: string;
  type: 'car' | 'truck' | 'bus' | 'motorcycle' | 'bicycle' | 'pedestrian' | 'unknown';
  confidence: number;
  boundingBox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  speed?: number;
  direction?: number;
  color?: string;
  licensePlate?: string;
  timestamp: Date;
}

export interface TrafficFlowData {
  timestamp: Date;
  totalVehicles: number;
  vehiclesPerMinute: number;
  averageSpeed: number;
  speedDistribution: {
    '0-20': number;
    '20-40': number;
    '40-60': number;
    '60-80': number;
    '80+': number;
  };
  vehicleComposition: {
    cars: number;
    trucks: number;
    buses: number;
    motorcycles: number;
    bicycles: number;
    pedestrians: number;
  };
  congestionLevel: 'none' | 'low' | 'medium' | 'high' | 'severe';
  queueLength?: number;
  occupancy?: number;
  flowRate: number;
  density: number;
}

export interface SensorHealthMetrics {
  uptime: number;
  cpuUsage: number;
  memoryUsage: number;
  temperature: number;
  detectionAccuracy: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  calibrationDrift: number;
  lastMaintenance: Date;
  errorCount: number;
  warningCount: number;
}

export class AdvancedTrafficSensor extends EventEmitter {
  private config: AdvancedTrafficSensorConfig;
  private isActive: boolean = false;
  private detectionBuffer: VehicleDetection[] = [];
  private flowDataBuffer: TrafficFlowData[] = [];
  private healthMetrics: SensorHealthMetrics;
  private processingTimer: NodeJS.Timeout | null = null;
  private calibrationTimer: NodeJS.Timeout | null = null;
  private lastProcessingTime: Date = new Date();
  private frameCount: number = 0;
  private detectionCount: number = 0;

  constructor(config: AdvancedTrafficSensorConfig) {
    super();

    this.config = config;
    this.healthMetrics = this.initializeHealthMetrics();
  }

  /**
   * Start the sensor
   */
  async start(): Promise<void> {
    if (this.isActive) {
      logger.warn(`Sensor ${this.config.sensorId} is already active`);
      return;
    }

    try {
      logger.info(`Starting advanced traffic sensor ${this.config.sensorId}...`);

      // Initialize hardware
      await this.initializeHardware();

      // Start detection loop
      this.startDetectionLoop();

      // Start health monitoring
      this.startHealthMonitoring();

      // Start calibration monitoring
      this.startCalibrationMonitoring();

      this.isActive = true;
      this.emit('started', this.config.sensorId);

      logger.info(`Advanced traffic sensor ${this.config.sensorId} started successfully`);
    } catch (error) {
      logger.error(`Failed to start sensor ${this.config.sensorId}:`, error);
      throw error;
    }
  }

  /**
   * Stop the sensor
   */
  async stop(): Promise<void> {
    if (!this.isActive) {
      logger.warn(`Sensor ${this.config.sensorId} is not active`);
      return;
    }

    try {
      logger.info(`Stopping advanced traffic sensor ${this.config.sensorId}...`);

      // Stop processing loops
      if (this.processingTimer) {
        clearInterval(this.processingTimer);
        this.processingTimer = null;
      }

      if (this.calibrationTimer) {
        clearTimeout(this.calibrationTimer);
        this.calibrationTimer = null;
      }

      // Shutdown hardware
      await this.shutdownHardware();

      this.isActive = false;
      this.emit('stopped', this.config.sensorId);

      logger.info(`Advanced traffic sensor ${this.config.sensorId} stopped successfully`);
    } catch (error) {
      logger.error(`Failed to stop sensor ${this.config.sensorId}:`, error);
      throw error;
    }
  }

  /**
   * Get current traffic data
   */
  async getCurrentData(): Promise<TrafficFlowData> {
    if (!this.isActive) {
      throw new Error('Sensor is not active');
    }

    // Generate current traffic data based on recent detections
    const currentData = this.generateTrafficFlowData();
    return currentData;
  }

  /**
   * Get sensor readings
   */
  async getReadings(limit?: number): Promise<SensorReading[]> {
    const readings: SensorReading[] = [];

    // Convert recent flow data to sensor readings
    const recentData = this.flowDataBuffer.slice(-(limit || 10));

    recentData.forEach(data => {
      readings.push({
        id: `${this.config.sensorId}_${data.timestamp.getTime()}`,
        sensorId: this.config.sensorId,
        timestamp: data.timestamp,
        value: data.totalVehicles,
        unit: 'vehicles',
        quality: {
          signal: 1.0,
          accuracy: this.healthMetrics.detectionAccuracy,
          confidence: 0.95
        },
        metadata: {
          type: 'traffic_flow',
          data
        }
      });
    });

    return readings;
  }

  /**
   * Calibrate the sensor
   */
  async calibrate(): Promise<void> {
    try {
      logger.info(`Calibrating sensor ${this.config.sensorId}...`);

      // Run calibration sequence
      await this.runCalibration();

      // Update calibration metadata
      this.config.calibration.lastCalibrated = new Date();
      this.config.calibration.accuracy = 0.98; // Simulated accuracy
      this.healthMetrics.calibrationDrift = 0;

      this.emit('calibrated', this.config.calibration);

      logger.info(`Sensor ${this.config.sensorId} calibrated successfully`);
    } catch (error) {
      logger.error(`Failed to calibrate sensor ${this.config.sensorId}:`, error);
      throw error;
    }
  }

  /**
   * Get sensor health metrics
   */
  getHealthMetrics(): SensorHealthMetrics {
    return { ...this.healthMetrics };
  }

  /**
   * Check if sensor is active
   */
  isSensorActive(): boolean {
    return this.isActive;
  }

  /**
   * Get sensor configuration
   */
  getConfig(): AdvancedTrafficSensorConfig {
    return { ...this.config };
  }

  /**
   * Update sensor configuration
   */
  updateConfig(newConfig: Partial<AdvancedTrafficSensorConfig>): void {
    this.config = { ...this.config, ...newConfig };
    logger.info(`Sensor ${this.config.sensorId} configuration updated`);
  }

  /**
   * Private methods
   */
  private async initializeHardware(): Promise<void> {
    // Simulate hardware initialization
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Check hardware components
    await this.checkCamera();
    await this.checkProcessingUnit();
    await this.checkConnectivity();

    logger.info(`Hardware initialized for sensor ${this.config.sensorId}`);
  }

  private async shutdownHardware(): Promise<void> {
    // Simulate hardware shutdown
    await new Promise(resolve => setTimeout(resolve, 1000));
    logger.info(`Hardware shut down for sensor ${this.config.sensorId}`);
  }

  private async checkCamera(): Promise<void> {
    // Simulate camera check
    const isWorking = Math.random() > 0.05; // 95% success rate
    if (!isWorking) {
      throw new Error('Camera initialization failed');
    }
  }

  private async checkProcessingUnit(): Promise<void> {
    // Simulate processing unit check
    const isWorking = Math.random() > 0.03; // 97% success rate
    if (!isWorking) {
      throw new Error('Processing unit initialization failed');
    }
  }

  private async checkConnectivity(): Promise<void> {
    // Simulate connectivity check
    const isWorking = Math.random() > 0.02; // 98% success rate
    if (!isWorking) {
      throw new Error('Connectivity initialization failed');
    }
  }

  private startDetectionLoop(): void {
    this.processingTimer = setInterval(async () => {
      try {
        await this.processFrame();
      } catch (error) {
        logger.error(`Error in detection loop for sensor ${this.config.sensorId}:`, error);
        this.healthMetrics.errorCount++;
      }
    }, 1000 / this.config.hardware.frameRate); // Process at configured frame rate
  }

  private async processFrame(): Promise<void> {
    this.frameCount++;
    this.lastProcessingTime = new Date();

    // Simulate vehicle detection
    const detections = this.simulateVehicleDetections();

    if (detections.length > 0) {
      this.detectionBuffer.push(...detections);
      this.detectionCount += detections.length;

      this.emit('detections', detections);
    }

    // Process detections into flow data every 60 seconds
    if (this.frameCount % (60 * this.config.hardware.frameRate) === 0) {
      const flowData = this.generateTrafficFlowData();
      this.flowDataBuffer.push(flowData);

      // Keep only recent data (last 24 hours)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      this.flowDataBuffer = this.flowDataBuffer.filter(data => data.timestamp > oneDayAgo);

      this.emit('flowData', flowData);
    }

    // Update health metrics
    this.updateHealthMetrics();
  }

  private simulateVehicleDetections(): VehicleDetection[] {
    const detections: VehicleDetection[] = [];
    const vehicleCount = Math.floor(Math.random() * 5) + 1; // 1-5 vehicles per frame

    for (let i = 0; i < vehicleCount; i++) {
      const vehicleTypes = ['car', 'truck', 'bus', 'motorcycle', 'bicycle'];
      const type = vehicleTypes[Math.floor(Math.random() * vehicleTypes.length)];

      detections.push({
        id: `${this.config.sensorId}_${Date.now()}_${i}`,
        type: type as any,
        confidence: 0.85 + Math.random() * 0.15, // 0.85-1.0
        boundingBox: {
          x: Math.random() * 800,
          y: Math.random() * 600,
          width: 50 + Math.random() * 100,
          height: 30 + Math.random() * 80
        },
        speed: 20 + Math.random() * 60, // 20-80 km/h
        direction: Math.random() * 360,
        timestamp: new Date()
      });
    }

    return detections;
  }

  private generateTrafficFlowData(): TrafficFlowData {
    const recentDetections = this.detectionBuffer.slice(-100); // Last 100 detections
    const timeWindow = 60; // 1 minute window

    // Calculate metrics from recent detections
    const totalVehicles = recentDetections.length;
    const vehiclesPerMinute = totalVehicles;

    // Speed calculations
    const speeds = recentDetections.map(d => d.speed || 0).filter(s => s > 0);
    const averageSpeed = speeds.length > 0 ? speeds.reduce((a, b) => a + b, 0) / speeds.length : 0;

    // Speed distribution
    const speedDistribution = {
      '0-20': speeds.filter(s => s >= 0 && s < 20).length,
      '20-40': speeds.filter(s => s >= 20 && s < 40).length,
      '40-60': speeds.filter(s => s >= 40 && s < 60).length,
      '60-80': speeds.filter(s => s >= 60 && s < 80).length,
      '80+': speeds.filter(s => s >= 80).length
    };

    // Vehicle composition
    const vehicleComposition = {
      cars: recentDetections.filter(d => d.type === 'car').length,
      trucks: recentDetections.filter(d => d.type === 'truck').length,
      buses: recentDetections.filter(d => d.type === 'bus').length,
      motorcycles: recentDetections.filter(d => d.type === 'motorcycle').length,
      bicycles: recentDetections.filter(d => d.type === 'bicycle').length,
      pedestrians: recentDetections.filter(d => d.type === 'pedestrian').length
    };

    // Congestion level based on speed and density
    const congestionLevel = this.calculateCongestionLevel(averageSpeed, totalVehicles);

    // Additional metrics
    const queueLength = this.estimateQueueLength(recentDetections);
    const occupancy = totalVehicles / 100; // Simplified occupancy calculation
    const flowRate = vehiclesPerMinute;
    const density = totalVehicles / 1000; // vehicles per km

    return {
      timestamp: new Date(),
      totalVehicles,
      vehiclesPerMinute,
      averageSpeed,
      speedDistribution,
      vehicleComposition,
      congestionLevel,
      queueLength,
      occupancy,
      flowRate,
      density
    };
  }

  private calculateCongestionLevel(averageSpeed: number, vehicleCount: number): 'none' | 'low' | 'medium' | 'high' | 'severe' {
    if (averageSpeed > 50 && vehicleCount < 20) return 'none';
    if (averageSpeed > 40 && vehicleCount < 40) return 'low';
    if (averageSpeed > 30 && vehicleCount < 60) return 'medium';
    if (averageSpeed > 20 && vehicleCount < 80) return 'high';
    return 'severe';
  }

  private estimateQueueLength(detections: VehicleDetection[]): number {
    // Simplified queue length estimation based on slow-moving vehicles
    const slowVehicles = detections.filter(d => (d.speed || 0) < 15);
    return slowVehicles.length * 5; // Assume 5 meters per queued vehicle
  }

  private startHealthMonitoring(): void {
    setInterval(() => {
      this.updateHealthMetrics();
    }, 30000); // Update every 30 seconds
  }

  private startCalibrationMonitoring(): void {
    // Check calibration every 24 hours
    this.calibrationTimer = setInterval(async () => {
      const daysSinceCalibration = (Date.now() - this.config.calibration.lastCalibrated.getTime()) / (1000 * 60 * 60 * 24);

      if (daysSinceCalibration > 30) { // Recalibrate every 30 days
        logger.warn(`Sensor ${this.config.sensorId} needs recalibration`);
        this.emit('recalibrationNeeded', this.config.sensorId);
      }
    }, 24 * 60 * 60 * 1000); // Check daily
  }

  private updateHealthMetrics(): void {
    const uptime = (Date.now() - this.lastProcessingTime.getTime()) / 1000;

    this.healthMetrics.uptime = uptime;
    this.healthMetrics.cpuUsage = 0.3 + Math.random() * 0.4; // 30-70% simulated
    this.healthMetrics.memoryUsage = 0.4 + Math.random() * 0.3; // 40-70% simulated
    this.healthMetrics.temperature = 35 + Math.random() * 20; // 35-55°C simulated
    this.healthMetrics.detectionAccuracy = 0.85 + Math.random() * 0.1; // 85-95%
    this.healthMetrics.falsePositiveRate = Math.random() * 0.05; // 0-5%
    this.healthMetrics.falseNegativeRate = Math.random() * 0.03; // 0-3%
    this.healthMetrics.calibrationDrift = Math.random() * 0.02; // 0-2%
  }

  private async runCalibration(): Promise<void> {
    // Simulate calibration process
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Update accuracy based on calibration
    this.healthMetrics.detectionAccuracy = Math.min(0.98, this.healthMetrics.detectionAccuracy + 0.05);
  }

  private initializeHealthMetrics(): SensorHealthMetrics {
    return {
      uptime: 0,
      cpuUsage: 0,
      memoryUsage: 0,
      temperature: 25,
      detectionAccuracy: 0.9,
      falsePositiveRate: 0.02,
      falseNegativeRate: 0.01,
      calibrationDrift: 0,
      lastMaintenance: new Date(),
      errorCount: 0,
      warningCount: 0
    };
  }

  /**
   * Clean up resources
   */
  async cleanup(): Promise<void> {
    await this.stop();
    this.detectionBuffer = [];
    this.flowDataBuffer = [];
    this.removeAllListeners();
    logger.info(`Sensor ${this.config.sensorId} cleaned up`);
  }
}
