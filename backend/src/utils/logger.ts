import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log levels
const logLevels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4
};

const logColors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue'
};

// Custom log format
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const correlationId = logger.correlationId ? ` [${logger.correlationId}]` : '';
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level.toUpperCase()}${correlationId}: ${message}${metaStr}`;
  })
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'HH:mm:ss'
  }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const correlationId = logger.correlationId ? ` [${logger.correlationId}]` : '';
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} ${level}${correlationId}: ${message}${metaStr}`;
  })
);

// File transport for all logs
const allLogsTransport = new winston.transports.File({
  filename: path.join(logsDir, 'combined.log'),
  level: 'info',
  format: customFormat,
  maxsize: 10 * 1024 * 1024, // 10MB
  maxFiles: 5,
  tailable: true
});

// File transport for error logs
const errorLogsTransport = new winston.transports.File({
  filename: path.join(logsDir, 'error.log'),
  level: 'error',
  format: customFormat,
  maxsize: 10 * 1024 * 1024, // 10MB
  maxFiles: 5,
  tailable: true
});

// Console transport for development
const consoleTransport = new winston.transports.Console({
  level: process.env.LOG_LEVEL || 'debug',
  format: consoleFormat,
  handleExceptions: true,
  handleRejections: true
});

// Create the logger instance
const winstonLogger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels: logLevels,
  format: customFormat,
  transports: [
    allLogsTransport,
    errorLogsTransport,
    ...(process.env.NODE_ENV === 'development' ? [consoleTransport] : [])
  ],
  exitOnError: false
});

// Enhanced logger class
class Logger {
  private correlationId?: string;
  private winstonLogger: winston.Logger;

  constructor(winstonLogger: winston.Logger) {
    this.winstonLogger = winstonLogger;
  }

  setCorrelationId(id: string) {
    this.correlationId = id;
  }

  clearCorrelationId() {
    this.correlationId = undefined;
  }

  get correlationId() {
    return this.correlationId;
  }

  // Standard logging methods
  error(message: string, meta?: any) {
    this.winstonLogger.error(message, { ...meta, correlationId: this.correlationId });
  }

  warn(message: string, meta?: any) {
    this.winstonLogger.warn(message, { ...meta, correlationId: this.correlationId });
  }

  info(message: string, meta?: any) {
    this.winstonLogger.info(message, { ...meta, correlationId: this.correlationId });
  }

  http(message: string, meta?: any) {
    this.winstonLogger.http(message, { ...meta, correlationId: this.correlationId });
  }

  debug(message: string, meta?: any) {
    this.winstonLogger.debug(message, { ...meta, correlationId: this.correlationId });
  }

  // Specialized logging methods
  logAPIRequest(method: string, url: string, statusCode: number, duration: number, userId?: string) {
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
    const message = `API ${method} ${url} - ${statusCode} (${duration}ms)`;

    this.winstonLogger.log(level, message, {
      method,
      url,
      statusCode,
      duration,
      userId,
      correlationId: this.correlationId,
      type: 'api_request'
    });
  }

  logDatabaseQuery(operation: string, collection: string, duration: number, success: boolean) {
    const level = success ? 'debug' : 'error';
    const message = `DB ${operation} on ${collection} - ${success ? 'OK' : 'FAILED'} (${duration}ms)`;

    this.winstonLogger.log(level, message, {
      operation,
      collection,
      duration,
      success,
      correlationId: this.correlationId,
      type: 'db_query'
    });
  }

  logCacheOperation(operation: string, key: string, hit: boolean, duration?: number) {
    const message = `Cache ${operation} ${hit ? 'HIT' : 'MISS'} for key: ${key}`;
    const meta: any = {
      operation,
      key,
      hit,
      correlationId: this.correlationId,
      type: 'cache_operation'
    };

    if (duration !== undefined) {
      meta.duration = duration;
    }

    this.winstonLogger.debug(message, meta);
  }

  logIoTOperation(deviceId: string, operation: string, success: boolean, duration?: number) {
    const level = success ? 'info' : 'error';
    const message = `IoT ${operation} for device ${deviceId} - ${success ? 'SUCCESS' : 'FAILED'}`;

    this.winstonLogger.log(level, message, {
      deviceId,
      operation,
      success,
      duration,
      correlationId: this.correlationId,
      type: 'iot_operation'
    });
  }

