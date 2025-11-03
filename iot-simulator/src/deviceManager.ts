import { EventEmitter } from 'events';
import { Logger } from './utils/logger';
import { TrafficSensor } from './sensors/trafficSensor';
import { AirQualitySensor } from './sensors/airQualitySensor';
import { MQTTProtocol } from './protocols/mqttProtocol';
import { SensorReading } from './sensors/trafficSensor';

export interface DeviceConfig {
  id: string;
  type: 'traffic_sensor' | 'air_quality_sensor' | 'weather_station' | 'camera' | 'smart_signal';
  location: {
    lat: number;
    lng: number;
    intersectionId?: string;
  };
  protocol: 'mqtt' | 'coap' | 'http';
  samplingInterval: number; // milliseconds
  enabled: boolean;
  metadata?: Record<string, any>;
}

export interface DeviceStatus {
  id: string;
  type: string;
  status: 'online' | 'offline' | 'maintenance' | 'error';
  lastSeen: Date;
  uptime: number;
  dataQuality: number;
  batteryLevel?: number;
  signalStrength?: number;
  errorCount: number;
  lastError?: string;
}

export interface DeviceManagerConfig {
  maxDevices: number;
  defaultSamplingInterval: number;
  dataRetentionHours: number;
  enableAutoRestart: boolean;
  healthCheckInterval: number;
  mqttConfig?: {
    brokerUrl: string;
    baseTopic: string;
  };
}

export class DeviceManager extends EventEmitter {
  private readonly logger = new Logger('DeviceManager');
  private devices: Map<string, any> = new Map(); // TrafficSensor | AirQualitySensor | etc.
  private deviceStatuses: Map<string, DeviceStatus> = new Map();
  private protocols: Map<string, MQTTProtocol> = new Map();
  private config: DeviceManagerConfig;
  private healthCheckTimer?: NodeJS.Timeout;
  private dataBuffer: SensorReading[] = [];
  private readonly maxBufferSize = 10000;

  constructor(config: DeviceManagerConfig) {
    super();
    this.config = config;
    this.initializeProtocols();
    this.startHealthChecks();
  }

  async addDevice(config: DeviceConfig): Promise<void> {
    try {
      if (this.devices.size >= this.config.maxDevices) {
        throw new Error(`Maximum device limit (${this.config.maxDevices}) reached`);
      }

      if (this.devices.has(config.id)) {
        throw new Error(`Device ${config.id} already exists`);
      }

      this.logger.info(`Adding device: ${config.id} (${config.type})`);

      // Create device instance based on type
      const device = await this.createDevice(config);
      this.devices.set(config.id, device);

      // Initialize device status
      const status: DeviceStatus = {
        id: config.id,
        type: config.type,
        status: 'offline',
        lastSeen: new Date(),
        uptime: 0,
        dataQuality: 100,
        errorCount: 0
      };
      this.deviceStatuses.set(config.id, status);

      // Set up event handlers
      this.setupDeviceEventHandlers(config.id, device);

      // Start device if enabled
      if (config.enabled) {
        await this.startDevice(config.id);
      }

      this.emit('deviceAdded', { deviceId: config.id, config });
      this.logger.info(`Device ${config.id} added successfully`);

    } catch (error) {
      this.logger.error(`Failed to add device ${config.id}`, error);
      throw error;
    }
  }

  async removeDevice(deviceId: string): Promise<void> {
    try {
      const device = this.devices.get(deviceId);
      if (!device) {
        throw new Error(`Device ${deviceId} not found`);
      }

      this.logger.info(`Removing device: ${deviceId}`);

      // Stop device first
      await this.stopDevice(deviceId);

      // Remove from collections
      this.devices.delete(deviceId);
      this.deviceStatuses.delete(deviceId);

      this.emit('deviceRemoved', { deviceId });
      this.logger.info(`Device ${deviceId} removed successfully`);

    } catch (error) {
      this.logger.error(`Failed to remove device ${deviceId}`, error);
      throw error;
    }
  }

  async startDevice(deviceId: string): Promise<void> {
    try {
      const device = this.devices.get(deviceId);
      if (!device) {
        throw new Error(`Device ${deviceId} not found`);
      }

      const status = this.deviceStatuses.get(deviceId)!;
      if (status.status === 'online') {
        this.logger.warn(`Device ${deviceId} is already online`);
        return;
      }

      this.logger.info(`Starting device: ${deviceId}`);
      await device.start();

      status.status = 'online';
      status.lastSeen = new Date();
      (status as any).startTime = Date.now();

      this.emit('deviceStarted', { deviceId });
      this.logger.info(`Device ${deviceId} started successfully`);

    } catch (error) {
      this.logger.error(`Failed to start device ${deviceId}`, error);
      const status = this.deviceStatuses.get(deviceId);
      if (status) {
        status.status = 'error';
        status.lastError = error.message;
        status.errorCount++;
      }
      throw error;
    }
  }

