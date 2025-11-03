import validator from 'validator';
import { isValid, parseISO, isAfter, isBefore } from 'date-fns';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  sanitizedValue?: any;
}

export interface ValidationOptions {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  customValidator?: (value: any) => boolean;
  customMessage?: string;
  sanitize?: boolean;
}

// String validation utilities
export const validateEmail = (email: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!email || email.trim() === '')) {
    errors.push('Email is required');
  }

  if (email && !validator.isEmail(email, { allow_display_name: false })) {
    errors.push('Invalid email format');
  }

  if (options.minLength && email && email.length < options.minLength) {
    errors.push(`Email must be at least ${options.minLength} characters long`);
  }

  if (options.maxLength && email && email.length > options.maxLength) {
    errors.push(`Email must not exceed ${options.maxLength} characters`);
  }

  if (options.customValidator && email && !options.customValidator(email)) {
    errors.push(options.customMessage || 'Email validation failed');
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: options.sanitize && email ? validator.normalizeEmail(email) : email
  };
};

export const validatePassword = (password: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!password || password.trim() === '')) {
    errors.push('Password is required');
  }

  if (password) {
    if (options.minLength && password.length < options.minLength) {
      errors.push(`Password must be at least ${options.minLength} characters long`);
    }

    if (options.maxLength && password.length > options.maxLength) {
      errors.push(`Password must not exceed ${options.maxLength} characters`);
    }

    // Check for complexity requirements
    if (!/(?=.*[a-z])/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/(?=.*[A-Z])/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/(?=.*\d)/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/(?=.*[@$!%*?&])/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    if (options.pattern && !options.pattern.test(password)) {
      errors.push('Password does not match required pattern');
    }
  }

  if (options.customValidator && password && !options.customValidator(password)) {
    errors.push(options.customMessage || 'Password validation failed');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validatePhoneNumber = (phone: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!phone || phone.trim() === '')) {
    errors.push('Phone number is required');
  }

  if (phone) {
    // Remove all non-digit characters for validation
    const cleanPhone = phone.replace(/\D/g, '');

    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      errors.push('Phone number must be between 10 and 15 digits');
    }

    // Basic phone number pattern
    if (!/^\+?[\d\s\-\(\)]+$/.test(phone)) {
      errors.push('Invalid phone number format');
    }

    if (options.customValidator && !options.customValidator(phone)) {
      errors.push(options.customMessage || 'Phone number validation failed');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: options.sanitize && phone ? phone.replace(/\D/g, '') : phone
  };
};

export const validateURL = (url: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!url || url.trim() === '')) {
    errors.push('URL is required');
  }

  if (url && !validator.isURL(url, {
    protocols: ['http', 'https', 'ftp'],
    require_protocol: true
  })) {
    errors.push('Invalid URL format');
  }

  if (options.customValidator && url && !options.customValidator(url)) {
    errors.push(options.customMessage || 'URL validation failed');
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: options.sanitize && url ? validator.escape(url) : url
  };
};