  logPredictionOperation(modelName: string, operation: string, accuracy?: number, duration?: number) {
    const message = `AI ${operation} using model ${modelName}`;

    this.winstonLogger.info(message, {
      modelName,
      operation,
      accuracy,
      duration,
      correlationId: this.correlationId,
      type: 'prediction_operation'
    });
  }

  logSecurityEvent(event: string, userId?: string, ipAddress?: string, details?: any) {
    const message = `Security event: ${event}`;

    this.winstonLogger.warn(message, {
      event,
      userId,
      ipAddress,
      details,
      correlationId: this.correlationId,
      type: 'security_event'
    });
  }

  logPerformanceMetric(metric: string, value: number, tags?: Record<string, string>) {
    const message = `Performance: ${metric} = ${value}`;

    this.winstonLogger.info(message, {
      metric,
      value,
      tags,
      correlationId: this.correlationId,
      type: 'performance_metric'
    });
  }

  logBusinessEvent(event: string, data: any) {
    const message = `Business event: ${event}`;

    this.winstonLogger.info(message, {
      event,
      data,
      correlationId: this.correlationId,
      type: 'business_event'
    });
  }

  // Batch logging for high-volume operations
  logBatch(entries: Array<{ level: string; message: string; meta?: any }>) {
    entries.forEach(entry => {
      this.winstonLogger.log(entry.level as any, entry.message, {
        ...entry.meta,
        correlationId: this.correlationId,
        batch: true
      });
    });
  }

  // Structured logging helpers
  logUserAction(userId: string, action: string, resource: string, details?: any) {
    this.logBusinessEvent(`user_action:${action}`, {
      userId,
      resource,
      action,
      details,
      timestamp: new Date().toISOString()
    });
  }

  logSystemHealth(component: string, status: 'healthy' | 'degraded' | 'unhealthy', metrics?: any) {
    const level = status === 'unhealthy' ? 'error' : status === 'degraded' ? 'warn' : 'info';
    const message = `System health: ${component} is ${status}`;

    this.winstonLogger.log(level, message, {
      component,
      status,
      metrics,
      correlationId: this.correlationId,
      type: 'system_health'
    });
  }

  logErrorWithContext(error: Error, context?: any) {
    this.error(`Error: ${error.message}`, {
      stack: error.stack,
      context,
      correlationId: this.correlationId,
      type: 'error_with_context'
    });
  }

  // Log rotation and cleanup
  async rotateLogs() {
    try {
      // Force rotation by recreating transports
      this.winstonLogger.transports.forEach(transport => {
        if (transport instanceof winston.transports.File) {
          transport._rotateFile();
        }
      });

      this.info('Log files rotated successfully');
    } catch (error) {
      this.error('Failed to rotate log files', { error: error.message });
    }
  }

  // Get log statistics
  getLogStats(): any {
    // This would integrate with log analysis tools in production
    return {
      totalLogs: 0, // Would be calculated from log files
      errorCount: 0,
      warningCount: 0,
      lastRotation: new Date(),
      logLevels: Object.keys(logLevels)
    };
  }

  // Search logs (basic implementation)
  async searchLogs(query: string, limit: number = 100): Promise<any[]> {
    // In production, this would search through log files or use ELK stack
    // For now, return empty array
    this.info(`Log search requested: ${query}`);
    return [];
  }

  // Export logs
  async exportLogs(startDate: Date, endDate: Date, format: 'json' | 'csv' = 'json'): Promise<string> {
    // In production, this would export logs in the requested format
    this.info(`Log export requested: ${startDate.toISOString()} to ${endDate.toISOString()}`);
    return '[]'; // Placeholder
  }
}

// Create singleton logger instance
const logger = new Logger(winstonLogger);

// Global error handlers
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', { error: error.message, stack: error.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection:', { reason, promise });
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  winstonLogger.end();
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  winstonLogger.end();
});

export default logger;
export { logger, Logger };