  async stopDevice(deviceId: string): Promise<void> {
    try {
      const device = this.devices.get(deviceId);
      if (!device) {
        throw new Error(`Device ${deviceId} not found`);
      }

      this.logger.info(`Stopping device: ${deviceId}`);
      await device.stop();

      const status = this.deviceStatuses.get(deviceId)!;
      status.status = 'offline';
      status.uptime += Date.now() - ((status as any).startTime || Date.now());

      this.emit('deviceStopped', { deviceId });
      this.logger.info(`Device ${deviceId} stopped successfully`);

    } catch (error) {
      this.logger.error(`Failed to stop device ${deviceId}`, error);
      throw error;
    }
  }

  async restartDevice(deviceId: string): Promise<void> {
    try {
      this.logger.info(`Restarting device: ${deviceId}`);
      await this.stopDevice(deviceId);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Brief pause
      await this.startDevice(deviceId);
      this.logger.info(`Device ${deviceId} restarted successfully`);
    } catch (error) {
      this.logger.error(`Failed to restart device ${deviceId}`, error);
      throw error;
    }
  }

  async getDeviceStatus(deviceId: string): Promise<DeviceStatus | null> {
    return this.deviceStatuses.get(deviceId) || null;
  }

  getAllDeviceStatuses(): DeviceStatus[] {
    return Array.from(this.deviceStatuses.values());
  }

  getDevice(deviceId: string): any {
    return this.devices.get(deviceId) || null;
  }

  getAllDevices(): Array<{ id: string; device: any; status: DeviceStatus }> {
    return Array.from(this.devices.entries()).map(([id, device]) => ({
      id,
      device,
      status: this.deviceStatuses.get(id)!
    }));
  }

  async sendCommand(deviceId: string, command: string, parameters?: any): Promise<any> {
    try {
      const device = this.devices.get(deviceId);
      if (!device) {
        throw new Error(`Device ${deviceId} not found`);
      }

      this.logger.info(`Sending command '${command}' to device ${deviceId}`);

      let result;
      switch (command) {
        case 'calibrate':
          result = await device.calibrate();
          break;
        case 'selfTest':
          result = await device.selfTest();
          break;
        case 'restart':
          await this.restartDevice(deviceId);
          result = { success: true };
          break;
        case 'updateConfig':
          result = await this.updateDeviceConfig(deviceId, parameters);
          break;
        default:
          throw new Error(`Unknown command: ${command}`);
      }

      this.emit('commandExecuted', { deviceId, command, parameters, result });
      return result;

    } catch (error) {
      this.logger.error(`Failed to execute command '${command}' on device ${deviceId}`, error);
      throw error;
    }
  }

  async getBufferedData(limit?: number): Promise<SensorReading[]> {
    const data = limit ? this.dataBuffer.slice(-limit) : [...this.dataBuffer];
    return data;
  }

  async clearDataBuffer(): Promise<void> {
    const clearedCount = this.dataBuffer.length;
    this.dataBuffer = [];
    this.logger.info(`Cleared ${clearedCount} readings from data buffer`);
  }

