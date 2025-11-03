import { TrafficData } from '../../../shared/interfaces/TrafficData';
import { IoTReading } from '../../../shared/interfaces/IoTReading';
import { WeatherData } from '../../../shared/interfaces/WeatherData';
import { EventEmitter } from 'events';
import logger from '../../../backend/src/utils/logger';

export interface RealtimeProcessingConfig {
  batchSize: number;
  processingInterval: number;
  enableBuffering: boolean;
  bufferSize: number;
  enableFiltering: boolean;
  enableValidation: boolean;
  enableTransformation: boolean;
  enableAggregation: boolean;
  enableAnomalyDetection: boolean;
  enableCaching: boolean;
  cacheTTL: number;
}

export interface DataFilter {
  type: 'threshold' | 'range' | 'pattern' | 'quality' | 'temporal';
  field: string;
  operator: 'gt' | 'gte' | 'lt' | 'lte' | 'eq' | 'ne' | 'in' | 'nin' | 'regex';
  value: any;
  enabled: boolean;
}

export interface DataTransformation {
  type: 'normalize' | 'standardize' | 'scale' | 'encode' | 'aggregate' | 'interpolate' | 'smooth';
  fields: string[];
  parameters: Record<string, any>;
  enabled: boolean;
}

export interface ProcessingPipeline {
  id: string;
  name: string;
  inputType: 'traffic' | 'iot' | 'weather' | 'mixed';
  filters: DataFilter[];
  transformations: DataTransformation[];
  aggregations: DataAggregation[];
  outputs: DataOutput[];
  enabled: boolean;
  priority: number;
}

export interface DataAggregation {
  type: 'sum' | 'avg' | 'min' | 'max' | 'count' | 'percentile' | 'variance' | 'trend';
  fields: string[];
  groupBy: string[];
  window: {
    type: 'tumbling' | 'sliding' | 'hopping';
    size: number; // seconds
    slide?: number; // seconds for sliding/hopping windows
  };
  enabled: boolean;
}

export interface DataOutput {
  type: 'database' | 'cache' | 'stream' | 'file' | 'api' | 'websocket';
  destination: string;
  format: 'json' | 'csv' | 'protobuf' | 'avro';
  compression?: 'gzip' | 'snappy' | 'lz4';
  batch: {
    enabled: boolean;
    size: number;
    timeout: number; // milliseconds
  };
  enabled: boolean;
}

export interface ProcessingStats {
  processed: number;
  filtered: number;
  transformed: number;
  aggregated: number;
  output: number;
  errors: number;
  latency: {
    avg: number;
    min: number;
    max: number;
    p95: number;
    p99: number;
  };
  throughput: number; // items per second
  memoryUsage: number; // bytes
  uptime: number; // seconds
}

export class RealtimeDataProcessor extends EventEmitter {
  private config: RealtimeProcessingConfig;
  private pipelines: Map<string, ProcessingPipeline> = new Map();
  private dataBuffers: Map<string, any[]> = new Map();
  private processingStats: ProcessingStats;
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private processingInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  constructor(config: Partial<RealtimeProcessingConfig> = {}) {
    super();

    this.config = {
      batchSize: 100,
      processingInterval: 1000, // 1 second
      enableBuffering: true,
      bufferSize: 10000,
      enableFiltering: true,
      enableValidation: true,
      enableTransformation: true,
      enableAggregation: true,
      enableAnomalyDetection: true,
      enableCaching: true,
      cacheTTL: 300000, // 5 minutes
      ...config
    };

    this.processingStats = this.initializeStats();
  }

  /**
   * Start the real-time data processor
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('Real-time data processor is already running');
      return;
    }

    try {
      logger.info('Starting real-time data processor...');

      this.isRunning = true;
      this.processingInterval = setInterval(() => {
        this.processBuffers();
      }, this.config.processingInterval);

      this.emit('started');
      logger.info('Real-time data processor started successfully');
    } catch (error) {
      logger.error('Error starting real-time data processor:', error);
      throw error;
    }
  }

  /**
   * Stop the real-time data processor
   */
  async stop(): Promise<void> {
    if (!this.isRunning) {
      logger.warn('Real-time data processor is not running');
      return;
    }

    try {
      logger.info('Stopping real-time data processor...');

      this.isRunning = false;

      if (this.processingInterval) {
        clearInterval(this.processingInterval);
        this.processingInterval = null;
      }

      // Process remaining data in buffers
      await this.processBuffers();

      this.emit('stopped');
      logger.info('Real-time data processor stopped successfully');
    } catch (error) {
      logger.error('Error stopping real-time data processor:', error);
      throw error;
    }
  }

