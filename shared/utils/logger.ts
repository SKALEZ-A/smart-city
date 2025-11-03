/**
 * Centralized logging utility for the Smart City Traffic Optimizer
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4,
}

export interface LogEntry {
  timestamp: Date;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  userId?: string;
  sessionId?: string;
  component?: string;
  error?: Error;
  stack?: string;
}

export interface LoggerConfig {
  level: LogLevel;
  enableConsole: boolean;
  enableFile: boolean;
  logDirectory?: string;
  maxFileSize: number; // in bytes
  maxFiles: number;
  format: 'json' | 'text' | 'structured';
  includeTimestamp: boolean;
  includeLevel: boolean;
  includeContext: boolean;
  includeStackTrace: boolean;
  remoteLogging?: {
    enabled: boolean;
    endpoint: string;
    apiKey?: string;
    batchSize: number;
    flushInterval: number;
  };
}

class Logger {
  private config: LoggerConfig;
  private buffer: LogEntry[] = [];
  private flushTimer: NodeJS.Timeout | null = null;

  constructor(config: Partial<LoggerConfig> = {}) {
    this.config = {
      level: LogLevel.INFO,
      enableConsole: true,
      enableFile: false,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
      format: 'structured',
      includeTimestamp: true,
      includeLevel: true,
      includeContext: true,
      includeStackTrace: true,
      ...config,
    };

    if (this.config.remoteLogging?.enabled) {
      this.startRemoteFlushTimer();
    }
  }

  /**
   * Create a child logger with additional context
   */
  child(context: Record<string, any>): Logger {
    const childLogger = new Logger(this.config);
    childLogger.setContext(context);
    return childLogger;
  }

  /**
   * Set persistent context for this logger
   */
  setContext(context: Record<string, any>): void {
    // This would store context to be included in all future logs
    // Implementation depends on specific logging framework
  }

  /**
   * Debug level logging
   */
  debug(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.DEBUG, message, context);
  }

  /**
   * Info level logging
   */
  info(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.INFO, message, context);
  }

  /**
   * Warning level logging
   */
  warn(message: string, context?: Record<string, any>): void {
    this.log(LogLevel.WARN, message, context);
  }

  /**
   * Error level logging
   */
  error(message: string, error?: Error, context?: Record<string, any>): void {
    const logContext = { ...context };
    if (error) {
      logContext.error = {
        name: error.name,
        message: error.message,
        stack: this.config.includeStackTrace ? error.stack : undefined,
      };
    }
    this.log(LogLevel.ERROR, message, logContext);
  }

  /**
   * Fatal level logging
   */
  fatal(message: string, error?: Error, context?: Record<string, any>): void {
    const logContext = { ...context };
    if (error) {
      logContext.error = {
        name: error.name,
        message: error.message,
        stack: error.stack,
      };
    }
    this.log(LogLevel.FATAL, message, logContext);
  }

  /**
   * Performance logging
   */
  performance(
    operation: string,
    duration: number,
    metadata?: Record<string, any>
  ): void {
    this.info(`Performance: ${operation}`, {
      ...metadata,
      duration,
      performance: true,
    });
  }

  /**
   * Security event logging
   */
  security(
    event: string,
    userId?: string,
    ipAddress?: string,
    metadata?: Record<string, any>
  ): void {
    this.warn(`Security: ${event}`, {
      ...metadata,
      userId,
      ipAddress,
      security: true,
    });
  }

  /**
   * API request logging
   */
  apiRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    userId?: string,
    metadata?: Record<string, any>
  ): void {
    const level = statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO;
    const message = `API ${method} ${url} - ${statusCode}`;

    this.log(level, message, {
      ...metadata,
      method,
      url,
      statusCode,
      duration,
      userId,
      api: true,
    });
  }

  /**
   * Database operation logging
   */
  database(
    operation: string,
    collection: string,
    duration: number,
    success: boolean,
    metadata?: Record<string, any>
  ): void {
    const level = success ? LogLevel.DEBUG : LogLevel.ERROR;
    const message = `DB ${operation} on ${collection}`;

    this.log(level, message, {
      ...metadata,
      operation,
      collection,
      duration,
      success,
      database: true,
    });
  }

  /**
   * Traffic event logging
   */
  traffic(
    event: string,
    zone: string,
    severity: 'low' | 'medium' | 'high' | 'critical',
    metadata?: Record<string, any>
  ): void {
    const level = severity === 'critical' ? LogLevel.ERROR :
                 severity === 'high' ? LogLevel.WARN : LogLevel.INFO;

    this.log(level, `Traffic: ${event} in ${zone}`, {
      ...metadata,
      zone,
      severity,
      traffic: true,
    });
  }

  /**
   * Incident logging
   */
  incident(
    incidentId: string,
    type: string,
    severity: string,
    location: string,
    metadata?: Record<string, any>
  ): void {
    const level = severity === 'critical' ? LogLevel.ERROR :
                 severity === 'high' ? LogLevel.WARN : LogLevel.INFO;

    this.log(level, `Incident: ${type} at ${location}`, {
      ...metadata,
      incidentId,
      type,
      severity,
      location,
      incident: true,
    });
  }

  /**
   * AI/ML operation logging
   */
  ai(
    operation: string,
    model: string,
    duration: number,
    success: boolean,
    metadata?: Record<string, any>
  ): void {
    const level = success ? LogLevel.DEBUG : LogLevel.ERROR;
    const message = `AI ${operation} using ${model}`;

    this.log(level, message, {
      ...metadata,
      operation,
      model,
      duration,
      success,
      ai: true,
    });
  }

  private log(level: LogLevel, message: string, context?: Record<string, any>): void {
    // Check if this log level should be processed
    if (level < this.config.level) {
      return;
    }

    const logEntry: LogEntry = {
      timestamp: new Date(),
      level,
      message,
      context,
    };

    // Format the log entry
    const formattedEntry = this.formatLogEntry(logEntry);

    // Console logging
    if (this.config.enableConsole) {
      this.logToConsole(logEntry, formattedEntry);
    }

    // File logging
    if (this.config.enableFile) {
      this.logToFile(formattedEntry);
    }

    // Remote logging
    if (this.config.remoteLogging?.enabled) {
      this.buffer.push(logEntry);

      if (this.buffer.length >= this.config.remoteLogging.batchSize) {
        this.flushRemoteLogs();
      }
    }
  }

  private formatLogEntry(entry: LogEntry): string {
    const parts: string[] = [];

    if (this.config.includeTimestamp) {
      parts.push(`[${entry.timestamp.toISOString()}]`);
    }

    if (this.config.includeLevel) {
      parts.push(`[${LogLevel[entry.level]}]`);
    }

    parts.push(entry.message);

    if (this.config.includeContext && entry.context) {
      switch (this.config.format) {
        case 'json':
          return JSON.stringify({
            timestamp: entry.timestamp.toISOString(),
            level: LogLevel[entry.level],
            message: entry.message,
            ...entry.context,
          });

        case 'structured':
          const contextStr = Object.entries(entry.context)
            .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
            .join(' ');
          parts.push(contextStr);
          break;

        case 'text':
        default:
          parts.push(`| Context: ${JSON.stringify(entry.context)}`);
          break;
      }
    }

    return parts.join(' ');
  }

  private logToConsole(entry: LogEntry, formattedEntry: string): void {
    const consoleMethod = this.getConsoleMethod(entry.level);

    switch (this.config.format) {
      case 'json':
        consoleMethod(JSON.stringify({
          timestamp: entry.timestamp.toISOString(),
          level: LogLevel[entry.level],
          message: entry.message,
          ...entry.context,
        }, null, 2));
        break;

      default:
        consoleMethod(formattedEntry);
        break;
    }
  }

  private getConsoleMethod(level: LogLevel): Function {
    switch (level) {
      case LogLevel.DEBUG:
        return console.debug;
      case LogLevel.INFO:
        return console.info;
      case LogLevel.WARN:
        return console.warn;
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        return console.error;
      default:
        return console.log;
    }
  }

  private async logToFile(formattedEntry: string): Promise<void> {
    // File logging implementation would go here
    // This would typically use fs.appendFile or a proper logging library
    console.log('File logging not implemented in this example');
  }

  private startRemoteFlushTimer(): void {
    if (!this.config.remoteLogging) return;

    this.flushTimer = setInterval(() => {
      if (this.buffer.length > 0) {
        this.flushRemoteLogs();
      }
    }, this.config.remoteLogging.flushInterval);
  }

  private async flushRemoteLogs(): Promise<void> {
    if (!this.config.remoteLogging || this.buffer.length === 0) return;

    const logsToSend = [...this.buffer];
    this.buffer = [];

    try {
      // This would send logs to remote endpoint
      console.log(`Sending ${logsToSend.length} logs to remote endpoint`);

      // Simulate API call
      // await fetch(this.config.remoteLogging.endpoint, {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${this.config.remoteLogging.apiKey}`,
      //   },
      //   body: JSON.stringify({ logs: logsToSend }),
      // });

    } catch (error) {
      console.error('Failed to send logs remotely:', error);
      // Re-add logs to buffer for retry
      this.buffer.unshift(...logsToSend);
    }
  }

  /**
   * Flush all pending logs
   */
  async flush(): Promise<void> {
    if (this.config.remoteLogging?.enabled && this.buffer.length > 0) {
      await this.flushRemoteLogs();
    }
  }

  /**
   * Update logger configuration
   */
  updateConfig(newConfig: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...newConfig };

    if (this.config.remoteLogging?.enabled && !this.flushTimer) {
      this.startRemoteFlushTimer();
    } else if (!this.config.remoteLogging?.enabled && this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }
  }

  /**
   * Get logger statistics
   */
  getStats(): {
    bufferedLogs: number;
    totalLogsProcessed: number;
    config: LoggerConfig;
  } {
    return {
      bufferedLogs: this.buffer.length,
      totalLogsProcessed: 0, // This would need to be tracked
      config: { ...this.config },
    };
  }

  /**
   * Clean up resources
   */
  async dispose(): Promise<void> {
    if (this.flushTimer) {
      clearInterval(this.flushTimer);
      this.flushTimer = null;
    }

    await this.flush();
  }
}

// Create default logger instance
export const logger = new Logger();

// Export logger factory
export const createLogger = (config?: Partial<LoggerConfig>): Logger => {
  return new Logger(config);
};

// Export types
export type { LoggerConfig, LogEntry };
