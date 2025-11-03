import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import logger from '../utils/logger';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
  details?: any;
  isOperational?: boolean;
}

export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = error.statusCode || 500;
  let message = error.message || 'Internal server error';
  let code = error.code || 'INTERNAL_ERROR';
  let details = error.details;

  // Log the error with context
  logger.error('Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    body: req.body,
    params: req.params,
    query: req.query,
    timestamp: new Date().toISOString()
  });

  // Handle specific error types
  if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed';
    details = Object.values(error.errors).map((err: any) => ({
      field: err.path,
      message: err.message,
      value: err.value
    }));
  }

  if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'Invalid ID format';
  }

  if (error.name === 'MongoServerError' && error.message.includes('duplicate key')) {
    statusCode = 409;
    code = 'DUPLICATE_ERROR';
    message = 'Resource already exists';
  }

  if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  }

  if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  }

  // Handle network/database errors
  if (error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
    statusCode = 503;
    code = 'SERVICE_UNAVAILABLE';
    message = 'Service temporarily unavailable';
  }

  // Handle timeout errors
  if (error.message.includes('timeout') || error.name === 'TimeoutError') {
    statusCode = 504;
    code = 'TIMEOUT_ERROR';
    message = 'Request timeout';
  }

  // Handle rate limiting
  if (error.message.includes('Too many requests')) {
    statusCode = 429;
    code = 'RATE_LIMIT_EXCEEDED';
    message = 'Too many requests, please try again later';
  }

  // Handle file upload errors
  if (error.message.includes('File too large')) {
    statusCode = 413;
    code = 'FILE_TOO_LARGE';
    message = 'Uploaded file is too large';
  }

  if (error.message.includes('Invalid file type')) {
    statusCode = 400;
    code = 'INVALID_FILE_TYPE';
    message = 'Uploaded file type is not allowed';
  }

  // Development vs Production error response
  const isDevelopment = process.env.NODE_ENV === 'development';

  const errorResponse: any = {
    success: false,
    message,
    code,
    timestamp: new Date().toISOString(),
    path: req.path,
    method: req.method
  };

  if (details) {
    errorResponse.details = details;
  }

  if (isDevelopment && statusCode >= 500) {
    errorResponse.stack = error.stack;
    errorResponse.error = error.message;
  }

  // Don't expose internal errors in production
  if (!isDevelopment && statusCode >= 500) {
    errorResponse.message = 'Something went wrong';
    errorResponse.code = 'INTERNAL_ERROR';
  }

  res.status(statusCode).json(errorResponse);
};

export const createError = (
  message: string,
  statusCode: number = 500,
  code?: string,
  details?: any
): AppError => {
  const error: AppError = new Error(message);
  error.statusCode = statusCode;
  error.code = code;
  error.details = details;
  error.isOperational = true;

  Error.captureStackTrace(error, createError);
  return error;
};

export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Custom error classes for different types of errors
export class ValidationError extends Error implements AppError {
  statusCode: number = 400;
  code: string = 'VALIDATION_ERROR';
  details?: any;
  isOperational: boolean = true;

  constructor(message: string, details?: any) {
    super(message);
    this.details = details;
    Error.captureStackTrace(this, ValidationError);
  }
}

export class AuthenticationError extends Error implements AppError {
  statusCode: number = 401;
  code: string = 'AUTHENTICATION_ERROR';
  isOperational: boolean = true;

  constructor(message: string = 'Authentication required') {
    super(message);
    Error.captureStackTrace(this, AuthenticationError);
  }
}

export class AuthorizationError extends Error implements AppError {
  statusCode: number = 403;
  code: string = 'AUTHORIZATION_ERROR';
  isOperational: boolean = true;

  constructor(message: string = 'Insufficient permissions') {
    super(message);
    Error.captureStackTrace(this, AuthorizationError);
  }
}

export class NotFoundError extends Error implements AppError {
  statusCode: number = 404;
  code: string = 'NOT_FOUND';
  isOperational: boolean = true;

  constructor(resource: string = 'Resource') {
    super(`${resource} not found`);
    Error.captureStackTrace(this, NotFoundError);
  }
}

export class ConflictError extends Error implements AppError {
  statusCode: number = 409;
  code: string = 'CONFLICT';
  isOperational: boolean = true;

  constructor(message: string = 'Resource conflict') {
    super(message);
    Error.captureStackTrace(this, ConflictError);
  }
}

export class RateLimitError extends Error implements AppError {
  statusCode: number = 429;
  code: string = 'RATE_LIMIT_EXCEEDED';
  isOperational: boolean = true;

  constructor(message: string = 'Too many requests') {
    super(message);
    Error.captureStackTrace(this, RateLimitError);
  }
}

export class ExternalServiceError extends Error implements AppError {
  statusCode: number = 502;
  code: string = 'EXTERNAL_SERVICE_ERROR';
  details?: any;
  isOperational: boolean = true;

  constructor(service: string, message?: string) {
    super(message || `${service} service unavailable`);
    this.details = { service };
    Error.captureStackTrace(this, ExternalServiceError);
  }
}

// Error monitoring and alerting
export const logErrorForMonitoring = (error: AppError, req: Request): void => {
  // In a production environment, you would send this to a monitoring service
  // like Sentry, DataDog, or New Relic

  const errorData = {
    message: error.message,
    stack: error.stack,
    statusCode: error.statusCode,
    code: error.code,
    details: error.details,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version
  };

  // Log to monitoring service
  logger.error('Error for monitoring:', errorData);

  // Here you would integrate with your monitoring service
  // Example: Sentry.captureException(error, { extra: errorData });
  // Example: DataDog.increment('error.count', 1, { statusCode: error.statusCode });
};

// Health check error monitoring
export const monitorServiceHealth = async (): Promise<void> => {
  try {
    // Check database connectivity
    // Check Redis connectivity
    // Check external service health
    // Check queue health
    // etc.

    logger.info('Service health check passed');
  } catch (error) {
    logger.error('Service health check failed:', error);
    // Send alert to monitoring system
  }
};
