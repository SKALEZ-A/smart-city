import rateLimit from 'express-rate-limit';
import RedisStore from 'rate-limit-redis';
import { getRedisClient } from '../config/redis';
import logger from '../utils/logger';

interface RateLimitConfig {
  windowMs: number;
  max: number;
  message: string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
  keyGenerator?: (req: any) => string;
  handler?: (req: any, res: any, next: any, options: any) => void;
}

// Standard API rate limiter
export const createApiLimiter = (config?: Partial<RateLimitConfig>) => {
  return rateLimit({
    windowMs: config?.windowMs || 15 * 60 * 1000, // 15 minutes
    max: config?.max || 1000, // 1000 requests per window
    message: {
      success: false,
      message: config?.message || 'Too many requests from this IP, please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((config?.windowMs || 15 * 60 * 1000) / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: config?.skipSuccessfulRequests || false,
    skipFailedRequests: config?.skipFailedRequests || false,
    keyGenerator: config?.keyGenerator || ((req) => {
      // Use user ID if authenticated, otherwise IP
      return req.user?.id || req.ip || req.connection.remoteAddress;
    }),
    handler: config?.handler || ((req, res, next, options) => {
      logger.warn('Rate limit exceeded:', {
        ip: req.ip,
        userId: req.user?.id,
        url: req.url,
        method: req.method,
        limit: options.max,
        windowMs: options.windowMs,
        timestamp: new Date().toISOString()
      });

      res.status(429).json(options.message);
    }),
    store: new RedisStore({
      sendCommand: (...args: any[]) => getRedisClient().call(...args),
    })
  });
};

// Strict limiter for sensitive operations
export const createStrictLimiter = (config?: Partial<RateLimitConfig>) => {
  return rateLimit({
    windowMs: config?.windowMs || 15 * 60 * 1000, // 15 minutes
    max: config?.max || 100, // 100 requests per window
    message: {
      success: false,
      message: config?.message || 'Too many sensitive operations, please try again later.',
      code: 'STRICT_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((config?.windowMs || 15 * 60 * 1000) / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
      sendCommand: (...args: any[]) => getRedisClient().call(...args),
    })
  });
};

// Authentication rate limiter (more restrictive)
export const createAuthLimiter = (config?: Partial<RateLimitConfig>) => {
  return rateLimit({
    windowMs: config?.windowMs || 15 * 60 * 1000, // 15 minutes
    max: config?.max || 5, // 5 login attempts per window
    message: {
      success: false,
      message: config?.message || 'Too many authentication attempts, please try again later.',
      code: 'AUTH_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((config?.windowMs || 15 * 60 * 1000) / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Don't count successful logins
    skipFailedRequests: false,
    keyGenerator: (req) => {
      // Use email + IP for auth attempts
      return `${req.body?.email || 'unknown'}_${req.ip}`;
    },
    store: new RedisStore({
      sendCommand: (...args: any[]) => getRedisClient().call(...args),
    })
  });
};

// File upload rate limiter
export const createUploadLimiter = (config?: Partial<RateLimitConfig>) => {
  return rateLimit({
    windowMs: config?.windowMs || 60 * 60 * 1000, // 1 hour
    max: config?.max || 10, // 10 uploads per hour
    message: {
      success: false,
      message: config?.message || 'Too many file uploads, please try again later.',
      code: 'UPLOAD_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((config?.windowMs || 60 * 60 * 1000) / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    store: new RedisStore({
      sendCommand: (...args: any[]) => getRedisClient().call(...args),
    })
  });
};

