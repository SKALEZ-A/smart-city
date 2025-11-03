import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { AuthenticatedRequest } from './auth';

interface RequestLogData {
  method: string;
  url: string;
  ip: string;
  userAgent: string;
  userId?: string;
  timestamp: string;
  responseTime?: number;
  statusCode?: number;
  contentLength?: string;
  referer?: string;
}

export const requestLogger = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const startTime = Date.now();

  // Log request
  const requestData: RequestLogData = {
    method: req.method,
    url: req.url,
    ip: req.ip || req.connection.remoteAddress || 'unknown',
    userAgent: req.get('User-Agent') || 'unknown',
    userId: req.user?.id,
    timestamp: new Date().toISOString()
  };

  // Add additional headers for debugging
  if (req.get('Referer')) {
    requestData.referer = req.get('Referer');
  }

  logger.info('Incoming request:', requestData);

  // Log response when finished
  res.on('finish', () => {
    const responseTime = Date.now() - startTime;

    const responseData = {
      ...requestData,
      responseTime,
      statusCode: res.statusCode,
      contentLength: res.get('Content-Length') || '0'
    };

    // Log based on status code
    if (res.statusCode >= 500) {
      logger.error('Request completed with server error:', responseData);
    } else if (res.statusCode >= 400) {
      logger.warn('Request completed with client error:', responseData);
    } else if (res.statusCode >= 300) {
      logger.info('Request completed with redirection:', responseData);
    } else {
      logger.info('Request completed successfully:', responseData);
    }
  });

  // Log response errors
  res.on('error', (error) => {
    const responseTime = Date.now() - startTime;

    logger.error('Request failed with error:', {
      ...requestData,
      responseTime,
      error: error.message,
      stack: error.stack
    });
  });

  next();
};

// Security-focused request logging
export const securityLogger = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  // Log potentially suspicious requests
  const suspiciousPatterns = [
    /\.\./,  // Directory traversal
    /<script/i,  // XSS attempts
    /union.*select/i,  // SQL injection
    /eval\(/i,  // Code injection
    /base64/i,  // Base64 encoded attacks
    /javascript:/i  // JavaScript protocol
  ];

  const requestString = `${req.method} ${req.url} ${JSON.stringify(req.body || {})} ${JSON.stringify(req.query || {})}`;

  const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(requestString));

  if (isSuspicious) {
    logger.warn('Suspicious request detected:', {
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id,
      body: req.body,
      query: req.query,
      headers: req.headers,
      timestamp: new Date().toISOString()
    });
  }

  // Log authentication attempts
  if (req.url.includes('/auth/login') || req.url.includes('/auth/register')) {
    logger.info('Authentication attempt:', {
      type: req.url.includes('/login') ? 'login' : 'register',
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      email: req.body?.email,
      timestamp: new Date().toISOString()
    });
  }

  next();
};

// Performance monitoring logger
export const performanceLogger = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  const startTime = process.hrtime.bigint();
  const startMemory = process.memoryUsage();

  res.on('finish', () => {
    const endTime = process.hrtime.bigint();
    const endMemory = process.memoryUsage();

    const durationMs = Number(endTime - startTime) / 1000000; // Convert to milliseconds
    const memoryDelta = {
      rss: endMemory.rss - startMemory.rss,
      heapUsed: endMemory.heapUsed - startMemory.heapUsed,
      heapTotal: endMemory.heapTotal - startMemory.heapTotal,
      external: endMemory.external - startMemory.external
    };

    // Log slow requests (>1 second)
    if (durationMs > 1000) {
      logger.warn('Slow request detected:', {
        method: req.method,
        url: req.url,
        duration: `${durationMs.toFixed(2)}ms`,
        statusCode: res.statusCode,
        userId: req.user?.id,
        memoryDelta,
        timestamp: new Date().toISOString()
      });
    }

    // Log high memory usage requests
    if (memoryDelta.heapUsed > 50 * 1024 * 1024) { // 50MB
      logger.warn('High memory usage request:', {
        method: req.method,
        url: req.url,
        duration: `${durationMs.toFixed(2)}ms`,
        memoryDelta,
        userId: req.user?.id,
        timestamp: new Date().toISOString()
      });
    }
  });

  next();
};

// API usage analytics logger
export const analyticsLogger = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  res.on('finish', () => {
    // Log API usage for analytics
    logger.info('API usage:', {
      endpoint: req.route?.path || req.url,
      method: req.method,
      statusCode: res.statusCode,
      userId: req.user?.id,
      userRole: req.user?.role,
      responseTime: Date.now() - (req as any).startTime || 0,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });
  });

  next();
};

// Request body sanitizer for logging
export const sanitizeRequestBody = (body: any): any => {
  if (!body || typeof body !== 'object') return body;

  const sanitized = { ...body };

  // Remove sensitive fields
  const sensitiveFields = ['password', 'token', 'secret', 'key', 'authorization'];

  sensitiveFields.forEach(field => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });

  // Sanitize nested objects
  Object.keys(sanitized).forEach(key => {
    if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeRequestBody(sanitized[key]);
    }
  });

  return sanitized;
};

// Request correlation ID middleware
export const correlationId = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const id = req.headers['x-correlation-id'] as string ||
             req.headers['x-request-id'] as string ||
             generateCorrelationId();

  (req as any).correlationId = id;
  res.setHeader('x-correlation-id', id);

  // Add correlation ID to logger context
  logger.setCorrelationId(id);

  next();
};

const generateCorrelationId = (): string => {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

// Request size limiter logger
export const requestSizeLogger = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let bodySize = 0;

  const originalWrite = res.write;
  const originalEnd = res.end;

  const chunks: Buffer[] = [];

  res.write = function(chunk: any, ...args: any[]) {
    if (chunk) {
      chunks.push(Buffer.from(chunk));
      bodySize += Buffer.byteLength(chunk);
    }
    return originalWrite.apply(this, [chunk, ...args]);
  };

  res.end = function(chunk: any, ...args: any[]) {
    if (chunk) {
      chunks.push(Buffer.from(chunk));
      bodySize += Buffer.byteLength(chunk);
    }

    // Log large responses (>1MB)
    if (bodySize > 1024 * 1024) {
      logger.info('Large response sent:', {
        method: req.method,
        url: req.url,
        responseSize: `${(bodySize / 1024 / 1024).toFixed(2)}MB`,
        statusCode: res.statusCode,
        userId: (req as any).user?.id,
        timestamp: new Date().toISOString()
      });
    }

    return originalEnd.apply(this, [chunk, ...args]);
  };

  next();
};