  /**
   * Add a processing pipeline
   */
  addPipeline(pipeline: ProcessingPipeline): void {
    this.pipelines.set(pipeline.id, pipeline);
    this.dataBuffers.set(pipeline.id, []);

    logger.info(`Added processing pipeline: ${pipeline.name} (${pipeline.id})`);
    this.emit('pipelineAdded', pipeline);
  }

  /**
   * Remove a processing pipeline
   */
  removePipeline(pipelineId: string): void {
    const pipeline = this.pipelines.get(pipelineId);
    if (pipeline) {
      this.pipelines.delete(pipelineId);
      this.dataBuffers.delete(pipelineId);

      logger.info(`Removed processing pipeline: ${pipeline.name} (${pipelineId})`);
      this.emit('pipelineRemoved', pipeline);
    }
  }

  /**
   * Process incoming traffic data
   */
  async processTrafficData(data: TrafficData | TrafficData[]): Promise<void> {
    const dataArray = Array.isArray(data) ? data : [data];

    for (const pipeline of this.pipelines.values()) {
      if (pipeline.inputType === 'traffic' || pipeline.inputType === 'mixed') {
        const buffer = this.dataBuffers.get(pipeline.id) || [];
        buffer.push(...dataArray);
        this.dataBuffers.set(pipeline.id, buffer);
      }
    }

    this.emit('dataReceived', { type: 'traffic', count: dataArray.length });
  }

  /**
   * Process incoming IoT data
   */
  async processIoTData(data: IoTReading | IoTReading[]): Promise<void> {
    const dataArray = Array.isArray(data) ? data : [data];

    for (const pipeline of this.pipelines.values()) {
      if (pipeline.inputType === 'iot' || pipeline.inputType === 'mixed') {
        const buffer = this.dataBuffers.get(pipeline.id) || [];
        buffer.push(...dataArray);
        this.dataBuffers.set(pipeline.id, buffer);
      }
    }

    this.emit('dataReceived', { type: 'iot', count: dataArray.length });
  }

  /**
   * Process incoming weather data
   */
  async processWeatherData(data: WeatherData | WeatherData[]): Promise<void> {
    const dataArray = Array.isArray(data) ? data : [data];

    for (const pipeline of this.pipelines.values()) {
      if (pipeline.inputType === 'weather' || pipeline.inputType === 'mixed') {
        const buffer = this.dataBuffers.get(pipeline.id) || [];
        buffer.push(...dataArray);
        this.dataBuffers.set(pipeline.id, buffer);
      }
    }

    this.emit('dataReceived', { type: 'weather', count: dataArray.length });
  }

  /**
   * Process data buffers
   */
  private async processBuffers(): Promise<void> {
    const startTime = Date.now();

    for (const [pipelineId, buffer] of this.dataBuffers.entries()) {
      if (buffer.length === 0) continue;

      const pipeline = this.pipelines.get(pipelineId);
      if (!pipeline || !pipeline.enabled) continue;

      try {
        const batch = buffer.splice(0, Math.min(this.config.batchSize, buffer.length));
        await this.processBatch(pipeline, batch);

        this.processingStats.processed += batch.length;
        this.emit('batchProcessed', { pipelineId, count: batch.length });
      } catch (error) {
        logger.error(`Error processing batch for pipeline ${pipelineId}:`, error);
        this.processingStats.errors++;
        this.emit('processingError', { pipelineId, error });
      }
    }

    const processingTime = Date.now() - startTime;
    this.updateLatencyStats(processingTime);
  }

