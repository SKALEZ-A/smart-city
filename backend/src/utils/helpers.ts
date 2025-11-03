import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

// ID generation
export const generateId = (): string => {
  return uuidv4();
};

export const generateShortId = (length: number = 8): string => {
  return crypto.randomBytes(length).toString('hex').substring(0, length);
};

export const generateSecureToken = (length: number = 32): string => {
  return crypto.randomBytes(length).toString('hex');
};

// Hashing and encryption
export const hashString = (input: string, algorithm: string = 'sha256'): string => {
  return crypto.createHash(algorithm).update(input).digest('hex');
};

export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 12;
  const bcrypt = await import('bcryptjs');
  return bcrypt.hash(password, saltRounds);
};

export const comparePassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  const bcrypt = await import('bcryptjs');
  return bcrypt.compare(password, hashedPassword);
};

export const encryptData = (data: string, key: string): string => {
  const cipher = crypto.createCipher('aes-256-cbc', key);
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
};

export const decryptData = (encryptedData: string, key: string): string => {
  const decipher = crypto.createDecipher('aes-256-cbc', key);
  let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

// Array and object utilities
export const chunkArray = <T>(array: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

export const shuffleArray = <T>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

export const uniqueArray = <T>(array: T[]): T[] => {
  return [...new Set(array)];
};

export const groupBy = <T, K extends keyof any>(
  array: T[],
  key: (item: T) => K
): Record<K, T[]> => {
  return array.reduce((groups, item) => {
    const groupKey = key(item);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
    return groups;
  }, {} as Record<K, T[]>);
};

export const pick = <T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> => {
  const result = {} as Pick<T, K>;
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
};

export const omit = <T, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> => {
  const result = { ...obj };
  keys.forEach(key => {
    delete result[key];
  });
  return result;
};

export const deepClone = <T>(obj: T): T => {
  return JSON.parse(JSON.stringify(obj));
};

export const mergeObjects = <T extends Record<string, any>>(target: T, source: Partial<T>): T => {
  const result = { ...target };

  Object.keys(source).forEach(key => {
    if (source[key] !== undefined) {
      result[key] = source[key];
    }
  });

  return result;
};

// String utilities
export const randomString = (length: number = 10): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

export const extractDomain = (email: string): string => {
  return email.split('@')[1] || '';
};

export const extractFileExtension = (filename: string): string => {
  return path.extname(filename).toLowerCase();
};

export const removeFileExtension = (filename: string): string => {
  return path.basename(filename, path.extname(filename));
};

// Date utilities
export const sleep = (ms: number): Promise<void> => {
  return new Promise(resolve => setTimeout(resolve, ms));
};

export const timeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Operation timed out')), ms)
    )
  ]);
};

export const retry = async <T>(
  fn: () => Promise<T>,
  attempts: number = 3,
  delay: number = 1000
): Promise<T> => {
  try {
    return await fn();
  } catch (error) {
    if (attempts <= 1) {
      throw error;
    }
    await sleep(delay);
    return retry(fn, attempts - 1, delay * 2);
  }
};

// File system utilities
export const ensureDirectoryExists = async (dirPath: string): Promise<void> => {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
};

export const readFileSafe = async (filePath: string): Promise<string | null> => {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch {
    return null;
  }
};

export const writeFileSafe = async (filePath: string, content: string): Promise<boolean> => {
  try {
    await ensureDirectoryExists(path.dirname(filePath));
    await fs.writeFile(filePath, content, 'utf8');
    return true;
  } catch {
    return false;
  }
};

export const deleteFileSafe = async (filePath: string): Promise<boolean> => {
  try {
    await fs.unlink(filePath);
    return true;
  } catch {
    return false;
  }
};

// Validation helpers
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidUUID = (uuid: string): boolean => {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

export const isValidURL = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

export const isValidPhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^\+?[\d\s\-\(\)]+$/;
  const cleanPhone = phone.replace(/\D/g, '');
  return phoneRegex.test(phone) && cleanPhone.length >= 10 && cleanPhone.length <= 15;
};

export const isStrongPassword = (password: string): boolean => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
  const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return strongPasswordRegex.test(password);
};

