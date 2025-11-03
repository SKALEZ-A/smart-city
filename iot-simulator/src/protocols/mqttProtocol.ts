import { EventEmitter } from 'events';
import { Logger } from '../utils/logger';
import { SensorReading } from '../sensors/trafficSensor';

export interface MQTTConfig {
  brokerUrl: string;
  clientId: string;
  username?: string;
  password?: string;
  qos: 0 | 1 | 2;
  retain: boolean;
  keepalive: number;
  reconnectPeriod: number;
  connectTimeout: number;
}

export interface MQTTMessage {
  topic: string;
  payload: any;
  qos: 0 | 1 | 2;
  retain: boolean;
  timestamp: Date;
}

export class MQTTProtocol extends EventEmitter {
  private readonly logger = new Logger('MQTTProtocol');
  private client: any = null; // Would be mqtt.Client in real implementation
  private config: MQTTConfig;
  private isConnected = false;
  private subscriptions: Map<string, { qos: 0 | 1 | 2; callback?: Function }> = new Map();
  private messageQueue: MQTTMessage[] = [];
  private reconnectTimer?: NodeJS.Timeout;

  constructor(config: MQTTConfig) {
    super();
    this.config = config;
  }

  async connect(): Promise<void> {
    try {
      this.logger.info(`Connecting to MQTT broker: ${this.config.brokerUrl}`);

      // In a real implementation, this would use the 'mqtt' package
      // For simulation, we'll mock the connection
      await this.simulateConnection();

      this.isConnected = true;
      this.logger.info(`Successfully connected to MQTT broker as ${this.config.clientId}`);

      // Process queued messages
      this.processMessageQueue();

      // Setup keepalive
      this.startKeepalive();

      this.emit('connected');

    } catch (error) {
      this.logger.error('Failed to connect to MQTT broker', error);
      this.scheduleReconnect();
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      this.logger.info('Disconnecting from MQTT broker');

      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
      }

      if (this.client) {
        // In real implementation: await this.client.end();
        this.client = null;
      }

      this.isConnected = false;
      this.logger.info('Successfully disconnected from MQTT broker');

      this.emit('disconnected');

    } catch (error) {
      this.logger.error('Error during MQTT disconnect', error);
      throw error;
    }
  }

  async publish(topic: string, payload: any, options?: { qos?: 0 | 1 | 2; retain?: boolean }): Promise<void> {
    const message: MQTTMessage = {
      topic,
      payload: typeof payload === 'object' ? JSON.stringify(payload) : payload,
      qos: options?.qos || this.config.qos,
      retain: options?.retain || this.config.retain,
      timestamp: new Date()
    };

    if (!this.isConnected) {
      this.logger.warn(`Not connected, queuing message for topic: ${topic}`);
      this.messageQueue.push(message);
      return;
    }

    try {
      // In real implementation:
      // await this.client.publish(topic, message.payload, { qos: message.qos, retain: message.retain });

      this.logger.debug(`Published message to topic: ${topic}`);
      this.emit('published', message);

    } catch (error) {
      this.logger.error(`Failed to publish message to topic: ${topic}`, error);
      throw error;
    }
  }

  async subscribe(topic: string, options?: { qos?: 0 | 1 | 2 }, callback?: Function): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Not connected to MQTT broker');
    }

    try {
      const qos = options?.qos || this.config.qos;

      // In real implementation:
      // await this.client.subscribe(topic, { qos });

      this.subscriptions.set(topic, { qos, callback });
      this.logger.info(`Subscribed to topic: ${topic} with QoS ${qos}`);

      this.emit('subscribed', { topic, qos });

    } catch (error) {
      this.logger.error(`Failed to subscribe to topic: ${topic}`, error);
      throw error;
    }
  }

  async unsubscribe(topic: string): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Not connected to MQTT broker');
    }

    try {
      // In real implementation:
      // await this.client.unsubscribe(topic);

      this.subscriptions.delete(topic);
      this.logger.info(`Unsubscribed from topic: ${topic}`);

      this.emit('unsubscribed', { topic });

    } catch (error) {
      this.logger.error(`Failed to unsubscribe from topic: ${topic}`, error);
      throw error;
    }
  }

  async publishSensorReading(reading: SensorReading): Promise<void> {
    const topic = `iot/sensors/${reading.sensorType}/${reading.sensorId}/readings`;

    const message = {
      sensorId: reading.sensorId,
      sensorType: reading.sensorType,
      timestamp: reading.timestamp.toISOString(),
      data: reading.data,
      quality: reading.quality,
      metadata: reading.metadata
    };

    await this.publish(topic, message, { qos: 1, retain: false });
  }

  async publishDeviceStatus(deviceId: string, status: any): Promise<void> {
    const topic = `iot/devices/${deviceId}/status`;

    const message = {
      deviceId,
      status,
      timestamp: new Date().toISOString()
    };

    await this.publish(topic, message, { qos: 1, retain: true });
  }

  async publishAlert(deviceId: string, alertType: string, alertData: any): Promise<void> {
    const topic = `iot/alerts/${alertType}/${deviceId}`;

    const message = {
      deviceId,
      alertType,
      data: alertData,
      timestamp: new Date().toISOString(),
      severity: alertData.severity || 'medium'
    };

    await this.publish(topic, message, { qos: 1, retain: false });
  }

  getConnectionStatus(): {
    connected: boolean;
    brokerUrl: string;
    clientId: string;
    subscriptions: number;
    queuedMessages: number;
    lastActivity?: Date;
  } {
    return {
      connected: this.isConnected,
      brokerUrl: this.config.brokerUrl,
      clientId: this.config.clientId,
      subscriptions: this.subscriptions.size,
      queuedMessages: this.messageQueue.length,
      lastActivity: (this as any).lastActivity
    };
  }

  getSubscriptions(): Array<{ topic: string; qos: 0 | 1 | 2 }> {
    return Array.from(this.subscriptions.entries()).map(([topic, config]) => ({
      topic,
      qos: config.qos
    }));
  }

  private async simulateConnection(): Promise<void> {
    // Simulate connection delay
    await new Promise(resolve => setTimeout(resolve, 100 + Math.random() * 200));

    // Simulate occasional connection failures
    if (Math.random() < 0.05) { // 5% failure rate
      throw new Error('Connection refused by broker');
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer) return;

    this.reconnectTimer = setTimeout(async () => {
      this.reconnectTimer = undefined;
      this.logger.info('Attempting to reconnect to MQTT broker...');

      try {
        await this.connect();
      } catch (error) {
        this.logger.error('Reconnection failed, will retry...', error);
        this.scheduleReconnect();
      }
    }, this.config.reconnectPeriod);
  }

  private startKeepalive(): void {
    setInterval(async () => {
      if (this.isConnected) {
        try {
          // Send ping to keep connection alive
          await this.publish('iot/keepalive', {
            clientId: this.config.clientId,
            timestamp: new Date().toISOString()
          }, { qos: 0, retain: false });
        } catch (error) {
          this.logger.warn('Keepalive ping failed', error);
          this.handleConnectionLoss();
        }
      }
    }, this.config.keepalive * 1000);
  }

  private handleConnectionLoss(): void {
    this.isConnected = false;
    this.emit('connectionLost');
    this.scheduleReconnect();
  }

  private processMessageQueue(): void {
    if (this.messageQueue.length === 0) return;

    this.logger.info(`Processing ${this.messageQueue.length} queued messages`);

    const messages = [...this.messageQueue];
    this.messageQueue = [];

    messages.forEach(async (message) => {
      try {
        await this.publish(message.topic, message.payload, {
          qos: message.qos,
          retain: message.retain
        });
      } catch (error) {
        this.logger.error(`Failed to publish queued message to ${message.topic}`, error);
        // Re-queue failed messages
        this.messageQueue.push(message);
      }
    });
  }

  // Event handlers for incoming messages (would be set up in real MQTT client)
  private handleIncomingMessage(topic: string, payload: Buffer): void {
    try {
      (this as any).lastActivity = new Date();

      const message: MQTTMessage = {
        topic,
        payload: this.parsePayload(payload),
        qos: 0, // Would be set by MQTT client
        retain: false, // Would be set by MQTT client
        timestamp: new Date()
      };

      this.logger.debug(`Received message on topic: ${topic}`);

      // Check if we have a subscription callback
      const subscription = this.subscriptions.get(topic);
      if (subscription?.callback) {
        subscription.callback(message);
      }

      this.emit('message', message);

    } catch (error) {
      this.logger.error(`Error handling incoming message on topic: ${topic}`, error);
    }
  }

  private parsePayload(payload: Buffer): any {
    try {
      const stringPayload = payload.toString();
      return JSON.parse(stringPayload);
    } catch {
      // If not JSON, return as string
      return payload.toString();
    }
  }

  // Utility methods for topic management
  static buildTopic(...parts: string[]): string {
    return parts.filter(part => part).join('/');
  }

  static parseTopic(topic: string): {
    domain: string;
    type: string;
    deviceId?: string;
    action?: string;
    subtopic?: string;
  } {
    const parts = topic.split('/');

    return {
      domain: parts[0] || '',
      type: parts[1] || '',
      deviceId: parts[2],
      action: parts[3],
      subtopic: parts[4]
    };
  }

  // Batch operations
  async publishBatch(messages: Array<{ topic: string; payload: any; options?: { qos?: 0 | 1 | 2; retain?: boolean } }>): Promise<void> {
    const promises = messages.map(msg =>
      this.publish(msg.topic, msg.payload, msg.options)
    );

    await Promise.allSettled(promises);

    this.logger.info(`Published batch of ${messages.length} messages`);
  }

  // Quality of Service utilities
  getQoSDescription(qos: 0 | 1 | 2): string {
    switch (qos) {
      case 0: return 'At most once (fire and forget)';
      case 1: return 'At least once (acknowledged delivery)';
      case 2: return 'Exactly once (guaranteed delivery)';
      default: return 'Unknown';
    }
  }

  // Connection pooling (for high-throughput scenarios)
  static createConnectionPool(config: MQTTConfig, poolSize: number = 3): MQTTProtocol[] {
    const pool: MQTTProtocol[] = [];

    for (let i = 0; i < poolSize; i++) {
      const clientConfig = {
        ...config,
        clientId: `${config.clientId}_pool_${i}`
      };
      pool.push(new MQTTProtocol(clientConfig));
    }

    return pool;
  }

  // Monitoring and metrics
  getMetrics(): {
    messagesSent: number;
    messagesReceived: number;
    connectionUptime: number;
    reconnectCount: number;
    averageLatency: number;
  } {
    return {
      messagesSent: (this as any).messagesSent || 0,
      messagesReceived: (this as any).messagesReceived || 0,
      connectionUptime: this.isConnected ? Date.now() - ((this as any).connectionStartTime || Date.now()) : 0,
      reconnectCount: (this as any).reconnectCount || 0,
      averageLatency: (this as any).averageLatency || 0
    };
  }
}
