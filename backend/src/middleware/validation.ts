import { Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import logger from '../utils/logger';

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export const handleValidationErrors = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formattedErrors: ValidationError[] = errors.array().map(error => ({
      field: error.param,
      message: error.msg,
      value: error.value
    }));

    logger.warn('Validation errors:', {
      path: req.path,
      method: req.method,
      errors: formattedErrors
    });

    res.status(400).json({
      success: false,
      message: 'Validation failed',
      code: 'VALIDATION_ERROR',
      errors: formattedErrors
    });
    return;
  }

  next();
};

// Traffic Data Validation
export const validateTrafficData = [
  body('intersectionId')
    .notEmpty()
    .withMessage('Intersection ID is required')
    .isUUID()
    .withMessage('Invalid intersection ID format'),

  body('vehicleCount')
    .isInt({ min: 0 })
    .withMessage('Vehicle count must be a non-negative integer'),

  body('averageSpeed')
    .isFloat({ min: 0 })
    .withMessage('Average speed must be a non-negative number'),

  body('congestionLevel')
    .isIn(['low', 'medium', 'high', 'severe'])
    .withMessage('Congestion level must be low, medium, high, or severe'),

  body('travelTime')
    .isInt({ min: 0 })
    .withMessage('Travel time must be a non-negative integer'),

  body('weatherCondition')
    .optional()
    .isIn(['clear', 'rain', 'snow', 'fog', 'wind', 'storm'])
    .withMessage('Invalid weather condition'),

  body('temperature')
    .optional()
    .isFloat({ min: -50, max: 60 })
    .withMessage('Temperature must be between -50°C and 60°C'),

  body('humidity')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Humidity must be between 0% and 100%'),

  body('visibility')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Visibility must be a non-negative number'),

  body('laneData')
    .optional()
    .isArray()
    .withMessage('Lane data must be an array'),

  body('laneData.*.laneId')
    .optional()
    .notEmpty()
    .withMessage('Lane ID is required'),

  body('laneData.*.vehicleCount')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Lane vehicle count must be a non-negative integer'),

  body('laneData.*.averageSpeed')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Lane average speed must be a non-negative number'),

  body('laneData.*.occupancy')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Lane occupancy must be between 0% and 100%'),

  body('incidentDetected')
    .optional()
    .isBoolean()
    .withMessage('Incident detected must be a boolean'),

  body('incidentType')
    .optional()
    .isIn(['accident', 'construction', 'breakdown', 'emergency', 'congestion'])
    .withMessage('Invalid incident type'),

  handleValidationErrors
];