// API utilities
export const buildQueryString = (params: Record<string, any>): string => {
  const filteredParams = Object.entries(params)
    .filter(([_, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);

  return filteredParams.length > 0 ? `?${filteredParams.join('&')}` : '';
};

export const parseQueryString = (queryString: string): Record<string, string> => {
  const params: Record<string, string> = {};

  if (!queryString) return params;

  const query = queryString.startsWith('?') ? queryString.slice(1) : queryString;
  const pairs = query.split('&');

  pairs.forEach(pair => {
    const [key, value] = pair.split('=');
    if (key) {
      params[decodeURIComponent(key)] = decodeURIComponent(value || '');
    }
  });

  return params;
};

// Pagination utilities
export const calculatePagination = (
  total: number,
  page: number,
  limit: number
): {
  total: number;
  page: number;
  limit: number;
  pages: number;
  hasNext: boolean;
  hasPrev: boolean;
  offset: number;
} => {
  const pages = Math.ceil(total / limit);
  const normalizedPage = Math.max(1, Math.min(page, pages));

  return {
    total,
    page: normalizedPage,
    limit,
    pages,
    hasNext: normalizedPage < pages,
    hasPrev: normalizedPage > 1,
    offset: (normalizedPage - 1) * limit
  };
};

// Rate limiting helpers
export const createRateLimitKey = (identifier: string, action: string): string => {
  return `rate_limit:${action}:${identifier}`;
};

export const checkRateLimit = (
  attempts: number,
  maxAttempts: number,
  windowMs: number,
  lastAttempt?: Date
): { allowed: boolean; remaining: number; resetTime: Date } => {
  const now = new Date();
  const resetTime = new Date(now.getTime() + windowMs);

  if (!lastAttempt || (now.getTime() - lastAttempt.getTime()) > windowMs) {
    // Reset window
    return { allowed: true, remaining: maxAttempts - 1, resetTime };
  }

  if (attempts >= maxAttempts) {
    return { allowed: false, remaining: 0, resetTime };
  }

  return { allowed: true, remaining: maxAttempts - attempts - 1, resetTime };
};

// Data transformation utilities
export const camelToSnake = (str: string): string => {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
};

export const snakeToCamel = (str: string): string => {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
};

export const transformKeys = (
  obj: any,
  transformer: (key: string) => string
): any => {
  if (Array.isArray(obj)) {
    return obj.map(item => transformKeys(item, transformer));
  }

  if (obj !== null && typeof obj === 'object') {
    const transformed: any = {};

    Object.keys(obj).forEach(key => {
      const transformedKey = transformer(key);
      transformed[transformedKey] = transformKeys(obj[key], transformer);
    });

    return transformed;
  }

  return obj;
};

export const camelCaseKeys = (obj: any): any => {
  return transformKeys(obj, snakeToCamel);
};

export const snakeCaseKeys = (obj: any): any => {
  return transformKeys(obj, camelToSnake);
};

// Environment utilities
export const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key];
  if (value === undefined && defaultValue === undefined) {
    throw new Error(`Environment variable ${key} is not set`);
  }
  return value || defaultValue!;
};