  /**
   * Process a batch of data through a pipeline
   */
  private async processBatch(pipeline: ProcessingPipeline, batch: any[]): Promise<void> {
    let processedData = [...batch];

    // Apply filters
    if (this.config.enableFiltering && pipeline.filters.length > 0) {
      processedData = this.applyFilters(processedData, pipeline.filters);
      this.processingStats.filtered += batch.length - processedData.length;
    }

    // Apply validations
    if (this.config.enableValidation) {
      processedData = this.validateData(processedData, pipeline.inputType);
    }

    // Apply transformations
    if (this.config.enableTransformation && pipeline.transformations.length > 0) {
      processedData = this.applyTransformations(processedData, pipeline.transformations);
      this.processingStats.transformed += processedData.length;
    }

    // Apply aggregations
    if (this.config.enableAggregation && pipeline.aggregations.length > 0) {
      const aggregatedData = this.applyAggregations(processedData, pipeline.aggregations);
      processedData = processedData.concat(aggregatedData);
      this.processingStats.aggregated += aggregatedData.length;
    }

    // Apply anomaly detection
    if (this.config.enableAnomalyDetection) {
      const anomalies = this.detectAnomalies(processedData);
      this.emit('anomaliesDetected', { pipelineId: pipeline.id, anomalies });
    }

    // Send to outputs
    if (pipeline.outputs.length > 0) {
      await this.sendToOutputs(pipeline.outputs, processedData);
      this.processingStats.output += processedData.length;
    }

    // Cache processed data
    if (this.config.enableCaching) {
      this.cacheData(pipeline.id, processedData);
    }
  }

  /**
   * Apply filters to data
   */
  private applyFilters(data: any[], filters: DataFilter[]): any[] {
    return data.filter(item => {
      return filters.every(filter => {
        if (!filter.enabled) return true;

        const value = this.getNestedValue(item, filter.field);
        if (value === undefined || value === null) return false;

        switch (filter.operator) {
          case 'gt': return value > filter.value;
          case 'gte': return value >= filter.value;
          case 'lt': return value < filter.value;
          case 'lte': return value <= filter.value;
          case 'eq': return value === filter.value;
          case 'ne': return value !== filter.value;
          case 'in': return Array.isArray(filter.value) && filter.value.includes(value);
          case 'nin': return Array.isArray(filter.value) && !filter.value.includes(value);
          case 'regex': return new RegExp(filter.value).test(String(value));
          default: return true;
        }
      });
    });
  }

  /**
   * Validate data based on input type
   */
  private validateData(data: any[], inputType: string): any[] {
    return data.filter(item => {
      try {
        switch (inputType) {
          case 'traffic':
            return this.validateTrafficData(item);
          case 'iot':
            return this.validateIoTData(item);
          case 'weather':
            return this.validateWeatherData(item);
          default:
            return true;
        }
      } catch (error) {
        logger.warn('Data validation failed:', error);
        return false;
      }
    });
  }

  /**
   * Apply transformations to data
   */
  private applyTransformations(data: any[], transformations: DataTransformation[]): any[] {
    let transformedData = [...data];

    transformations.forEach(transformation => {
      if (!transformation.enabled) return;

      transformedData = transformedData.map(item => {
        const transformedItem = { ...item };

        transformation.fields.forEach(field => {
          const value = this.getNestedValue(transformedItem, field);
          if (value !== undefined && value !== null) {
            const transformedValue = this.applyTransformation(value, transformation);
            this.setNestedValue(transformedItem, field, transformedValue);
          }
        });

        return transformedItem;
      });
    });

    return transformedData;
  }

  /**
   * Apply aggregations to data
   */
  private applyAggregations(data: any[], aggregations: DataAggregation[]): any[] {
    const aggregatedResults: any[] = [];

    aggregations.forEach(aggregation => {
      if (!aggregation.enabled) return;

      const groupedData = this.groupData(data, aggregation.groupBy);
      const windowedData = this.applyWindowing(groupedData, aggregation.window);

      Object.entries(windowedData).forEach(([groupKey, windowData]) => {
        const result = this.calculateAggregation(windowData, aggregation);
        if (result) {
          aggregatedResults.push({
            ...result,
            group: groupKey,
            aggregationType: aggregation.type,
            window: aggregation.window,
            timestamp: new Date()
          });
        }
      });
    });

    return aggregatedResults;
  }

  /**
   * Detect anomalies in data
   */
  private detectAnomalies(data: any[]): any[] {
    // Simplified anomaly detection using statistical methods
    const anomalies: any[] = [];

    if (data.length < 10) return anomalies;

    // Calculate rolling statistics for each numeric field
    const numericFields = this.getNumericFields(data[0]);

    data.forEach((item, index) => {
      if (index < 5) return; // Need some historical data

      const windowData = data.slice(Math.max(0, index - 10), index);
      let anomalyScore = 0;

      numericFields.forEach(field => {
        const values = windowData.map(d => this.getNestedValue(d, field)).filter(v => typeof v === 'number');
        if (values.length < 3) return;

        const currentValue = this.getNestedValue(item, field);
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const std = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);

        if (std > 0) {
          const zScore = Math.abs(currentValue - mean) / std;
          if (zScore > 3) anomalyScore += zScore;
        }
      });

      if (anomalyScore > 5) {
        anomalies.push({
          ...item,
          anomalyScore,
          detectedAt: new Date()
        });
      }
    });

