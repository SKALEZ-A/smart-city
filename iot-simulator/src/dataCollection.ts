import { EventEmitter } from 'events';
import { Logger } from './utils/logger';
import { SensorReading } from './sensors/trafficSensor';

export interface DataCollectionConfig {
  batchSize: number;
  flushInterval: number; // milliseconds
  maxRetries: number;
  retryDelay: number; // milliseconds
  compression: boolean;
  encryption: boolean;
  storagePath: string;
  remoteEndpoint?: string;
  bufferSize: number; // max buffered readings
}

export interface DataBatch {
  id: string;
  readings: SensorReading[];
  timestamp: Date;
  size: number;
  compressedSize?: number;
  checksum: string;
  metadata: {
    deviceCount: number;
    timeRange: { start: Date; end: Date };
    dataTypes: string[];
  };
}

export interface CollectionStats {
  totalReadings: number;
  batchesProcessed: number;
  averageBatchSize: number;
  dataLossCount: number;
  compressionRatio: number;
  storageUsed: number;
  uptime: number;
}

export class DataCollectionService extends EventEmitter {
  private readonly logger = new Logger('DataCollection');
  private buffer: SensorReading[] = [];
  private batches: DataBatch[] = [];
  private flushTimer?: NodeJS.Timeout;
  private isRunning = false;
  private config: DataCollectionConfig;
  private stats: CollectionStats;

  constructor(config: DataCollectionConfig) {
    super();
    this.config = config;
    this.stats = {
      totalReadings: 0,
      batchesProcessed: 0,
      averageBatchSize: 0,
      dataLossCount: 0,
      compressionRatio: 1.0,
      storageUsed: 0,
      uptime: 0
    };
    (this as any).startTime = Date.now();
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Data collection service is already running');
      return;
    }

    this.isRunning = true;
    this.logger.info('Starting data collection service');

    // Start periodic flush timer
    this.flushTimer = setInterval(async () => {
      try {
        await this.flushBuffer();
      } catch (error) {
        this.logger.error('Error during periodic buffer flush', error);
      }
    }, this.config.flushInterval);