export const getEnvVarAsNumber = (key: string, defaultValue?: number): number => {
  const value = process.env[key];
  if (value === undefined) {
    if (defaultValue === undefined) {
      throw new Error(`Environment variable ${key} is not set`);
    }
    return defaultValue;
  }

  const parsed = parseFloat(value);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${key} is not a valid number`);
  }

  return parsed;
};

export const getEnvVarAsBoolean = (key: string, defaultValue: boolean = false): boolean => {
  const value = process.env[key];
  if (value === undefined) return defaultValue;

  return value.toLowerCase() === 'true' || value === '1';
};

export const getEnvVarAsArray = (key: string, separator: string = ','): string[] => {
  const value = process.env[key];
  if (!value) return [];

  return value.split(separator).map(item => item.trim());
};

// Error handling utilities
export const createError = (
  message: string,
  code: string,
  statusCode: number = 500,
  details?: any
): Error & { code: string; statusCode: number; details?: any } => {
  const error = new Error(message) as Error & { code: string; statusCode: number; details?: any };
  error.code = code;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

export const isOperationalError = (error: any): boolean => {
  return error.isOperational !== false;
};

// Performance utilities
export const measureExecutionTime = async <T>(
  fn: () => Promise<T>
): Promise<{ result: T; executionTime: number }> => {
  const startTime = process.hrtime.bigint();
  const result = await fn();
  const endTime = process.hrtime.bigint();

  const executionTime = Number(endTime - startTime) / 1e6; // Convert to milliseconds

  return { result, executionTime };
};

export const createPerformanceTimer = () => {
  const startTime = process.hrtime.bigint();

  return {
    end: () => {
      const endTime = process.hrtime.bigint();
      return Number(endTime - startTime) / 1e6; // milliseconds
    },
    reset: () => {
      const newStartTime = process.hrtime.bigint();
      return {
        end: () => {
          const endTime = process.hrtime.bigint();
          return Number(endTime - newStartTime) / 1e6;
        }
      };
    }
  };
};

// Traffic-specific helpers
export const normalizeCongestionLevel = (level: string): 'low' | 'medium' | 'high' | 'severe' => {
  const normalized = level.toLowerCase().trim();

  switch (normalized) {
    case 'low':
    case 'light':
    case 'good':
      return 'low';
    case 'medium':
    case 'moderate':
    case 'fair':
      return 'medium';
    case 'high':
    case 'heavy':
    case 'congested':
      return 'high';
    case 'severe':
    case 'very high':
    case 'extreme':
    case 'terrible':
      return 'severe';
    default:
      return 'medium';
  }
};

export const calculateTrafficStatus = (
  congestionLevel: string,
  averageSpeed: number,
  vehicleCount: number
): 'normal' | 'slow' | 'congested' | 'gridlock' => {
  const normalizedLevel = normalizeCongestionLevel(congestionLevel);

  if (normalizedLevel === 'severe' || (averageSpeed < 10 && vehicleCount > 50)) {
    return 'gridlock';
  }

  if (normalizedLevel === 'high' || (averageSpeed < 20 && vehicleCount > 30)) {
    return 'congested';
  }

  if (normalizedLevel === 'medium' || averageSpeed < 30) {
    return 'slow';
  }

  return 'normal';
};

export const formatIncidentPriority = (severity: string, impact: number): number => {
  const severityWeights = { low: 1, medium: 2, high: 3, critical: 4 };
  const severityScore = severityWeights[severity as keyof typeof severityWeights] || 2;

  return Math.min(100, severityScore * 20 + impact / 10);
};

// IoT-specific helpers
export const validateSensorData = (sensorType: string, value: any): boolean => {
  const validations: Record<string, (value: any) => boolean> = {
    temperature: (v) => typeof v === 'number' && v >= -50 && v <= 60,
    humidity: (v) => typeof v === 'number' && v >= 0 && v <= 100,
    speed: (v) => typeof v === 'number' && v >= 0 && v <= 200,
    vehicle_count: (v) => typeof v === 'number' && v >= 0 && v <= 1000,
    air_quality: (v) => typeof v === 'number' && v >= 0 && v <= 500,
    noise_level: (v) => typeof v === 'number' && v >= 0 && v <= 150
  };

  const validator = validations[sensorType];
  return validator ? validator(value) : true;
};

export const aggregateSensorReadings = (
  readings: Array<{ timestamp: Date; value: number }>,
  interval: 'minute' | 'hour' | 'day' = 'hour'
): Array<{ timestamp: Date; average: number; min: number; max: number; count: number }> => {
  const grouped: Record<string, Array<{ timestamp: Date; value: number }>> = {};

  readings.forEach(reading => {
    const date = new Date(reading.timestamp);
    let key: string;

    switch (interval) {
      case 'minute':
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}-${date.getMinutes()}`;
        break;
      case 'hour':
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
        break;
      case 'day':
        key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
        break;
    }

    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(reading);
  });

  return Object.entries(grouped).map(([key, groupReadings]) => {
    const values = groupReadings.map(r => r.value);
    const average = values.reduce((sum, val) => sum + val, 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);

    return {
      timestamp: groupReadings[0].timestamp,
      average,
      min,
      max,
      count: groupReadings.length
    };
  });
};
