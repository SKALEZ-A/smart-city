import { EventEmitter } from 'events';
import { Logger } from '../utils/logger';

export interface SensorReading {
  sensorId: string;
  sensorType: 'traffic' | 'air_quality' | 'weather' | 'camera' | 'environmental';
  timestamp: Date;
  data: any;
  quality: number; // 0-100
  metadata?: Record<string, any>;
}

export interface TrafficSensorData {
  vehicleCount: number;
  vehicleTypes: {
    cars: number;
    trucks: number;
    buses: number;
    motorcycles: number;
    bicycles: number;
    pedestrians: number;
  };
  averageSpeed: number;
  speedDistribution: {
    '0-20': number;
    '20-40': number;
    '40-60': number;
    '60+': number;
  };
  laneData: Array<{
    laneId: string;
    vehicleCount: number;
    averageSpeed: number;
    occupancy: number; // percentage
  }>;
  queueLength: number; // meters
  congestionLevel: 'low' | 'medium' | 'high' | 'severe';
  direction: 'north' | 'south' | 'east' | 'west';
}

export class TrafficSensor extends EventEmitter {
  private readonly logger = new Logger('TrafficSensor');
  private isActive = false;
  private intervalId?: NodeJS.Timeout;
  private sensorId: string;
  private intersectionId: string;
  private location: { lat: number; lng: number };
  private direction: 'north' | 'south' | 'east' | 'west';

  constructor(
    sensorId: string,
    intersectionId: string,
    location: { lat: number; lng: number },
    direction: 'north' | 'south' | 'east' | 'west'
  ) {
    super();
    this.sensorId = sensorId;
    this.intersectionId = intersectionId;
    this.location = location;
    this.direction = direction;
  }

  async start(intervalMs: number = 30000): Promise<void> { // 30 seconds default
    if (this.isActive) {
      this.logger.warn(`Sensor ${this.sensorId} is already active`);
      return;
    }

    this.isActive = true;
    this.logger.info(`Starting traffic sensor ${this.sensorId}`);

    this.intervalId = setInterval(async () => {
      try {
        const reading = await this.takeReading();
        this.emit('reading', reading);

        // Emit additional events based on conditions
        if (reading.data.congestionLevel === 'severe') {
          this.emit('congestion-alert', reading);
        }

        if (reading.data.vehicleCount > 100) {
          this.emit('high-traffic', reading);
        }

        if (reading.data.averageSpeed < 10) {
          this.emit('traffic-jam', reading);
        }

      } catch (error) {
        this.logger.error(`Error taking reading from sensor ${this.sensorId}`, error);
        this.emit('error', error);
      }
    }, intervalMs);
  }

  async stop(): Promise<void> {
    if (!this.isActive) {
      return;
    }

    this.isActive = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = undefined;
    }