// Intersection Validation
export const validateIntersection = [
  body('name')
    .notEmpty()
    .withMessage('Intersection name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),

  body('location')
    .notEmpty()
    .withMessage('Location is required'),

  body('intersectionType')
    .optional()
    .isIn(['signalized', 'roundabout', 'stop_sign', 'yield', 'traffic_circle'])
    .withMessage('Invalid intersection type'),

  body('lanesCount')
    .optional()
    .isInt({ min: 1, max: 12 })
    .withMessage('Lanes count must be between 1 and 12'),

  body('trafficVolumeDaily')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Daily traffic volume must be a non-negative integer'),

  handleValidationErrors
];

// Incident Validation
export const validateIncident = [
  body('location')
    .notEmpty()
    .withMessage('Location is required'),

  body('incidentType')
    .isIn(['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'hazard', 'weather'])
    .withMessage('Invalid incident type'),

  body('severity')
    .isIn(['low', 'medium', 'high', 'critical'])
    .withMessage('Severity must be low, medium, high, or critical'),

  body('description')
    .notEmpty()
    .withMessage('Description is required')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Description must be between 10 and 1000 characters'),

  body('impactRadius')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Impact radius must be a non-negative number'),

  handleValidationErrors
];

// Route Optimization Validation
export const validateRouteOptimization = [
  body('origin')
    .notEmpty()
    .withMessage('Origin is required'),

  body('destination')
    .notEmpty()
    .withMessage('Destination is required'),

  body('departureTime')
    .optional()
    .isISO8601()
    .withMessage('Departure time must be a valid ISO 8601 date'),

  body('vehicleType')
    .optional()
    .isIn(['car', 'truck', 'bus', 'motorcycle', 'bicycle', 'pedestrian'])
    .withMessage('Invalid vehicle type'),

  body('preferences')
    .optional()
    .isObject()
    .withMessage('Preferences must be an object'),

  body('preferences.avoidHighways')
    .optional()
    .isBoolean()
    .withMessage('Avoid highways preference must be a boolean'),

  body('preferences.avoidTolls')
    .optional()
    .isBoolean()
    .withMessage('Avoid tolls preference must be a boolean'),

  body('preferences.prioritizeEco')
    .optional()
    .isBoolean()
    .withMessage('Eco priority preference must be a boolean'),

  handleValidationErrors
];

// Prediction Request Validation
export const validatePredictionRequest = [
  param('intersectionId')
    .isUUID()
    .withMessage('Invalid intersection ID format'),

  query('hours')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Hours must be between 1 and 168'),

  query('includeWeather')
    .optional()
    .isBoolean()
    .withMessage('Include weather must be a boolean'),

  query('includeEvents')
    .optional()
    .isBoolean()
    .withMessage('Include events must be a boolean'),

  handleValidationErrors
];

// Analytics Request Validation
export const validateAnalyticsRequest = [
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),

  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),

  query('intersectionId')
    .optional()
    .isUUID()
    .withMessage('Invalid intersection ID format'),

  query('metrics')
    .optional()
    .isArray()
    .withMessage('Metrics must be an array'),

  query('metrics.*')
    .optional()
    .isIn(['congestion', 'volume', 'speed', 'emissions', 'safety', 'efficiency'])
    .withMessage('Invalid metric type'),

  query('groupBy')
    .optional()
    .isIn(['hour', 'day', 'week', 'month'])
    .withMessage('Group by must be hour, day, week, or month'),

  handleValidationErrors
];

// IoT Device Validation
export const validateIoTDevice = [
  body('deviceId')
    .notEmpty()
    .withMessage('Device ID is required')
    .isLength({ min: 5, max: 50 })
    .withMessage('Device ID must be between 5 and 50 characters'),

  body('deviceType')
    .isIn(['traffic_sensor', 'air_quality', 'weather_station', 'camera', 'radar', 'induction_loop'])
    .withMessage('Invalid device type'),

  body('location')
    .notEmpty()
    .withMessage('Location is required'),

  body('intersectionId')
    .optional()
    .isUUID()
    .withMessage('Invalid intersection ID format'),

  body('configuration')
    .optional()
    .isObject()
    .withMessage('Configuration must be an object'),

  body('status')
    .optional()
    .isIn(['active', 'inactive', 'maintenance', 'error'])
    .withMessage('Invalid device status'),

  handleValidationErrors
];

// User Registration Validation
export const validateUserRegistration = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),

  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

  body('firstName')
    .notEmpty()
    .withMessage('First name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),

  body('lastName')
    .notEmpty()
    .withMessage('Last name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),

  body('role')
    .optional()
    .isIn(['citizen', 'operator', 'admin', 'super_admin'])
    .withMessage('Invalid role'),

  body('organization')
    .optional()
    .isLength({ min: 2, max: 100 })
    .withMessage('Organization name must be between 2 and 100 characters'),

  handleValidationErrors
];

// User Login Validation
export const validateUserLogin = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  handleValidationErrors
];

// Password Reset Validation
export const validatePasswordReset = [
  body('email')
    .isEmail()
    .withMessage('Valid email is required')
    .normalizeEmail(),

  handleValidationErrors
];

// Password Change Validation
export const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),

  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),

  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    }),

  handleValidationErrors
];

// UUID Parameter Validation
export const validateUUID = [
  param('id')
    .isUUID()
    .withMessage('Invalid ID format'),

  handleValidationErrors
];

// File Upload Validation
export const validateFileUpload = [
  body('fileType')
    .optional()
    .isIn(['image', 'video', 'document', 'data'])
    .withMessage('Invalid file type'),

  body('maxSize')
    .optional()
    .isInt({ min: 1024, max: 104857600 }) // 1KB to 100MB
    .withMessage('Max size must be between 1KB and 100MB'),

  handleValidationErrors
];

// API Key Validation
export const validateApiKey = [
  body('name')
    .notEmpty()
    .withMessage('API key name is required')
    .isLength({ min: 3, max: 50 })
    .withMessage('Name must be between 3 and 50 characters'),

  body('permissions')
    .isArray({ min: 1 })
    .withMessage('At least one permission is required'),

  body('permissions.*')
    .isIn(['read', 'write', 'admin'])
    .withMessage('Invalid permission type'),

  handleValidationErrors
];