  async getDataSummary(timeRange?: { start: Date; end: Date }): Promise<{
    totalReadings: number;
    devicesActive: number;
    dataQuality: {
      average: number;
      min: number;
      max: number;
    };
    readingsByType: Record<string, number>;
    timeRange?: { start: Date; end: Date };
  }> {
    let readings = this.dataBuffer;

    if (timeRange) {
      readings = readings.filter(r =>
        r.timestamp >= timeRange.start && r.timestamp <= timeRange.end
      );
    }

    const qualities = readings.map(r => r.quality);
    const readingsByType = readings.reduce((acc, r) => {
      acc[r.sensorType] = (acc[r.sensorType] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalReadings: readings.length,
      devicesActive: new Set(readings.map(r => r.sensorId)).size,
      dataQuality: {
        average: qualities.length > 0 ? qualities.reduce((a, b) => a + b) / qualities.length : 0,
        min: qualities.length > 0 ? Math.min(...qualities) : 0,
        max: qualities.length > 0 ? Math.max(...qualities) : 0
      },
      readingsByType,
      timeRange
    };
  }

  private async createDevice(config: DeviceConfig): Promise<any> {
    switch (config.type) {
      case 'traffic_sensor':
        return new TrafficSensor(
          config.id,
          config.location.intersectionId || 'unknown',
          config.location,
          'north' // Default direction, would be configurable
        );

      case 'air_quality_sensor':
        return new AirQualitySensor(
          config.id,
          config.location,
          config.metadata?.basePollutionLevel || 30
        );

      // Add other device types as needed
      default:
        throw new Error(`Unsupported device type: ${config.type}`);
    }
  }

  private setupDeviceEventHandlers(deviceId: string, device: any): void {
    device.on('reading', async (reading: SensorReading) => {
      try {
        // Update device status
        const status = this.deviceStatuses.get(deviceId);
        if (status) {
          status.lastSeen = new Date();
          status.dataQuality = reading.quality;
          if (reading.metadata?.batteryLevel) {
            status.batteryLevel = reading.metadata.batteryLevel;
          }
          if (reading.metadata?.signalStrength) {
            status.signalStrength = reading.metadata.signalStrength;
          }
        }

        // Buffer the reading
        this.bufferReading(reading);

        // Publish via protocol
        const protocol = this.protocols.get('mqtt');
        if (protocol) {
          await protocol.publishSensorReading(reading);
        }

        this.emit('reading', { deviceId, reading });

      } catch (error) {
        this.logger.error(`Error handling reading from device ${deviceId}`, error);
      }
    });

    device.on('error', (error: Error) => {
      const status = this.deviceStatuses.get(deviceId);
      if (status) {
        status.status = 'error';
        status.lastError = error.message;
        status.errorCount++;
      }

      this.emit('deviceError', { deviceId, error });
      this.logger.error(`Device ${deviceId} error`, error);
    });

    // Device-specific events
    ['congestion-alert', 'high-traffic', 'traffic-jam', 'poor-air-quality', 'health-alert', 'pollution-spike'].forEach(eventType => {
      device.on(eventType, (data: any) => {
        this.emit('deviceAlert', { deviceId, eventType, data });
        this.logger.warn(`Device ${deviceId} alert: ${eventType}`, data);
      });
    });
  }

  private bufferReading(reading: SensorReading): void {
    this.dataBuffer.push(reading);

    // Maintain buffer size limit
    if (this.dataBuffer.length > this.maxBufferSize) {
      const excess = this.dataBuffer.length - this.maxBufferSize;
      this.dataBuffer.splice(0, excess);
    }
  }

  private initializeProtocols(): void {
    if (this.config.mqttConfig) {
      const mqttProtocol = new MQTTProtocol({
        brokerUrl: this.config.mqttConfig.brokerUrl,
        clientId: `device-manager-${Date.now()}`,
        qos: 1,
        retain: false,
        keepalive: 60,
        reconnectPeriod: 5000,
        connectTimeout: 30000
      });

      this.protocols.set('mqtt', mqttProtocol);

      // Connect to MQTT broker
      mqttProtocol.connect().catch(error => {
        this.logger.error('Failed to connect MQTT protocol', error);
      });
    }
  }

  private startHealthChecks(): void {
    this.healthCheckTimer = setInterval(async () => {
      try {
        await this.performHealthChecks();
      } catch (error) {
        this.logger.error('Health check failed', error);
      }
    }, this.config.healthCheckInterval);
  }

  private async performHealthChecks(): Promise<void> {
    const devices = this.getAllDevices();

    for (const { id, device, status } of devices) {
      try {
        // Perform self-test if device supports it
        if (typeof device.selfTest === 'function') {
          const testResult = await device.selfTest();
          if (!testResult.passed && this.config.enableAutoRestart) {
            this.logger.warn(`Device ${id} self-test failed, restarting...`);
            await this.restartDevice(id);
          }
        }

        // Update uptime
        if (status.status === 'online' && (status as any).startTime) {
          status.uptime = Date.now() - (status as any).startTime;
        }

        // Check for stale devices
        const timeSinceLastSeen = Date.now() - status.lastSeen.getTime();
        if (timeSinceLastSeen > 5 * 60 * 1000 && status.status === 'online') { // 5 minutes
          status.status = 'offline';
          this.emit('deviceWentOffline', { deviceId: id });
        }

      } catch (error) {
        this.logger.error(`Health check failed for device ${id}`, error);
      }
    }
  }

  private async updateDeviceConfig(deviceId: string, parameters: any): Promise<any> {
    // Implementation would update device configuration
    this.logger.info(`Updating configuration for device ${deviceId}`, parameters);
    return { success: true };
  }

  async shutdown(): Promise<void> {
    this.logger.info('Shutting down device manager...');

    // Stop health checks
    if (this.healthCheckTimer) {
      clearInterval(this.healthCheckTimer);
    }

    // Stop all devices
    const stopPromises = Array.from(this.devices.keys()).map(deviceId =>
      this.stopDevice(deviceId).catch(error =>
        this.logger.error(`Failed to stop device ${deviceId} during shutdown`, error)
      )
    );

    await Promise.allSettled(stopPromises);

    // Disconnect protocols
    const disconnectPromises = Array.from(this.protocols.values()).map(protocol =>
      protocol.disconnect().catch(error =>
        this.logger.error('Failed to disconnect protocol during shutdown', error)
      )
    );

    await Promise.allSettled(disconnectPromises);

    this.logger.info('Device manager shutdown complete');
  }

  getStats(): {
    totalDevices: number;
    onlineDevices: number;
    offlineDevices: number;
    errorDevices: number;
    maintenanceDevices: number;
    bufferedReadings: number;
    protocolsConnected: number;
    uptime: number;
  } {
    const statuses = this.getAllDeviceStatuses();
    const statusCounts = statuses.reduce((acc, status) => {
      acc[status.status] = (acc[status.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalDevices: this.devices.size,
      onlineDevices: statusCounts.online || 0,
      offlineDevices: statusCounts.offline || 0,
      errorDevices: statusCounts.error || 0,
      maintenanceDevices: statusCounts.maintenance || 0,
      bufferedReadings: this.dataBuffer.length,
      protocolsConnected: Array.from(this.protocols.values()).filter(p => p.getConnectionStatus().connected).length,
      uptime: Date.now() - (this as any).startTime
    };
  }
}
