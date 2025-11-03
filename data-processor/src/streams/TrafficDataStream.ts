import { EventEmitter } from 'events';
import { TrafficDataPoint } from '../types/stream.types';

export interface StreamConfig {
  bufferSize: number;
  flushInterval: number;
  compressionEnabled: boolean;
  retentionPeriod: number; // in milliseconds
  batchSize: number;
}

export interface StreamMetrics {
  totalProcessed: number;
  totalBatches: number;
  averageProcessingTime: number;
  errorCount: number;
  throughput: number; // items per second
  memoryUsage: number;
  lastProcessed: Date;
}

export class TrafficDataStream extends EventEmitter {
  private buffer: TrafficDataPoint[] = [];
  private config: StreamConfig;
  private metrics: StreamMetrics;
  private flushTimer: NodeJS.Timeout | null = null;
  private isProcessing: boolean = false;
  private processingQueue: TrafficDataPoint[][] = [];

  constructor(config: Partial<StreamConfig> = {}) {
    super();

    this.config = {
      bufferSize: 1000,
      flushInterval: 5000, // 5 seconds
      compressionEnabled: true,
      retentionPeriod: 24 * 60 * 60 * 1000, // 24 hours
      batchSize: 100,
      ...config,
    };

    this.metrics = {
      totalProcessed: 0,
      totalBatches: 0,
      averageProcessingTime: 0,
      errorCount: 0,
      throughput: 0,
      memoryUsage: 0,
      lastProcessed: new Date(),
    };

    this.startFlushTimer();
  }

  /**
   * Add data point to the stream
   */
  async addDataPoint(dataPoint: TrafficDataPoint): Promise<void> {
    // Validate data point
    if (!this.validateDataPoint(dataPoint)) {
      this.metrics.errorCount++;
      this.emit('error', new Error('Invalid data point'), dataPoint);
      return;
    }

    // Add timestamp if not provided
    if (!dataPoint.timestamp) {
      dataPoint.timestamp = new Date();
    }

    // Enrich data point
    const enrichedDataPoint = await this.enrichDataPoint(dataPoint);

    // Add to buffer
    this.buffer.push(enrichedDataPoint);

    // Check if buffer should be flushed
    if (this.buffer.length >= this.config.bufferSize) {
      await this.flushBuffer();
    }

    this.emit('dataPointAdded', enrichedDataPoint);
  }

  /**
   * Add multiple data points to the stream
   */
  async addDataPoints(dataPoints: TrafficDataPoint[]): Promise<void> {
    const promises = dataPoints.map(dataPoint => this.addDataPoint(dataPoint));
    await Promise.allSettled(promises);
  }

  /**
   * Flush the current buffer
   */
  async flushBuffer(): Promise<void> {
    if (this.buffer.length === 0) return;

    const batch = [...this.buffer];
    this.buffer = [];

    // Add to processing queue
    this.processingQueue.push(batch);

    // Process batch if not already processing
    if (!this.isProcessing) {
      this.processNextBatch();
    }
  }

  /**
   * Process the next batch in the queue
   */
  private async processNextBatch(): Promise<void> {
    if (this.processingQueue.length === 0) {
      this.isProcessing = false;
      return;
    }

    this.isProcessing = true;
    const batch = this.processingQueue.shift()!;

    try {
      const startTime = Date.now();

      // Process batch
      const processedBatch = await this.processBatch(batch);

      const processingTime = Date.now() - startTime;

      // Update metrics
      this.updateMetrics(batch.length, processingTime);

      // Emit processed batch
      this.emit('batchProcessed', processedBatch, processingTime);

      // Store processed data
      await this.storeProcessedBatch(processedBatch);

    } catch (error) {
      this.metrics.errorCount++;
      this.emit('error', error, batch);
      console.error('Batch processing error:', error);
    }

    // Process next batch
    this.processNextBatch();
  }