export const validateString = (value: string, fieldName: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!value || value.trim() === '')) {
    errors.push(`${fieldName} is required`);
  }

  if (value) {
    if (options.minLength && value.length < options.minLength) {
      errors.push(`${fieldName} must be at least ${options.minLength} characters long`);
    }

    if (options.maxLength && value.length > options.maxLength) {
      errors.push(`${fieldName} must not exceed ${options.maxLength} characters`);
    }

    if (options.pattern && !options.pattern.test(value)) {
      errors.push(`${fieldName} does not match required pattern`);
    }

    if (options.customValidator && !options.customValidator(value)) {
      errors.push(options.customMessage || `${fieldName} validation failed`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: options.sanitize && value ? validator.escape(value.trim()) : value?.trim()
  };
};

// Number validation utilities
export const validateNumber = (value: any, fieldName: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (value === undefined || value === null || isNaN(value))) {
    errors.push(`${fieldName} is required and must be a number`);
  }

  const numValue = Number(value);

  if (value !== undefined && value !== null && isNaN(numValue)) {
    errors.push(`${fieldName} must be a valid number`);
  }

  if (!isNaN(numValue)) {
    if (options.min !== undefined && numValue < options.min) {
      errors.push(`${fieldName} must be at least ${options.min}`);
    }

    if (options.max !== undefined && numValue > options.max) {
      errors.push(`${fieldName} must not exceed ${options.max}`);
    }

    if (options.customValidator && !options.customValidator(numValue)) {
      errors.push(options.customMessage || `${fieldName} validation failed`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: numValue
  };
};

export const validateInteger = (value: any, fieldName: string, options: ValidationOptions = {}): ValidationResult => {
  const numResult = validateNumber(value, fieldName, options);

  if (numResult.isValid && value !== undefined && value !== null) {
    const numValue = Number(value);
    if (!Number.isInteger(numValue)) {
      return {
        isValid: false,
        errors: [`${fieldName} must be an integer`],
        sanitizedValue: Math.round(numValue)
      };
    }
  }

  return numResult;
};

// Date validation utilities
export const validateDate = (date: any, fieldName: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!date)) {
    errors.push(`${fieldName} is required`);
  }

  let parsedDate: Date | undefined;

  if (date) {
    if (typeof date === 'string') {
      parsedDate = parseISO(date);
      if (!isValid(parsedDate)) {
        errors.push(`${fieldName} must be a valid date`);
      }
    } else if (date instanceof Date) {
      parsedDate = date;
      if (!isValid(parsedDate)) {
        errors.push(`${fieldName} must be a valid date`);
      }
    } else {
      errors.push(`${fieldName} must be a valid date string or Date object`);
    }

    if (parsedDate && options.customValidator && !options.customValidator(parsedDate)) {
      errors.push(options.customMessage || `${fieldName} validation failed`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: parsedDate
  };
};

export const validateDateRange = (
  startDate: any,
  endDate: any,
  fieldName: string = 'Date range'
): ValidationResult => {
  const errors: string[] = [];

  const startResult = validateDate(startDate, 'Start date');
  const endResult = validateDate(endDate, 'End date');

  errors.push(...startResult.errors, ...endResult.errors);

  if (startResult.isValid && endResult.isValid && startResult.sanitizedValue && endResult.sanitizedValue) {
    if (!isBefore(startResult.sanitizedValue, endResult.sanitizedValue)) {
      errors.push('Start date must be before end date');
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

// Array validation utilities
export const validateArray = (array: any, fieldName: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!array || !Array.isArray(array))) {
    errors.push(`${fieldName} is required and must be an array`);
  }

  if (array) {
    if (!Array.isArray(array)) {
      errors.push(`${fieldName} must be an array`);
    } else {
      if (options.min !== undefined && array.length < options.min) {
        errors.push(`${fieldName} must contain at least ${options.min} items`);
      }

      if (options.max !== undefined && array.length > options.max) {
        errors.push(`${fieldName} must not contain more than ${options.max} items`);
      }

      if (options.customValidator && !options.customValidator(array)) {
        errors.push(options.customMessage || `${fieldName} validation failed`);
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: array
  };
};

// Object validation utilities
export const validateObject = (obj: any, fieldName: string, options: ValidationOptions = {}): ValidationResult => {
  const errors: string[] = [];

  if (options.required && (!obj || typeof obj !== 'object' || Array.isArray(obj))) {
    errors.push(`${fieldName} is required and must be an object`);
  }

  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    if (options.customValidator && !options.customValidator(obj)) {
      errors.push(options.customMessage || `${fieldName} validation failed`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: obj
  };
};

// Coordinate validation
export const validateCoordinates = (lat: number, lng: number): ValidationResult => {
  const errors: string[] = [];

  if (typeof lat !== 'number' || lat < -90 || lat > 90) {
    errors.push('Latitude must be a number between -90 and 90');
  }

  if (typeof lng !== 'number' || lng < -180 || lng > 180) {
    errors.push('Longitude must be a number between -180 and 180');
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: { latitude: lat, longitude: lng }
  };
};

// UUID validation
export const validateUUID = (uuid: string, fieldName: string = 'UUID'): ValidationResult => {
  const errors: string[] = [];

  if (!uuid || typeof uuid !== 'string') {
    errors.push(`${fieldName} is required`);
  }

  if (uuid && !validator.isUUID(uuid)) {
    errors.push(`${fieldName} must be a valid UUID`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: uuid
  };
};

// File validation
export const validateFile = (file: any, allowedTypes: string[], maxSize: number): ValidationResult => {
  const errors: string[] = [];

  if (!file) {
    errors.push('File is required');
    return { isValid: false, errors };
  }

  // Check file type
  if (allowedTypes && allowedTypes.length > 0) {
    const fileType = file.mimetype || file.type;
    if (!allowedTypes.includes(fileType)) {
      errors.push(`File type ${fileType} is not allowed. Allowed types: ${allowedTypes.join(', ')}`);
    }
  }

  // Check file size
  if (maxSize && file.size > maxSize) {
    errors.push(`File size ${file.size} bytes exceeds maximum allowed size of ${maxSize} bytes`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: file
  };
};

// Complex object validation
export const validateTrafficData = (data: any): ValidationResult => {
  const errors: string[] = [];

  // Validate required fields
  const requiredFields = ['intersectionId', 'vehicleCount', 'averageSpeed', 'congestionLevel'];
  for (const field of requiredFields) {
    if (!data[field]) {
      errors.push(`${field} is required`);
    }
  }

  // Validate data types and ranges
  if (data.vehicleCount !== undefined) {
    const result = validateInteger(data.vehicleCount, 'Vehicle count', { min: 0, max: 10000 });
    if (!result.isValid) errors.push(...result.errors);
  }

  if (data.averageSpeed !== undefined) {
    const result = validateNumber(data.averageSpeed, 'Average speed', { min: 0, max: 200 });
    if (!result.isValid) errors.push(...result.errors);
  }

  if (data.congestionLevel && !['low', 'medium', 'high', 'severe'].includes(data.congestionLevel)) {
    errors.push('Congestion level must be low, medium, high, or severe');
  }

  if (data.temperature !== undefined) {
    const result = validateNumber(data.temperature, 'Temperature', { min: -50, max: 60 });
    if (!result.isValid) errors.push(...result.errors);
  }

  if (data.humidity !== undefined) {
    const result = validateNumber(data.humidity, 'Humidity', { min: 0, max: 100 });
    if (!result.isValid) errors.push(...result.errors);
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: data
  };
};

export const validateIncidentData = (data: any): ValidationResult => {
  const errors: string[] = [];

  // Validate required fields
  const requiredFields = ['title', 'description', 'incidentType', 'severity', 'location'];
  for (const field of requiredFields) {
    if (!data[field]) {
      errors.push(`${field} is required`);
    }
  }

  // Validate incident type
  if (data.incidentType && !['accident', 'construction', 'breakdown', 'emergency', 'congestion', 'hazard', 'weather', 'utility', 'event'].includes(data.incidentType)) {
    errors.push('Invalid incident type');
  }

  // Validate severity
  if (data.severity && !['low', 'medium', 'high', 'critical'].includes(data.severity)) {
    errors.push('Severity must be low, medium, high, or critical');
  }

  // Validate location
  if (data.location) {
    if (data.location.coordinates) {
      const coordResult = validateCoordinates(data.location.coordinates[1], data.location.coordinates[0]);
      if (!coordResult.isValid) {
        errors.push('Invalid location coordinates');
      }
    }

    if (!data.location.address) {
      errors.push('Location address is required');
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: data
  };
};

// Batch validation
export const validateBatch = (items: any[], validator: (item: any) => ValidationResult): ValidationResult => {
  const errors: string[] = [];
  const validItems: any[] = [];

  items.forEach((item, index) => {
    const result = validator(item);
    if (!result.isValid) {
      errors.push(`Item ${index}: ${result.errors.join(', ')}`);
    } else {
      validItems.push(result.sanitizedValue || item);
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
    sanitizedValue: validItems
  };
};

// Sanitization utilities
export const sanitizeHtml = (html: string): string => {
  return validator.escape(html);
};

export const sanitizeSql = (input: string): string => {
  // Basic SQL injection prevention
  return input.replace(/['";\\]/g, '');
};

export const sanitizeFilename = (filename: string): string => {
  // Remove potentially dangerous characters from filenames
  return filename.replace(/[^a-zA-Z0-9._-]/g, '_');
};

// Utility functions
export const isEmpty = (value: any): boolean => {
  if (value == null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
};

export const isNotEmpty = (value: any): boolean => !isEmpty(value);
