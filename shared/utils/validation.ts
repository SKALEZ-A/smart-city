/**
 * Validation utilities for the Smart City Traffic Optimizer
 */

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface ValidationRule<T = any> {
  field: keyof T;
  rule: (value: any, data?: T) => boolean;
  message: string;
  severity: 'error' | 'warning';
}

/**
 * Traffic Data Validation
 */
export class TrafficDataValidator {
  static validateCoordinates(lat: number, lng: number): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!this.isValidLatitude(lat)) {
      errors.push('Latitude must be between -90 and 90 degrees');
    }

    if (!this.isValidLongitude(lng)) {
      errors.push('Longitude must be between -180 and 180 degrees');
    }

    if (Math.abs(lat) > 85) {
      warnings.push('Latitude is near the poles, which may cause mapping issues');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateSpeed(speed: number, unit: 'km/h' | 'mph' = 'km/h'): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const maxSpeed = unit === 'km/h' ? 200 : 125; // Reasonable maximum speeds
    const minSpeed = 0;

    if (typeof speed !== 'number' || isNaN(speed)) {
      errors.push('Speed must be a valid number');
    } else {
      if (speed < minSpeed) {
        errors.push('Speed cannot be negative');
      }

      if (speed > maxSpeed) {
        warnings.push(`Speed of ${speed} ${unit} seems unusually high`);
      }

      if (speed > maxSpeed * 1.5) {
        errors.push(`Speed of ${speed} ${unit} is unreasonably high`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateCongestion(congestion: number): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof congestion !== 'number' || isNaN(congestion)) {
      errors.push('Congestion must be a valid number');
    } else {
      if (congestion < 0) {
        errors.push('Congestion cannot be negative');
      }

      if (congestion > 100) {
        errors.push('Congestion cannot exceed 100%');
      }

      if (congestion > 90) {
        warnings.push('Extremely high congestion detected');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateVolume(volume: number): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof volume !== 'number' || isNaN(volume)) {
      errors.push('Traffic volume must be a valid number');
    } else {
      if (volume < 0) {
        errors.push('Traffic volume cannot be negative');
      }

      // Reasonable limits for traffic volume (vehicles per hour)
      if (volume > 10000) {
        warnings.push('Traffic volume seems unusually high');
      }

      if (volume > 50000) {
        errors.push('Traffic volume is unreasonably high');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateTrafficData(data: {
    timestamp?: any;
    zone?: string;
    speed?: number;
    congestion?: number;
    volume?: number;
    coordinates?: { lat: number; lng: number };
  }): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Required fields
    if (!data.timestamp) {
      errors.push('Timestamp is required');
    } else if (!(data.timestamp instanceof Date) && isNaN(new Date(data.timestamp).getTime())) {
      errors.push('Timestamp must be a valid date');
    }

    if (!data.zone || typeof data.zone !== 'string' || data.zone.trim().length === 0) {
      errors.push('Zone is required and must be a non-empty string');
    }

    // Validate coordinates
    if (data.coordinates) {
      const coordValidation = this.validateCoordinates(
        data.coordinates.lat,
        data.coordinates.lng
      );
      errors.push(...coordValidation.errors);
      warnings.push(...coordValidation.warnings);
    } else {
      warnings.push('Coordinates are recommended for accurate location data');
    }

    // Validate speed
    if (data.speed !== undefined) {
      const speedValidation = this.validateSpeed(data.speed);
      errors.push(...speedValidation.errors);
      warnings.push(...speedValidation.warnings);
    }

    // Validate congestion
    if (data.congestion !== undefined) {
      const congestionValidation = this.validateCongestion(data.congestion);
      errors.push(...congestionValidation.errors);
      warnings.push(...congestionValidation.warnings);
    }

    // Validate volume
    if (data.volume !== undefined) {
      const volumeValidation = this.validateVolume(data.volume);
      errors.push(...volumeValidation.errors);
      warnings.push(...volumeValidation.warnings);
    }

    // Cross-field validations
    if (data.speed !== undefined && data.congestion !== undefined) {
      const expectedSpeed = Math.max(5, 60 - (data.congestion * 0.5));
      const speedDeviation = Math.abs(data.speed - expectedSpeed) / expectedSpeed;

      if (speedDeviation > 0.8) {
        warnings.push('Speed and congestion levels seem inconsistent');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  private static isValidLatitude(lat: number): boolean {
    return typeof lat === 'number' && lat >= -90 && lat <= 90 && !isNaN(lat);
  }

  private static isValidLongitude(lng: number): boolean {
    return typeof lng === 'number' && lng >= -180 && lng <= 180 && !isNaN(lng);
  }
}

/**
 * Incident Validation
 */
export class IncidentValidator {
  static validateIncidentType(type: string): ValidationResult {
    const validTypes = [
      'accident',
      'construction',
      'hazard',
      'congestion',
      'weather',
      'maintenance',
      'emergency',
      'other',
    ];

    const errors: string[] = [];
    const warnings: string[] = [];

    if (!type || typeof type !== 'string') {
      errors.push('Incident type is required and must be a string');
    } else if (!validTypes.includes(type.toLowerCase())) {
      errors.push(`Invalid incident type. Must be one of: ${validTypes.join(', ')}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateSeverity(severity: string): ValidationResult {
    const validSeverities = ['low', 'medium', 'high', 'critical'];

    const errors: string[] = [];
    const warnings: string[] = [];

    if (!severity || typeof severity !== 'string') {
      errors.push('Severity is required and must be a string');
    } else if (!validSeverities.includes(severity.toLowerCase())) {
      errors.push(`Invalid severity. Must be one of: ${validSeverities.join(', ')}`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateIncidentData(data: {
    type?: string;
    severity?: string;
    location?: string;
    description?: string;
    coordinates?: { lat: number; lng: number };
    reportedAt?: any;
    affectedRoutes?: string[];
  }): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate type
    if (data.type) {
      const typeValidation = this.validateIncidentType(data.type);
      errors.push(...typeValidation.errors);
      warnings.push(...typeValidation.warnings);
    } else {
      errors.push('Incident type is required');
    }

    // Validate severity
    if (data.severity) {
      const severityValidation = this.validateSeverity(data.severity);
      errors.push(...severityValidation.errors);
      warnings.push(...severityValidation.warnings);
    } else {
      errors.push('Incident severity is required');
    }

    // Validate location
    if (!data.location || typeof data.location !== 'string' || data.location.trim().length === 0) {
      errors.push('Incident location is required');
    } else if (data.location.length < 5) {
      warnings.push('Location description seems too brief');
    }

    // Validate description
    if (!data.description || typeof data.description !== 'string' || data.description.trim().length === 0) {
      errors.push('Incident description is required');
    } else if (data.description.length < 10) {
      warnings.push('Description seems too brief for proper incident reporting');
    }

    // Validate coordinates
    if (data.coordinates) {
      const coordValidation = TrafficDataValidator.validateCoordinates(
        data.coordinates.lat,
        data.coordinates.lng
      );
      errors.push(...coordValidation.errors);
      warnings.push(...coordValidation.warnings);
    } else {
      warnings.push('Coordinates are recommended for accurate incident location');
    }

    // Validate timestamp
    if (data.reportedAt) {
      if (!(data.reportedAt instanceof Date) && isNaN(new Date(data.reportedAt).getTime())) {
        errors.push('Reported timestamp must be a valid date');
      } else {
        const reportTime = new Date(data.reportedAt);
        const now = new Date();
        const timeDiff = now.getTime() - reportTime.getTime();

        if (timeDiff < 0) {
          errors.push('Reported time cannot be in the future');
        }

        if (timeDiff > 24 * 60 * 60 * 1000) { // 24 hours
          warnings.push('Incident report is more than 24 hours old');
        }
      }
    }

    // Validate affected routes
    if (data.affectedRoutes && Array.isArray(data.affectedRoutes)) {
      data.affectedRoutes.forEach((route, index) => {
        if (typeof route !== 'string' || route.trim().length === 0) {
          errors.push(`Affected route at index ${index} must be a non-empty string`);
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

/**
 * User Input Validation
 */
export class UserInputValidator {
  static validateEmail(email: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!email || typeof email !== 'string') {
      errors.push('Email is required');
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email.trim())) {
        errors.push('Invalid email format');
      }

      if (email.length > 254) {
        errors.push('Email address is too long');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validatePassword(password: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!password || typeof password !== 'string') {
      errors.push('Password is required');
    } else {
      if (password.length < 8) {
        errors.push('Password must be at least 8 characters long');
      }

      if (password.length > 128) {
        errors.push('Password is too long');
      }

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
        warnings.push('Password should contain at least one special character for better security');
      }

      // Check for common weak passwords
      const commonPasswords = ['password', '123456', 'qwerty', 'admin'];
      if (commonPasswords.includes(password.toLowerCase())) {
        errors.push('Password is too common and easily guessable');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validatePhoneNumber(phone: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!phone || typeof phone !== 'string') {
      errors.push('Phone number is required');
    } else {
      // Remove all non-digit characters for validation
      const digitsOnly = phone.replace(/\D/g, '');

      if (digitsOnly.length < 10) {
        errors.push('Phone number must contain at least 10 digits');
      }

      if (digitsOnly.length > 15) {
        errors.push('Phone number is too long');
      }

      // Basic international format check
      const internationalRegex = /^\+?[\d\s\-\(\)]+$/;
      if (!internationalRegex.test(phone)) {
        errors.push('Invalid phone number format');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateName(name: string, fieldName = 'Name'): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!name || typeof name !== 'string') {
      errors.push(`${fieldName} is required`);
    } else {
      const trimmedName = name.trim();

      if (trimmedName.length === 0) {
        errors.push(`${fieldName} cannot be empty`);
      }

      if (trimmedName.length < 2) {
        errors.push(`${fieldName} must be at least 2 characters long`);
      }

      if (trimmedName.length > 100) {
        errors.push(`${fieldName} is too long`);
      }

      // Check for valid characters (letters, spaces, hyphens, apostrophes)
      const nameRegex = /^[a-zA-Z\s\-']+$/;
      if (!nameRegex.test(trimmedName)) {
        errors.push(`${fieldName} contains invalid characters`);
      }

      // Check for excessive spaces
      if (/\s{2,}/.test(trimmedName)) {
        warnings.push(`${fieldName} contains multiple consecutive spaces`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validatePostalCode(postalCode: string, country = 'US'): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!postalCode || typeof postalCode !== 'string') {
      errors.push('Postal code is required');
    } else {
      const trimmedCode = postalCode.trim().toUpperCase();

      // Country-specific validation
      switch (country.toUpperCase()) {
        case 'US':
          const usRegex = /^\d{5}(-\d{4})?$/;
          if (!usRegex.test(trimmedCode)) {
            errors.push('US postal code must be in format 12345 or 12345-6789');
          }
          break;

        case 'CA':
          const caRegex = /^[A-Z]\d[A-Z]\s?\d[A-Z]\d$/;
          if (!caRegex.test(trimmedCode)) {
            errors.push('Canadian postal code must be in format A1A 1A1');
          }
          break;

        case 'GB':
          const gbRegex = /^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/;
          if (!gbRegex.test(trimmedCode)) {
            errors.push('UK postal code format is invalid');
          }
          break;

        default:
          // Generic validation for other countries
          if (trimmedCode.length < 3 || trimmedCode.length > 10) {
            warnings.push('Postal code length seems unusual for the selected country');
          }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

/**
 * API Request Validation
 */
export class ApiRequestValidator {
  static validatePagination(params: {
    page?: any;
    limit?: any;
    offset?: any;
  }): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (params.page !== undefined) {
      const page = Number(params.page);
      if (isNaN(page) || page < 1) {
        errors.push('Page must be a positive integer');
      }
    }

    if (params.limit !== undefined) {
      const limit = Number(params.limit);
      if (isNaN(limit) || limit < 1 || limit > 1000) {
        errors.push('Limit must be between 1 and 1000');
      }
    }

    if (params.offset !== undefined) {
      const offset = Number(params.offset);
      if (isNaN(offset) || offset < 0) {
        errors.push('Offset must be a non-negative integer');
      }
    }

    if (params.page && params.offset) {
      warnings.push('Using both page and offset may cause confusion');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateDateRange(params: {
    startDate?: any;
    endDate?: any;
  }): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    let startDate: Date | null = null;
    let endDate: Date | null = null;

    if (params.startDate) {
      startDate = new Date(params.startDate);
      if (isNaN(startDate.getTime())) {
        errors.push('Start date must be a valid date');
      }
    }

    if (params.endDate) {
      endDate = new Date(params.endDate);
      if (isNaN(endDate.getTime())) {
        errors.push('End date must be a valid date');
      }
    }

    if (startDate && endDate && startDate >= endDate) {
      errors.push('Start date must be before end date');
    }

    if (startDate && endDate) {
      const diffDays = (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays > 365) {
        warnings.push('Date range is more than a year, this may impact performance');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateZoneFilter(zones: any): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (zones !== undefined) {
      if (!Array.isArray(zones) && typeof zones !== 'string') {
        errors.push('Zones must be a string or array of strings');
      } else {
        const zoneList = Array.isArray(zones) ? zones : [zones];

        zoneList.forEach((zone, index) => {
          if (typeof zone !== 'string' || zone.trim().length === 0) {
            errors.push(`Zone at index ${index} must be a non-empty string`);
          }
        });

        if (zoneList.length > 50) {
          warnings.push('Filtering by more than 50 zones may impact performance');
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

/**
 * Generic Validation Utilities
 */
export class ValidationUtils {
  static validateRequired<T>(
    value: T | undefined | null,
    fieldName: string
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (value === undefined || value === null || value === '') {
      errors.push(`${fieldName} is required`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateRange(
    value: number,
    fieldName: string,
    min?: number,
    max?: number
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof value !== 'number' || isNaN(value)) {
      errors.push(`${fieldName} must be a valid number`);
    } else {
      if (min !== undefined && value < min) {
        errors.push(`${fieldName} must be at least ${min}`);
      }

      if (max !== undefined && value > max) {
        errors.push(`${fieldName} must be at most ${max}`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validateLength(
    value: string,
    fieldName: string,
    minLength?: number,
    maxLength?: number
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof value !== 'string') {
      errors.push(`${fieldName} must be a string`);
    } else {
      if (minLength !== undefined && value.length < minLength) {
        errors.push(`${fieldName} must be at least ${minLength} characters long`);
      }

      if (maxLength !== undefined && value.length > maxLength) {
        errors.push(`${fieldName} must be at most ${maxLength} characters long`);
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static validatePattern(
    value: string,
    fieldName: string,
    pattern: RegExp,
    errorMessage: string
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof value !== 'string') {
      errors.push(`${fieldName} must be a string`);
    } else if (!pattern.test(value)) {
      errors.push(errorMessage);
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  static combineValidations(...validations: ValidationResult[]): ValidationResult {
    const combinedErrors: string[] = [];
    const combinedWarnings: string[] = [];

    validations.forEach(validation => {
      combinedErrors.push(...validation.errors);
      combinedWarnings.push(...validation.warnings);
    });

    return {
      isValid: combinedErrors.length === 0,
      errors: combinedErrors,
      warnings: combinedWarnings,
    };
  }

  static validateObject<T>(
    data: T,
    rules: ValidationRule<T>[]
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    rules.forEach(rule => {
      const value = data[rule.field];
      const isValid = rule.rule(value, data);

      if (!isValid) {
        if (rule.severity === 'error') {
          errors.push(rule.message);
        } else {
          warnings.push(rule.message);
        }
      }
    });

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