  /**
   * Process a batch of data points
   */
  private async processBatch(batch: TrafficDataPoint[]): Promise<any> {
    // Apply transformations
    let processedBatch = batch;

    // Clean data
    processedBatch = await this.cleanBatch(processedBatch);

    // Aggregate if needed
    processedBatch = await this.aggregateBatch(processedBatch);

    // Apply analytics
    processedBatch = await this.applyAnalytics(processedBatch);

    // Compress if enabled
    if (this.config.compressionEnabled) {
      processedBatch = await this.compressBatch(processedBatch);
    }

    return processedBatch;
  }

  /**
   * Clean and validate batch data
   */
  private async cleanBatch(batch: TrafficDataPoint[]): Promise<TrafficDataPoint[]> {
    return batch.filter(dataPoint => {
      // Remove outliers
      if (dataPoint.speed < 0 || dataPoint.speed > 150) return false;
      if (dataPoint.congestion < 0 || dataPoint.congestion > 100) return false;
      if (dataPoint.volume < 0) return false;

      // Remove data points that are too old
      const age = Date.now() - dataPoint.timestamp.getTime();
      if (age > this.config.retentionPeriod) return false;

      return true;
    });
  }

  /**
   * Aggregate batch data
   */
  private async aggregateBatch(batch: TrafficDataPoint[]): Promise<TrafficDataPoint[]> {
    // Group by zone and time window
    const aggregated = new Map<string, TrafficDataPoint[]>();

    batch.forEach(dataPoint => {
      const key = `${dataPoint.zone}_${Math.floor(dataPoint.timestamp.getTime() / (5 * 60 * 1000))}`; // 5-minute windows
      if (!aggregated.has(key)) {
        aggregated.set(key, []);
      }
      aggregated.get(key)!.push(dataPoint);
    });

    // Calculate averages for each group
    const result: TrafficDataPoint[] = [];

    for (const [key, points] of aggregated) {
      if (points.length > 1) {
        const aggregatedPoint: TrafficDataPoint = {
          id: `agg_${key}`,
          zone: points[0].zone,
          timestamp: points[0].timestamp,
          speed: points.reduce((sum, p) => sum + p.speed, 0) / points.length,
          congestion: points.reduce((sum, p) => sum + p.congestion, 0) / points.length,
          volume: points.reduce((sum, p) => sum + p.volume, 0) / points.length,
          coordinates: points[0].coordinates,
          metadata: {
            ...points[0].metadata,
            aggregated: true,
            sampleSize: points.length,
            aggregationWindow: '5min',
          },
        };
        result.push(aggregatedPoint);
      } else {
        result.push(...points);
      }
    }

    return result;
  }

  /**
   * Apply analytics to batch data
   */
  private async applyAnalytics(batch: TrafficDataPoint[]): Promise<TrafficDataPoint[]> {
    // Calculate moving averages, trends, anomalies, etc.
    return batch.map(dataPoint => ({
      ...dataPoint,
      analytics: {
        trend: this.calculateTrend(dataPoint),
        anomaly: this.detectAnomaly(dataPoint),
        prediction: this.generatePrediction(dataPoint),
      },
    }));
  }

  /**
   * Compress batch data
   */
  private async compressBatch(batch: TrafficDataPoint[]): Promise<TrafficDataPoint[]> {
    // Implement data compression (e.g., delta encoding, quantization)
    // For now, return as-is
    return batch;
  }

  /**
   * Store processed batch
   */
  private async storeProcessedBatch(batch: any): Promise<void> {
    // Store in database, cache, or forward to next processor
    this.emit('batchStored', batch);
  }

  /**
   * Validate data point
   */
  private validateDataPoint(dataPoint: TrafficDataPoint): boolean {
    return !!(
      dataPoint.zone &&
      dataPoint.timestamp &&
      typeof dataPoint.speed === 'number' &&
      typeof dataPoint.congestion === 'number' &&
      typeof dataPoint.volume === 'number' &&
      dataPoint.coordinates?.lat !== undefined &&
      dataPoint.coordinates?.lng !== undefined
    );
  }

