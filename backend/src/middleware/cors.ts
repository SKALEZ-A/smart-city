import cors, { CorsOptions } from 'cors';
import logger from '../utils/logger';

// Allowed origins for different environments
const allowedOrigins = {
  development: [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:3001',
    'http://localhost:8080',
    'http://localhost:8081',
    'http://localhost:5173', // Vite dev server
    'http://localhost:4173', // Vite preview
    'exp://localhost:8081', // Expo dev client
    'http://192.168.1.*', // Local network
    'http://10.0.0.*', // Local network
  ],
  staging: [
    process.env.FRONTEND_URL || 'https://staging.smartcitytraffic.com',
    process.env.MOBILE_URL || 'https://staging-api.smartcitytraffic.com',
    'https://smart-city-traffic-staging.herokuapp.com',
    'https://smart-city-traffic-staging.vercel.app',
  ],
  production: [
    process.env.FRONTEND_URL || 'https://smartcitytraffic.com',
    process.env.MOBILE_URL || 'https://api.smartcitytraffic.com',
    'https://smart-city-traffic-prod.herokuapp.com',
    'https://smart-city-traffic-prod.vercel.app',
    'https://*.smartcitytraffic.com', // Subdomains
  ]
};

// CORS options based on environment
const getCorsOptions = (): CorsOptions => {
  const environment = process.env.NODE_ENV || 'development';
  const origins = allowedOrigins[environment as keyof typeof allowedOrigins] || allowedOrigins.development;

  return {
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) {
        callback(null, true);
        return;
      }

      // Check if origin is allowed
      const isAllowed = origins.some(allowedOrigin => {
        if (allowedOrigin.includes('*')) {
          // Handle wildcard patterns
          const pattern = allowedOrigin.replace(/\*/g, '.*');
          return new RegExp(`^${pattern}$`).test(origin);
        }
        return allowedOrigin === origin;
      });

      if (isAllowed) {
        callback(null, true);
      } else {
        logger.warn('CORS: Origin not allowed:', { origin, environment });
        callback(new Error('Not allowed by CORS'), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-API-Key',
      'X-Correlation-ID',
      'X-Request-ID',
      'Accept-Encoding',
      'Accept-Language',
      'Cache-Control',
      'If-Modified-Since',
      'If-None-Match'
    ],
    exposedHeaders: [
      'X-Correlation-ID',
      'X-Rate-Limit-Limit',
      'X-Rate-Limit-Remaining',
      'X-Rate-Limit-Reset',
      'Content-Length',
      'Content-Type',
      'ETag',
      'Last-Modified'
    ],
    maxAge: 86400, // 24 hours
    preflightContinue: false,
    optionsSuccessStatus: 204
  };
};

// Strict CORS for sensitive endpoints
export const strictCors = cors({
  ...getCorsOptions(),
  origin: (origin, callback) => {
    // Only allow specific trusted origins for sensitive endpoints
    const trustedOrigins = [
      process.env.ADMIN_URL || 'https://admin.smartcitytraffic.com',
      'https://admin.smartcitytraffic.com'
    ];

    if (!origin) {
      callback(null, true);
      return;
    }

    if (trustedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      logger.warn('Strict CORS: Origin not allowed for sensitive endpoint:', { origin });
      callback(new Error('Not allowed by CORS'), false);
    }
  }
});

// API CORS for REST endpoints
export const apiCors = cors(getCorsOptions());

// WebSocket CORS
export const websocketCors = cors({
  ...getCorsOptions(),
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: [
    'Authorization',
    'X-API-Key',
    'X-Correlation-ID',
    'Sec-WebSocket-Key',
    'Sec-WebSocket-Version',
    'Sec-WebSocket-Protocol'
  ]
});

// Mobile app CORS
export const mobileCors = cors({
  ...getCorsOptions(),
  origin: (origin, callback) => {
    // Allow mobile app origins
    const mobileOrigins = [
      'exp://*', // Expo development
      'http://localhost:8081', // Expo web
      'https://*.smartcitytraffic.com',
      'smartcitytraffic://*' // Custom URL scheme
    ];

    if (!origin) {
      callback(null, true);
      return;
    }

    const isAllowed = mobileOrigins.some(allowedOrigin => {
      if (allowedOrigin.includes('*')) {
        const pattern = allowedOrigin.replace(/\*/g, '.*');
        return new RegExp(`^${pattern}$`).test(origin);
      }
      return allowedOrigin === origin;
    });

    if (isAllowed) {
      callback(null, true);
    } else {
      logger.warn('Mobile CORS: Origin not allowed:', { origin });
      callback(new Error('Not allowed by CORS'), false);
    }
  }
});

// CORS error handler
export const corsErrorHandler = (error: any, req: any, res: any, next: any) => {
  if (error && error.message === 'Not allowed by CORS') {
    logger.warn('CORS policy violation:', {
      origin: req.headers.origin,
      method: req.method,
      url: req.url,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString()
    });

    return res.status(403).json({
      success: false,
      message: 'CORS policy violation',
      code: 'CORS_FORBIDDEN',
      details: {
        origin: req.headers.origin,
        allowedOrigins: getCorsOptions().origin
      }
    });
  }

  next(error);
};

// CORS monitoring
export const corsLogger = (req: any, res: any, next: any) => {
  const originalOrigin = req.headers.origin;

  res.on('finish', () => {
    if (originalOrigin) {
      logger.info('CORS request processed:', {
        origin: originalOrigin,
        method: req.method,
        url: req.url,
        statusCode: res.statusCode,
        allowed: res.statusCode !== 403,
        timestamp: new Date().toISOString()
      });
    }
  });

  next();
};

// Dynamic CORS based on request characteristics
export const dynamicCors = (req: any, res: any, next: any) => {
  const userAgent = req.headers['user-agent'] || '';
  const origin = req.headers.origin;

  // Mobile app requests
  if (userAgent.includes('Expo') || userAgent.includes('React Native')) {
    return mobileCors(req, res, next);
  }

  // Admin panel requests
  if (req.url.startsWith('/api/admin') || req.url.startsWith('/admin')) {
    return strictCors(req, res, next);
  }

  // WebSocket upgrade requests
  if (req.headers.upgrade === 'websocket') {
    return websocketCors(req, res, next);
  }

  // Default API CORS
  return apiCors(req, res, next);
};

// CORS preflight handler
export const handlePreflight = (req: any, res: any, next: any) => {
  if (req.method === 'OPTIONS') {
    logger.info('CORS preflight request:', {
      origin: req.headers.origin,
      requestedMethod: req.headers['access-control-request-method'],
      requestedHeaders: req.headers['access-control-request-headers'],
      timestamp: new Date().toISOString()
    });
  }

  next();
};