// API key rate limiter
export const createApiKeyLimiter = (config?: Partial<RateLimitConfig>) => {
  return rateLimit({
    windowMs: config?.windowMs || 60 * 1000, // 1 minute
    max: config?.max || 60, // 60 requests per minute per API key
    message: {
      success: false,
      message: config?.message || 'API rate limit exceeded for this key.',
      code: 'API_KEY_RATE_LIMIT_EXCEEDED',
      retryAfter: Math.ceil((config?.windowMs || 60 * 1000) / 1000)
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => {
      // Use API key as identifier
      return req.apiKey?.id || req.ip;
    },
    store: new RedisStore({
      sendCommand: (...args: any[]) => getRedisClient().call(...args),
    })
  });
};

// Dynamic rate limiter based on user role/tier
export const createDynamicLimiter = () => {
  return (req: any, res: any, next: any) => {
    const userRole = req.user?.role;
    const isAuthenticated = !!req.user;

    let config: Partial<RateLimitConfig>;

    switch (userRole) {
      case 'super_admin':
        config = { max: 10000, windowMs: 60 * 1000 }; // 10k per minute
        break;
      case 'admin':
        config = { max: 5000, windowMs: 60 * 1000 }; // 5k per minute
        break;
      case 'operator':
        config = { max: 2000, windowMs: 60 * 1000 }; // 2k per minute
        break;
      case 'citizen':
        config = { max: 1000, windowMs: 60 * 1000 }; // 1k per minute
        break;
      default:
        config = { max: 500, windowMs: 60 * 1000 }; // 500 per minute for anonymous
        break;
    }

    // Apply the appropriate limiter
    const limiter = createApiLimiter(config);
    limiter(req, res, next);
  };
};

// Burst rate limiter for handling traffic spikes
export const createBurstLimiter = () => {
  const shortTermLimiter = createApiLimiter({
    windowMs: 10 * 1000, // 10 seconds
    max: 50 // 50 requests per 10 seconds
  });

  const longTermLimiter = createApiLimiter({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5000 // 5000 requests per hour
  });

  return [shortTermLimiter, longTermLimiter];
};

// IP-based rate limiter for DDoS protection
export const createIPLimiter = (config?: Partial<RateLimitConfig>) => {
  return rateLimit({
    windowMs: config?.windowMs || 60 * 1000, // 1 minute
    max: config?.max || 100, // 100 requests per minute per IP
    message: {
      success: false,
      message: 'IP rate limit exceeded. Please try again later.',
      code: 'IP_RATE_LIMIT_EXCEEDED'
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => req.ip || req.connection.remoteAddress,
    handler: (req, res, next, options) => {
      logger.warn('IP rate limit exceeded (possible DDoS):', {
        ip: req.ip,
        url: req.url,
        method: req.method,
        userAgent: req.get('User-Agent'),
        timestamp: new Date().toISOString()
      });

      res.status(429).json(options.message);
    },
    store: new RedisStore({
      sendCommand: (...args: any[]) => getRedisClient().call(...args),
    })
  });
};

// Endpoint-specific rate limiters
export const endpointLimiters = {
  // Traffic data endpoints
  trafficData: createApiLimiter({ max: 2000, windowMs: 60 * 1000 }),

  // Prediction endpoints (resource intensive)
  predictions: createApiLimiter({ max: 100, windowMs: 60 * 1000 }),

  // Analytics endpoints
  analytics: createApiLimiter({ max: 500, windowMs: 60 * 1000 }),

  // Real-time endpoints (WebSocket fallbacks)
  realtime: createApiLimiter({ max: 10000, windowMs: 60 * 1000 }),

  // Admin endpoints
  admin: createStrictLimiter({ max: 1000, windowMs: 60 * 1000 }),

  // File upload endpoints
  uploads: createUploadLimiter({ max: 20, windowMs: 60 * 60 * 1000 }),

  // IoT device endpoints
  iot: createApiLimiter({ max: 5000, windowMs: 60 * 1000 })
};

// Rate limit monitoring
export const monitorRateLimits = async () => {
  try {
    const redis = getRedisClient();

    // Get rate limit keys
    const keys = await redis.keys('rl:*');

    for (const key of keys) {
      const hits = await redis.get(key);
      const ttl = await redis.ttl(key);

      // Log high usage
      if (parseInt(hits || '0') > 1000) {
        logger.warn('High rate limit usage detected:', {
          key,
          hits: parseInt(hits || '0'),
          ttl,
          timestamp: new Date().toISOString()
        });
      }
    }
  } catch (error) {
    logger.error('Rate limit monitoring error:', error);
  }
};

// Clean up expired rate limit entries
export const cleanupRateLimits = async () => {
  try {
    const redis = getRedisClient();
    const keys = await redis.keys('rl:*');

    let cleaned = 0;
    for (const key of keys) {
      const ttl = await redis.ttl(key);
      if (ttl === -2) { // Key doesn't exist
        cleaned++;
      }
    }

    if (cleaned > 0) {
      logger.info(`Cleaned up ${cleaned} expired rate limit entries`);
    }
  } catch (error) {
    logger.error('Rate limit cleanup error:', error);
  }
};

// Start monitoring interval
setInterval(monitorRateLimits, 5 * 60 * 1000); // Every 5 minutes
setInterval(cleanupRateLimits, 60 * 60 * 1000); // Every hour