    this.emit('started');
    this.logger.info('Data collection service started successfully');
  }

  async stop(): Promise<void> {
    if (!this.isRunning) {
      return;
    }

    this.isRunning = false;
    this.logger.info('Stopping data collection service');

    // Clear flush timer
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = undefined;
    }

    // Final flush
    try {
      await this.flushBuffer();
    } catch (error) {
      this.logger.error('Error during final buffer flush', error);
    }

    this.stats.uptime = Date.now() - (this as any).startTime;
    this.emit('stopped');
    this.logger.info('Data collection service stopped');
  }

  async addReading(reading: SensorReading): Promise<void> {
    if (!this.isRunning) {
      this.logger.warn('Data collection service is not running, discarding reading');
      this.stats.dataLossCount++;
      return;
    }

    // Add to buffer
    this.buffer.push(reading);
    this.stats.totalReadings++;

    // Check if buffer should be flushed
    if (this.buffer.length >= this.config.batchSize) {
      await this.flushBuffer();
    }

    // Emergency flush if buffer is too large
    if (this.buffer.length >= this.config.bufferSize) {
      this.logger.warn('Buffer size limit reached, performing emergency flush');
      await this.flushBuffer(true);
    }

    this.emit('readingAdded', reading);
  }

  async addReadings(readings: SensorReading[]): Promise<void> {
    for (const reading of readings) {
      await this.addReading(reading);
    }
  }

  private async flushBuffer(force: boolean = false): Promise<void> {
    if (this.buffer.length === 0) {
      return;
    }

    if (!force && this.buffer.length < this.config.batchSize) {
      return;
    }

    const batchReadings = [...this.buffer];
    this.buffer = [];

    try {
      const batch = await this.createBatch(batchReadings);
      await this.processBatch(batch);

      this.stats.batchesProcessed++;
      this.updateAverageBatchSize(batchReadings.length);

      this.emit('batchProcessed', batch);
      this.logger.debug(`Processed batch with ${batchReadings.length} readings`);

    } catch (error) {
      this.logger.error('Failed to process batch', error);

      // Re-queue readings on failure
      this.buffer.unshift(...batchReadings);
      this.stats.dataLossCount += batchReadings.length;

      throw error;
    }
  }

  private async createBatch(readings: SensorReading[]): Promise<DataBatch> {
    const timestamp = new Date();
    const timeRange = {
      start: new Date(Math.min(...readings.map(r => r.timestamp.getTime()))),
      end: new Date(Math.max(...readings.map(r => r.timestamp.getTime())))
    };

    const dataTypes = [...new Set(readings.map(r => r.sensorType))];
    const deviceCount = new Set(readings.map(r => r.sensorId)).size;

    // Calculate checksum
    const checksum = this.calculateChecksum(readings);

    // Serialize readings
    let serializedData = JSON.stringify(readings);
    let compressedSize: number | undefined;

    // Compress if enabled
    if (this.config.compression) {
      const compressed = await this.compressData(serializedData);
      serializedData = compressed.data;
      compressedSize = compressed.size;
    }

    // Encrypt if enabled
    if (this.config.encryption) {
      serializedData = await this.encryptData(serializedData);
    }

    const batch: DataBatch = {
      id: `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      readings,
      timestamp,
      size: Buffer.byteLength(serializedData, 'utf8'),
      compressedSize,
      checksum,
      metadata: {
        deviceCount,
        timeRange,
        dataTypes
      }
    };

    return batch;
  }

  private async processBatch(batch: DataBatch): Promise<void> {
    let attempts = 0;
    let success = false;

    while (attempts < this.config.maxRetries && !success) {
      try {
        attempts++;

        if (this.config.remoteEndpoint) {
          // Send to remote endpoint
          await this.sendToRemote(batch);
        } else {
          // Store locally
          await this.storeLocally(batch);
        }

        success = true;
        this.logger.debug(`Batch ${batch.id} processed successfully`);

      } catch (error) {
        this.logger.warn(`Batch processing attempt ${attempts} failed`, error);

        if (attempts < this.config.maxRetries) {
          await new Promise(resolve => setTimeout(resolve, this.config.retryDelay));
        }
      }
    }

    if (!success) {
      throw new Error(`Failed to process batch ${batch.id} after ${attempts} attempts`);
    }
  }

  private async sendToRemote(batch: DataBatch): Promise<void> {
    // Implementation would send data to remote endpoint
    // For simulation, just log the action
    this.logger.debug(`Sending batch ${batch.id} to remote endpoint: ${this.config.remoteEndpoint}`);

    // Simulate network delay and potential failures
    await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));

    if (Math.random() < 0.05) { // 5% failure rate
      throw new Error('Network error');
    }
  }

  private async storeLocally(batch: DataBatch): Promise<void> {
    // Implementation would store data locally
    this.logger.debug(`Storing batch ${batch.id} locally at: ${this.config.storagePath}`);

    // Add to batches array (in real implementation, would write to file/database)
    this.batches.push(batch);
    this.stats.storageUsed += batch.size;

    // Maintain batches limit (keep last 1000 batches)
    if (this.batches.length > 1000) {
      const removed = this.batches.splice(0, this.batches.length - 1000);
      const removedSize = removed.reduce((sum, b) => sum + b.size, 0);
      this.stats.storageUsed -= removedSize;
    }
  }

  private calculateChecksum(readings: SensorReading[]): string {
    const data = readings.map(r => `${r.sensorId}${r.timestamp.getTime()}`).join('');
    // Simple checksum - in real implementation, use crypto
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
  }

  private async compressData(data: string): Promise<{ data: string; size: number }> {
    // Simplified compression - in real implementation, use zlib or similar
    const compressed = Buffer.from(data).toString('base64');
    const ratio = data.length / compressed.length;
    this.stats.compressionRatio = (this.stats.compressionRatio + ratio) / 2;

    return {
      data: compressed,
      size: Buffer.byteLength(compressed, 'utf8')
    };
  }

  private async encryptData(data: string): Promise<string> {
    // Simplified encryption - in real implementation, use crypto module
    // For simulation, just return base64 encoded data
    return Buffer.from(data).toString('base64');
  }

  private updateAverageBatchSize(batchSize: number): void {
    const total = this.stats.averageBatchSize * this.stats.batchesProcessed + batchSize;
    this.stats.batchesProcessed++;
    this.stats.averageBatchSize = total / this.stats.batchesProcessed;
  }

  async getStats(): Promise<CollectionStats> {
    this.stats.uptime = Date.now() - (this as any).startTime;
    return { ...this.stats };
  }

  async getBufferedReadings(): Promise<SensorReading[]> {
    return [...this.buffer];
  }

  async getRecentBatches(limit: number = 10): Promise<DataBatch[]> {
    return this.batches.slice(-limit);
  }

  async searchReadings(criteria: {
    sensorId?: string;
    sensorType?: string;
    startTime?: Date;
    endTime?: Date;
    minQuality?: number;
  }): Promise<SensorReading[]> {
    let allReadings: SensorReading[] = [];

    // Search in current buffer
    allReadings.push(...this.buffer);

    // Search in stored batches
    for (const batch of this.batches) {
      allReadings.push(...batch.readings);
    }

    // Apply filters
    return allReadings.filter(reading => {
      if (criteria.sensorId && reading.sensorId !== criteria.sensorId) return false;
      if (criteria.sensorType && reading.sensorType !== criteria.sensorType) return false;
      if (criteria.startTime && reading.timestamp < criteria.startTime) return false;
      if (criteria.endTime && reading.timestamp > criteria.endTime) return false;
      if (criteria.minQuality && reading.quality < criteria.minQuality) return false;
      return true;
    });
  }

  async exportData(format: 'json' | 'csv' | 'parquet', timeRange?: { start: Date; end: Date }): Promise<string> {
    let readings: SensorReading[] = [];

    if (timeRange) {
      readings = await this.searchReadings({
        startTime: timeRange.start,
        endTime: timeRange.end
      });
    } else {
      // Export all data
      readings = await this.searchReadings({});
    }

    switch (format) {
      case 'json':
        return JSON.stringify(readings, null, 2);

      case 'csv':
        return this.convertToCSV(readings);

      case 'parquet':
        // In real implementation, would use parquet library
        return JSON.stringify(readings); // Placeholder

      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  private convertToCSV(readings: SensorReading[]): string {
    if (readings.length === 0) return '';

    const headers = [
      'sensorId',
      'sensorType',
      'timestamp',
      'quality',
      'data',
      'metadata'
    ];

    const rows = readings.map(reading => [
      reading.sensorId,
      reading.sensorType,
      reading.timestamp.toISOString(),
      reading.quality.toString(),
      JSON.stringify(reading.data),
      JSON.stringify(reading.metadata || {})
    ]);

    return [headers, ...rows]
      .map(row => row.map(field => `"${field.replace(/"/g, '""')}"`).join(','))
      .join('\n');
  }

  async clearOldData(retentionHours: number): Promise<number> {
    const cutoffTime = new Date(Date.now() - retentionHours * 60 * 60 * 1000);
    let removedCount = 0;

    // Remove old readings from buffer
    const originalBufferSize = this.buffer.length;
    this.buffer = this.buffer.filter(reading => reading.timestamp >= cutoffTime);
    removedCount += originalBufferSize - this.buffer.length;

    // Remove old batches
    const originalBatchCount = this.batches.length;
    this.batches = this.batches.filter(batch => batch.timestamp >= cutoffTime);
    const removedBatches = originalBatchCount - this.batches.length;

    // Update storage stats
    if (removedBatches > 0) {
      // Simplified - in real implementation, would calculate actual size removed
      this.stats.storageUsed *= 0.8; // Assume 20% size reduction
    }

    this.logger.info(`Cleared ${removedCount} old readings and ${removedBatches} old batches`);
    return removedCount;
  }

  async validateDataIntegrity(): Promise<{
    valid: boolean;
    errors: string[];
    checkedBatches: number;
  }> {
    const errors: string[] = [];
    let checkedBatches = 0;

    for (const batch of this.batches) {
      checkedBatches++;
      const calculatedChecksum = this.calculateChecksum(batch.readings);

      if (calculatedChecksum !== batch.checksum) {
        errors.push(`Batch ${batch.id} checksum mismatch`);
      }

      // Check time range validity
      if (batch.metadata.timeRange.start > batch.metadata.timeRange.end) {
        errors.push(`Batch ${batch.id} has invalid time range`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      checkedBatches
    };
  }

  getBufferSize(): number {
    return this.buffer.length;
  }

  getBatchCount(): number {
    return this.batches.length;
  }

  isRunning(): boolean {
    return this.isRunning;
  }
}