    this.logger.info(`Stopped traffic sensor ${this.sensorId}`);
  }

  async takeReading(): Promise<SensorReading> {
    const timestamp = new Date();

    // Generate realistic traffic data based on time of day and historical patterns
    const trafficData = this.generateTrafficData(timestamp);

    const reading: SensorReading = {
      sensorId: this.sensorId,
      sensorType: 'traffic',
      timestamp,
      data: trafficData,
      quality: this.calculateDataQuality(),
      metadata: {
        intersectionId: this.intersectionId,
        location: this.location,
        direction: this.direction,
        firmwareVersion: '1.2.3',
        batteryLevel: Math.random() * 20 + 80, // 80-100%
        signalStrength: Math.random() * 20 + 80 // 80-100%
      }
    };

    return reading;
  }

  private generateTrafficData(timestamp: Date): TrafficSensorData {
    const hour = timestamp.getHours();
    const dayOfWeek = timestamp.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Base traffic patterns
    let baseVehicleCount = this.getBaseVehicleCount(hour, isWeekend);
    let baseSpeed = this.getBaseSpeed(hour, isWeekend);

    // Add randomness and external factors
    const vehicleCount = Math.max(0, Math.floor(baseVehicleCount * (0.8 + Math.random() * 0.4)));
    const averageSpeed = Math.max(5, Math.floor(baseSpeed * (0.7 + Math.random() * 0.6)));

    // Generate vehicle type distribution
    const vehicleTypes = this.generateVehicleTypes(vehicleCount);

    // Generate lane data (assuming 4 lanes)
    const laneData = this.generateLaneData(vehicleCount, averageSpeed);

    // Calculate queue length based on congestion
    const queueLength = this.calculateQueueLength(vehicleCount, averageSpeed);

    // Determine congestion level
    const congestionLevel = this.determineCongestionLevel(vehicleCount, averageSpeed, queueLength);

    // Generate speed distribution
    const speedDistribution = this.generateSpeedDistribution(averageSpeed);

    return {
      vehicleCount,
      vehicleTypes,
      averageSpeed,
      speedDistribution,
      laneData,
      queueLength,
      congestionLevel,
      direction: this.direction
    };
  }

  private getBaseVehicleCount(hour: number, isWeekend: boolean): number {
    // Peak hours: 7-9 AM and 4-7 PM on weekdays
    if (!isWeekend && ((hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19))) {
      return 80 + Math.random() * 40; // 80-120 vehicles
    }

    // Moderate traffic during business hours
    if (!isWeekend && hour >= 9 && hour <= 16) {
      return 40 + Math.random() * 30; // 40-70 vehicles
    }

    // Light traffic during off-peak hours
    if (hour >= 22 || hour <= 6) {
      return 5 + Math.random() * 10; // 5-15 vehicles
    }

    // Default moderate traffic
    return 20 + Math.random() * 25; // 20-45 vehicles
  }

  private getBaseSpeed(hour: number, isWeekend: boolean): number {
    // Lower speeds during peak hours
    if (!isWeekend && ((hour >= 7 && hour <= 9) || (hour >= 16 && hour <= 19))) {
      return 25 + Math.random() * 15; // 25-40 km/h
    }

    // Higher speeds during off-peak
    if (hour >= 22 || hour <= 6) {
      return 45 + Math.random() * 15; // 45-60 km/h
    }

    // Normal speeds
    return 35 + Math.random() * 20; // 35-55 km/h
  }

  private generateVehicleTypes(totalVehicles: number): TrafficSensorData['vehicleTypes'] {
    // Realistic distribution: 70% cars, 15% trucks, 5% buses, 5% motorcycles, 3% bicycles, 2% pedestrians
    const distributions = {
      cars: 0.7,
      trucks: 0.15,
      buses: 0.05,
      motorcycles: 0.05,
      bicycles: 0.03,
      pedestrians: 0.02
    };

    const vehicleTypes = {
      cars: Math.floor(totalVehicles * distributions.cars),
      trucks: Math.floor(totalVehicles * distributions.trucks),
      buses: Math.floor(totalVehicles * distributions.buses),
      motorcycles: Math.floor(totalVehicles * distributions.motorcycles),
      bicycles: Math.floor(totalVehicles * distributions.bicycles),
      pedestrians: Math.floor(totalVehicles * distributions.pedestrians)
    };

    // Adjust for rounding errors
    const sum = Object.values(vehicleTypes).reduce((a, b) => a + b, 0);
    if (sum < totalVehicles) {
      vehicleTypes.cars += totalVehicles - sum;
    }

    return vehicleTypes;
  }

  private generateLaneData(totalVehicles: number, averageSpeed: number): TrafficSensorData['laneData'] {
    const lanes = ['lane_1', 'lane_2', 'lane_3', 'lane_4'];
    const laneData = [];

    for (const laneId of lanes) {
      // Distribute vehicles across lanes (not perfectly even)
      const laneVehicles = Math.floor(totalVehicles / lanes.length * (0.8 + Math.random() * 0.4));
      const laneSpeed = Math.max(5, averageSpeed * (0.9 + Math.random() * 0.2));
      const occupancy = Math.min(100, (laneVehicles / 20) * 100); // Assuming 20 vehicles max per lane

      laneData.push({
        laneId,
        vehicleCount: laneVehicles,
        averageSpeed: laneSpeed,
        occupancy
      });
    }

    return laneData;
  }

  private calculateQueueLength(vehicleCount: number, averageSpeed: number): number {
    // Queue length increases when speed is low and vehicle count is high
    if (averageSpeed < 15 && vehicleCount > 50) {
      return Math.floor(vehicleCount * (25 - averageSpeed) / 10);
    }
    return 0;
  }

  private determineCongestionLevel(
    vehicleCount: number,
    averageSpeed: number,
    queueLength: number
  ): 'low' | 'medium' | 'high' | 'severe' {
    const congestionScore = (vehicleCount / 100) + ((50 - averageSpeed) / 50) + (queueLength / 200);

    if (congestionScore >= 2.5) return 'severe';
    if (congestionScore >= 1.8) return 'high';
    if (congestionScore >= 1.2) return 'medium';
    return 'low';
  }

  private generateSpeedDistribution(averageSpeed: number): TrafficSensorData['speedDistribution'] {
    // Generate realistic speed distribution around average
    const stdDev = 10;
    const speeds = [];

    // Generate sample speeds
    for (let i = 0; i < 50; i++) {
      const speed = averageSpeed + (Math.random() - 0.5) * stdDev * 2;
      speeds.push(Math.max(0, Math.min(80, speed)));
    }

    return {
      '0-20': speeds.filter(s => s >= 0 && s < 20).length / speeds.length * 100,
      '20-40': speeds.filter(s => s >= 20 && s < 40).length / speeds.length * 100,
      '40-60': speeds.filter(s => s >= 40 && s < 60).length / speeds.length * 100,
      '60+': speeds.filter(s => s >= 60).length / speeds.length * 100
    };
  }

  private calculateDataQuality(): number {
    // Calculate data quality based on various factors
    let quality = 90; // Base quality

    // Reduce quality based on simulated issues
    if (Math.random() < 0.05) quality -= 20; // Occasional data corruption
    if (Math.random() < 0.02) quality -= 30; // Rare sensor malfunction

    return Math.max(0, Math.min(100, quality));
  }

  getStatus(): {
    sensorId: string;
    isActive: boolean;
    intersectionId: string;
    location: { lat: number; lng: number };
    direction: string;
    lastReading?: Date;
    uptime: number;
  } {
    return {
      sensorId: this.sensorId,
      isActive: this.isActive,
      intersectionId: this.intersectionId,
      location: this.location,
      direction: this.direction,
      uptime: this.isActive ? Date.now() - (this as any).startTime : 0
    };
  }

  async calibrate(): Promise<void> {
    this.logger.info(`Calibrating sensor ${this.sensorId}`);
    // Simulate calibration process
    await new Promise(resolve => setTimeout(resolve, 2000));
    this.logger.info(`Calibration completed for sensor ${this.sensorId}`);
  }

  async selfTest(): Promise<{
    passed: boolean;
    tests: Record<string, boolean>;
    details: string[];
  }> {
    this.logger.info(`Running self-test for sensor ${this.sensorId}`);

    const tests = {
      connectivity: Math.random() > 0.05,
      power: Math.random() > 0.02,
      sensor_accuracy: Math.random() > 0.1,
      data_transmission: Math.random() > 0.03,
      memory: Math.random() > 0.01
    };

    const passed = Object.values(tests).every(test => test);
    const details = Object.entries(tests).map(([test, result]) =>
      `${test}: ${result ? 'PASS' : 'FAIL'}`
    );

    this.logger.info(`Self-test completed for sensor ${this.sensorId}: ${passed ? 'PASS' : 'FAIL'}`);

    return { passed, tests, details };
  }
}
