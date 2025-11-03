import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { createServer } from 'http';
import { Server } from 'socket.io';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { connectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import { initializeKafka } from './config/kafka';
import { initializeAI } from './ai/engine';
import { initializeIoT } from './iot/manager';
import { setupRealtime } from './realtime/socket';
import { errorHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { authMiddleware } from './middleware/auth';
import { trafficRoutes } from './routes/traffic';
import { predictionRoutes } from './routes/predictions';
import { incidentRoutes } from './routes/incidents';
import { analyticsRoutes } from './routes/analytics';
import { routingRoutes } from './routes/routing';
import { iotRoutes } from './routes/iot';
import { adminRoutes } from './routes/admin';
import { healthRoutes } from './routes/health';
import logger from './utils/logger';

const app = express();
const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

// Swagger configuration
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Smart City Traffic Optimizer API',
      version: '1.0.0',
      description: 'AI-Powered Traffic Optimization Platform API',
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:3000',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [{
      bearerAuth: [],
    }],
  },
  apis: ['./src/routes/*.ts'],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// API rate limiting for sensitive endpoints
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many API requests, please try again later.',
});
app.use('/api/admin/', strictLimiter);

// Logging
app.use(requestLogger);

// Health check (no auth required)
app.use('/api/health', healthRoutes);

// Swagger documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// API routes with authentication
app.use('/api/traffic', authMiddleware, trafficRoutes);
app.use('/api/predictions', authMiddleware, predictionRoutes);
app.use('/api/incidents', authMiddleware, incidentRoutes);
app.use('/api/analytics', authMiddleware, analyticsRoutes);
app.use('/api/routing', authMiddleware, routingRoutes);
app.use('/api/iot', authMiddleware, iotRoutes);
app.use('/api/admin', authMiddleware, adminRoutes);

// WebSocket setup
setupRealtime(io);

// Error handling
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
    path: req.originalUrl
  });
});

const PORT = process.env.PORT || 3000;

// Initialize all services
async function initializeServices() {
  try {
    logger.info('Initializing Smart City Traffic Optimizer...');

    // Connect to databases
    await connectDatabase();
    await connectRedis();

    // Initialize message queue
    await initializeKafka();

    // Initialize AI engine
    await initializeAI();

    // Initialize IoT manager
    await initializeIoT();

    // Start server
    server.listen(PORT, () => {
      logger.info(`🚀 Smart City Traffic Optimizer API running on port ${PORT}`);
      logger.info(`📚 API Documentation available at http://localhost:${PORT}/api-docs`);
      logger.info(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    });

  } catch (error) {
    logger.error('Failed to initialize services:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  server.close(() => {
    logger.info('Server closed');
    process.exit(0);
  });
});

// Start the application
initializeServices().catch((error) => {
  logger.error('Application startup failed:', error);
  process.exit(1);
});

export default app;