  /**
   * Enrich data point with additional information
   */
  private async enrichDataPoint(dataPoint: TrafficDataPoint): Promise<TrafficDataPoint> {
    // Add weather data, nearby incidents, etc.
    return {
      ...dataPoint,
      enriched: {
        timeOfDay: dataPoint.timestamp.getHours(),
        dayOfWeek: dataPoint.timestamp.getDay(),
        isWeekend: [0, 6].includes(dataPoint.timestamp.getDay()),
        season: this.getSeason(dataPoint.timestamp),
      },
    };
  }

  /**
   * Calculate trend for data point
   */
  private calculateTrend(dataPoint: TrafficDataPoint): 'increasing' | 'decreasing' | 'stable' {
    // Simple trend calculation based on recent history
    // In real implementation, this would use historical data
    return 'stable';
  }

  /**
   * Detect anomalies in data point
   */
  private detectAnomaly(dataPoint: TrafficDataPoint): boolean {
    // Simple anomaly detection
    // In real implementation, this would use statistical methods
    return false;
  }

  /**
   * Generate prediction for data point
   */
  private generatePrediction(dataPoint: TrafficDataPoint): number {
    // Simple prediction based on current values
    // In real implementation, this would use ML models
    return dataPoint.congestion;
  }

  /**
   * Get season from date
   */
  private getSeason(date: Date): 'spring' | 'summer' | 'fall' | 'winter' {
    const month = date.getMonth();
    if (month >= 2 && month <= 4) return 'spring';
    if (month >= 5 && month <= 7) return 'summer';
    if (month >= 8 && month <= 10) return 'fall';
    return 'winter';
  }

  /**
   * Update stream metrics
   */
  private updateMetrics(batchSize: number, processingTime: number): void {
    this.metrics.totalProcessed += batchSize;
    this.metrics.totalBatches += 1;
    this.metrics.averageProcessingTime =
      (this.metrics.averageProcessingTime * (this.metrics.totalBatches - 1) + processingTime) / this.metrics.totalBatches;
    this.metrics.throughput = this.metrics.totalProcessed / ((Date.now() - this.metrics.lastProcessed.getTime()) / 1000);
    this.metrics.lastProcessed = new Date();
    this.metrics.memoryUsage = process.memoryUsage().heapUsed;
  }

  /**
   * Start automatic flush timer
   */
  private startFlushTimer(): void {
    this.flushTimer = setInterval(async () => {
      if (this.buffer.length > 0) {
        await this.flushBuffer();
      }
    }, this.config.flushInterval);
  }

  /**
   * Stop automatic flush timer
   */
  private stopFlushTimer(): void {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Get stream metrics
   */
  getMetrics(): StreamMetrics {
    return { ...this.metrics };
  }

  /**
   * Get stream configuration
   */
  getConfig(): StreamConfig {
    return { ...this.config };
  }

  /**
   * Update stream configuration
   */
  updateConfig(newConfig: Partial<StreamConfig>): void {
    this.config = { ...this.config, ...newConfig };

    // Restart flush timer if interval changed
    if (newConfig.flushInterval) {
      this.stopFlushTimer();
      this.startFlushTimer();
    }
  }

  /**
   * Get buffer status
   */
  getBufferStatus(): {
    bufferSize: number;
    queueLength: number;
    isProcessing: boolean;
  } {
    return {
      bufferSize: this.buffer.length,
      queueLength: this.processingQueue.length,
      isProcessing: this.isProcessing,
    };
  }

  /**
   * Force flush all pending data
   */
  async forceFlush(): Promise<void> {
    await this.flushBuffer();

    // Wait for all queued batches to be processed
    while (this.processingQueue.length > 0 || this.isProcessing) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  /**
   * Clear all buffers and queues
   */
  clear(): void {
    this.buffer = [];
    this.processingQueue = [];
    this.metrics = {
      totalProcessed: 0,
      totalBatches: 0,
      averageProcessingTime: 0,
      errorCount: 0,
      throughput: 0,
      memoryUsage: 0,
      lastProcessed: new Date(),
    };
  }

  /**
   * Close the stream
   */
  async close(): Promise<void> {
    this.stopFlushTimer();

    // Flush remaining data
    await this.forceFlush();

    this.removeAllListeners();
  }
}