    return anomalies;
  }

  /**
   * Send processed data to outputs
   */
  private async sendToOutputs(outputs: DataOutput[], data: any[]): Promise<void> {
    for (const output of outputs) {
      if (!output.enabled) continue;

      try {
        await this.sendToOutput(output, data);
      } catch (error) {
        logger.error(`Error sending data to output ${output.destination}:`, error);
        this.processingStats.errors++;
      }
    }
  }

  /**
   * Send data to a specific output
   */
  private async sendToOutput(output: DataOutput, data: any[]): Promise<void> {
    const formattedData = this.formatData(data, output.format);

    if (output.compression) {
      // Apply compression (simplified)
      // In real implementation, would use compression libraries
    }

    switch (output.type) {
      case 'database':
        await this.sendToDatabase(output.destination, formattedData);
        break;
      case 'cache':
        await this.sendToCache(output.destination, formattedData);
        break;
      case 'stream':
        await this.sendToStream(output.destination, formattedData);
        break;
      case 'file':
        await this.sendToFile(output.destination, formattedData);
        break;
      case 'api':
        await this.sendToAPI(output.destination, formattedData);
        break;
      case 'websocket':
        await this.sendToWebSocket(output.destination, formattedData);
        break;
    }
  }

  /**
   * Cache processed data
   */
  private cacheData(pipelineId: string, data: any[]): void {
    const cacheKey = `${pipelineId}_${Date.now()}`;
    this.cache.set(cacheKey, {
      data: data.slice(-100), // Keep last 100 items
      timestamp: Date.now()
    });

    // Clean expired cache entries
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > this.config.cacheTTL) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Helper methods
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    const lastKey = keys.pop()!;
    const target = keys.reduce((current, key) => {
      if (!(key in current)) current[key] = {};
      return current[key];
    }, obj);
    target[lastKey] = value;
  }

  private validateTrafficData(data: any): boolean {
    return !!(data.timestamp && data.vehicleCount !== undefined && data.averageSpeed !== undefined);
  }

  private validateIoTData(data: any): boolean {
    return !!(data.sensorId && data.value !== undefined && data.timestamp);
  }

  private validateWeatherData(data: any): boolean {
    return !!(data.timestamp && data.temperature?.current !== undefined);
  }

  private applyTransformation(value: any, transformation: DataTransformation): any {
    switch (transformation.type) {
      case 'normalize':
        const { min, max } = transformation.parameters;
        return (value - min) / (max - min);
      case 'standardize':
        const { mean, std } = transformation.parameters;
        return (value - mean) / std;
      case 'scale':
        const factor = transformation.parameters.factor || 1;
        return value * factor;
      default:
        return value;
    }
  }

  private groupData(data: any[], groupBy: string[]): Record<string, any[]> {
    const groups: Record<string, any[]> = {};

    data.forEach(item => {
      const key = groupBy.map(field => this.getNestedValue(item, field)).join('_');
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    });

    return groups;
  }

  private applyWindowing(groupedData: Record<string, any[]>, window: any): Record<string, any[]> {
    // Simplified windowing - in real implementation would handle time-based windows
    return groupedData;
  }

  private calculateAggregation(data: any[], aggregation: DataAggregation): any {
    if (data.length === 0) return null;

    const values = data.map(item => {
      // Simplified - would handle multiple fields and types
      return aggregation.fields.map(field => this.getNestedValue(item, field));
    }).flat().filter(v => typeof v === 'number');

    if (values.length === 0) return null;

    switch (aggregation.type) {
      case 'sum':
        return { value: values.reduce((a, b) => a + b, 0) };
      case 'avg':
        return { value: values.reduce((a, b) => a + b, 0) / values.length };
      case 'min':
        return { value: Math.min(...values) };
      case 'max':
        return { value: Math.max(...values) };
      case 'count':
        return { value: data.length };
      default:
        return { value: values.reduce((a, b) => a + b, 0) / values.length };
    }
  }

  private getNumericFields(sample: any): string[] {
    const fields: string[] = [];
    const traverse = (obj: any, path = '') => {
      for (const [key, value] of Object.entries(obj)) {
        const currentPath = path ? `${path}.${key}` : key;
        if (typeof value === 'number') {
          fields.push(currentPath);
        } else if (typeof value === 'object' && value !== null) {
          traverse(value, currentPath);
        }
      }
    };
    traverse(sample);
    return fields;
  }

  private formatData(data: any[], format: string): any {
    switch (format) {
      case 'json':
        return data;
      case 'csv':
        return this.convertToCSV(data);
      default:
        return data;
    }
  }

  private convertToCSV(data: any[]): string {
    if (data.length === 0) return '';

    const headers = Object.keys(data[0]);
    const rows = data.map(item =>
      headers.map(header => JSON.stringify(this.getNestedValue(item, header))).join(',')
    );

    return [headers.join(','), ...rows].join('\n');
  }

  private async sendToDatabase(destination: string, data: any[]): Promise<void> {
    // Implementation would connect to database
    this.emit('dataSent', { type: 'database', destination, count: data.length });
  }

  private async sendToCache(destination: string, data: any[]): Promise<void> {
    // Implementation would connect to cache
    this.emit('dataSent', { type: 'cache', destination, count: data.length });
  }

  private async sendToStream(destination: string, data: any[]): Promise<void> {
    // Implementation would connect to stream
    this.emit('dataSent', { type: 'stream', destination, count: data.length });
  }

  private async sendToFile(destination: string, data: any[]): Promise<void> {
    // Implementation would write to file
    this.emit('dataSent', { type: 'file', destination, count: data.length });
  }

  private async sendToAPI(destination: string, data: any[]): Promise<void> {
    // Implementation would send to API
    this.emit('dataSent', { type: 'api', destination, count: data.length });
  }

  private async sendToWebSocket(destination: string, data: any[]): Promise<void> {
    // Implementation would send to WebSocket
    this.emit('dataSent', { type: 'websocket', destination, count: data.length });
  }

  private initializeStats(): ProcessingStats {
    return {
      processed: 0,
      filtered: 0,
      transformed: 0,
      aggregated: 0,
      output: 0,
      errors: 0,
      latency: {
        avg: 0,
        min: Infinity,
        max: 0,
        p95: 0,
        p99: 0
      },
      throughput: 0,
      memoryUsage: 0,
      uptime: 0
    };
  }

  private updateLatencyStats(processingTime: number): void {
    const latency = this.processingStats.latency;
    latency.min = Math.min(latency.min, processingTime);
    latency.max = Math.max(latency.max, processingTime);

    // Simple moving average for avg
    latency.avg = (latency.avg + processingTime) / 2;

    // Simplified percentiles
    latency.p95 = Math.max(latency.p95, processingTime * 0.95);
    latency.p99 = Math.max(latency.p99, processingTime * 0.99);
  }

  /**
   * Get processing statistics
   */
  getStats(): ProcessingStats {
    return { ...this.processingStats };
  }

  /**
   * Get active pipelines
   */
  getPipelines(): ProcessingPipeline[] {
    return Array.from(this.pipelines.values());
  }

  /**
   * Get cached data
   */
  getCachedData(pipelineId: string): any[] | null {
    const entries = Array.from(this.cache.entries())
      .filter(([key]) => key.startsWith(`${pipelineId}_`))
      .sort(([,a], [,b]) => b.timestamp - a.timestamp);

    return entries.length > 0 ? entries[0][1].data : null;
  }

  /**
   * Clear all caches and buffers
   */
  clear(): void {
    this.dataBuffers.clear();
    this.cache.clear();
    this.processingStats = this.initializeStats();
    logger.info('Real-time data processor cleared');
  }

  /**
   * Check if processor is running
   */
  isProcessorRunning(): boolean {
    return this.isRunning;
  }

  /**
   * Get processor configuration
   */
  getConfig(): RealtimeProcessingConfig {
    return { ...this.config };
  }

  /**
   * Update processor configuration
   */
  updateConfig(newConfig: Partial<RealtimeProcessingConfig>): void {
    this.config = { ...this.config, ...newConfig };
    logger.info('Real-time data processor configuration updated');
  }
}
