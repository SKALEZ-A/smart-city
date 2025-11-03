// Validation constants and rules
export const VALIDATION_CONSTANTS = {
  // String validation
  STRING: {
    MIN_LENGTH: {
      NAME: 2,
      DESCRIPTION: 10,
      PASSWORD: 8,
      EMAIL: 5
    },
    MAX_LENGTH: {
      NAME: 100,
      DESCRIPTION: 1000,
      EMAIL: 254,
      PHONE: 20,
      ADDRESS: 500,
      TITLE: 200
    },
    PATTERNS: {
      EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      PHONE: /^\+?[\d\s\-\(\)]+$/,
      URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/,
      SLUG: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
      PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      COORDINATE: /^-?([1-8]?\d(\.\d+)?|90(\.0+)?),\s*-?((1[0-7]|[1-9])?\d(\.\d+)?|180(\.0+)?)$/
    }
  } as const,

  // Number validation
  NUMBER: {
    RANGES: {
      LATITUDE: { MIN: -90, MAX: 90 },
      LONGITUDE: { MIN: -180, MAX: 180 },
      ALTITUDE: { MIN: -100, MAX: 10000 },
      SPEED: { MIN: 0, MAX: 200 }, // km/h
      VOLUME: { MIN: 0, MAX: 10000 }, // vehicles per hour
      OCCUPANCY: { MIN: 0, MAX: 1 },
      DENSITY: { MIN: 0, MAX: 300 }, // vehicles per km
      QUEUE_LENGTH: { MIN: 0, MAX: 5000 }, // meters
      TRAVEL_TIME: { MIN: 0, MAX: 7200 }, // seconds
      PERCENTAGE: { MIN: 0, MAX: 100 },
      CONFIDENCE: { MIN: 0, MAX: 1 },
      TEMPERATURE: { MIN: -50, MAX: 60 }, // Celsius
      HUMIDITY: { MIN: 0, MAX: 100 },
      PRESSURE: { MIN: 800, MAX: 1200 }, // hPa
      WINDSPEED: { MIN: 0, MAX: 150 }, // km/h
      VISIBILITY: { MIN: 0, MAX: 50000 }, // meters
      AQI: { MIN: 0, MAX: 500 }
    },
    PRECISION: {
      COORDINATES: 6, // decimal places
      PERCENTAGES: 2,
      CURRENCY: 2,
      MEASUREMENTS: 2
    }
  } as const,

  // Date/Time validation
  DATETIME: {
    FORMATS: {
      ISO: 'YYYY-MM-DDTHH:mm:ss.sssZ',
      DATE: 'YYYY-MM-DD',
      TIME: 'HH:mm:ss',
      DATETIME_LOCAL: 'YYYY-MM-DDTHH:mm',
      HUMAN_READABLE: 'MMM DD, YYYY HH:mm'
    },
    RANGES: {
      PAST_LIMIT: 365 * 24 * 60 * 60 * 1000, // 1 year ago
      FUTURE_LIMIT: 365 * 24 * 60 * 60 * 1000, // 1 year ahead
      MAX_DURATION: 30 * 24 * 60 * 60 * 1000   // 30 days
    },
    TIMEZONES: [
      'UTC',
      'America/New_York',
      'America/Los_Angeles',
      'Europe/London',
      'Europe/Paris',
      'Asia/Tokyo',
      'Asia/Shanghai',
      'Australia/Sydney',
      'Pacific/Auckland'
    ]
  } as const,

  // Array validation
  ARRAY: {
    MIN_ITEMS: {
      TAGS: 0,
      COORDINATES: 2,
      ALTERNATIVES: 1,
      SEGMENTS: 1
    },
    MAX_ITEMS: {
      TAGS: 10,
      ALTERNATIVES: 5,
      SEGMENTS: 100,
      FILES: 10
    },
    UNIQUE_ITEMS: {
      TAGS: true,
      EMAILS: true,
      IDS: true
    }
  } as const,

  // File validation
  FILE: {
    MAX_SIZE: {
      IMAGE: 5 * 1024 * 1024,     // 5MB
      DOCUMENT: 10 * 1024 * 1024, // 10MB
      VIDEO: 100 * 1024 * 1024,   // 100MB
      AUDIO: 50 * 1024 * 1024     // 50MB
    },
    ALLOWED_TYPES: {
      IMAGE: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      DOCUMENT: ['application/pdf', 'text/csv', 'application/json', 'text/plain'],
      VIDEO: ['video/mp4', 'video/avi', 'video/mov'],
      AUDIO: ['audio/mpeg', 'audio/wav', 'audio/ogg']
    },
    MAX_DIMENSIONS: {
      IMAGE: { WIDTH: 4096, HEIGHT: 4096 },
      THUMBNAIL: { WIDTH: 300, HEIGHT: 300 }
    }
  } as const,

  // Business logic validation
  BUSINESS: {
    TRAFFIC: {
      MIN_HISTORICAL_DATA: 168, // 1 week in hours
      MAX_PREDICTION_HORIZON: 240, // 10 days in hours
      MIN_CONFIDENCE_THRESHOLD: 0.6,
      MAX_QUEUE_LENGTH_RATIO: 2.0 // max queue as multiple of normal
    },
    ROUTING: {
      MAX_ALTERNATIVES: 3,
      MIN_SEGMENT_LENGTH: 10, // meters
      MAX_TOTAL_LENGTH: 50000, // meters (50km)
      MAX_SEGMENTS: 50
    },
    INCIDENTS: {
      MAX_RESPONSE_TIME: 3600, // 1 hour in seconds
      MIN_IMPACT_RADIUS: 50, // meters
      MAX_IMPACT_RADIUS: 5000, // meters
      REQUIRED_FIELDS: ['type', 'severity', 'location', 'description']
    },
    SENSORS: {
      MAX_OFFLINE_DURATION: 3600, // 1 hour in seconds
      MIN_READING_FREQUENCY: 30, // seconds
      MAX_READING_FREQUENCY: 3600, // 1 hour
      REQUIRED_CALIBRATION_INTERVAL: 30 * 24 * 60 * 60 * 1000 // 30 days
    }
  } as const,

  // API validation
  API: {
    REQUEST: {
      MAX_BODY_SIZE: 10 * 1024 * 1024, // 10MB
      TIMEOUT: 30000, // 30 seconds
      MAX_QUERY_PARAMS: 50,
      MAX_HEADERS: 100
    },
    RESPONSE: {
      MAX_SIZE: 50 * 1024 * 1024, // 50MB
      CACHE_MAX_AGE: 86400 // 24 hours
    },
    PAGINATION: {
      MIN_PAGE: 1,
      MAX_PAGE: 10000,
      MIN_LIMIT: 1,
      MAX_LIMIT: 1000,
      DEFAULT_LIMIT: 20
    }
  } as const,

  // Security validation
  SECURITY: {
    PASSWORD: {
      MIN_LENGTH: 8,
      MAX_LENGTH: 128,
      REQUIRE_UPPERCASE: true,
      REQUIRE_LOWERCASE: true,
      REQUIRE_NUMBERS: true,
      REQUIRE_SYMBOLS: true,
      PREVENT_COMMON_PASSWORDS: true,
      PREVENT_PERSONAL_INFO: true
    },
    SESSION: {
      MAX_DURATION: 24 * 60 * 60 * 1000, // 24 hours
      IDLE_TIMEOUT: 60 * 60 * 1000,      // 1 hour
      MAX_CONCURRENT_SESSIONS: 5,
      REQUIRE_MFA: false
    },
    RATE_LIMITING: {
      MAX_REQUESTS_PER_MINUTE: 60,
      MAX_REQUESTS_PER_HOUR: 1000,
      BURST_LIMIT: 10,
      BLOCK_DURATION: 15 * 60 * 1000 // 15 minutes
    }
  } as const,

  // Data quality validation
  DATA_QUALITY: {
    COMPLETENESS: {
      MIN_THRESHOLD: 0.95, // 95% complete
      CRITICAL_FIELDS: ['id', 'timestamp', 'location']
    },
    ACCURACY: {
      MAX_OUTLIERS_PERCENTAGE: 0.05, // 5% outliers allowed
      STATISTICAL_TESTS: ['zscore', 'iqr', 'isolation_forest']
    },
    CONSISTENCY: {
      CROSS_FIELD_CHECKS: true,
      BUSINESS_RULES: true,
      REFERENTIAL_INTEGRITY: true
    },
    TIMELINESS: {
      MAX_DELAY: 300000, // 5 minutes in milliseconds
      FRESHNESS_THRESHOLD: 3600000 // 1 hour
    }
  } as const,

  // Geographic validation
  GEOGRAPHIC: {
    COORDINATES: {
      PRECISION: 6, // decimal places
      BOUNDS: {
        LATITUDE: { MIN: -90, MAX: 90 },
        LONGITUDE: { MIN: -180, MAX: 180 }
      }
    },
    DISTANCES: {
      MIN_SEGMENT_LENGTH: 1, // meter
      MAX_SEGMENT_LENGTH: 10000, // meters
      MIN_POLYGON_AREA: 10, // square meters
      MAX_POLYGON_AREA: 1000000000 // square kilometers
    },
    PROJECTIONS: {
      SUPPORTED: ['EPSG:4326', 'EPSG:3857', 'EPSG:32633'],
      DEFAULT: 'EPSG:4326' // WGS84
    }
  } as const,

  // Performance validation
  PERFORMANCE: {
    RESPONSE_TIME: {
      API_MAX: 2000,      // 2 seconds
      DATABASE_MAX: 100,  // 100ms
      CACHE_MAX: 10       // 10ms
    },
    THROUGHPUT: {
      MIN_RPS: 10,        // requests per second
      TARGET_RPS: 100,
      MAX_RPS: 1000
    },
    LATENCY: {
      P50_MAX: 500,       // milliseconds
      P95_MAX: 1000,
      P99_MAX: 2000
    },
    ERROR_RATE: {
      MAX_PERCENTAGE: 0.01 // 1%
    }
  } as const,

  // Custom validation messages
  MESSAGES: {
    REQUIRED: 'This field is required',
    INVALID_EMAIL: 'Please enter a valid email address',
    INVALID_PHONE: 'Please enter a valid phone number',
    INVALID_URL: 'Please enter a valid URL',
    INVALID_COORDINATES: 'Please enter valid latitude and longitude',
    OUT_OF_RANGE: 'Value must be between {min} and {max}',
    TOO_SHORT: 'Must be at least {min} characters long',
    TOO_LONG: 'Must be no more than {max} characters long',
    INVALID_FORMAT: 'Invalid format',
    DUPLICATE_VALUE: 'This value already exists',
    INVALID_FILE_TYPE: 'Invalid file type. Allowed types: {types}',
    FILE_TOO_LARGE: 'File size must be less than {size}',
    INVALID_DATE: 'Please enter a valid date',
    FUTURE_DATE: 'Date cannot be in the future',
    PAST_DATE: 'Date cannot be in the past',
    INVALID_TIME: 'Please enter a valid time',
    BUSINESS_RULE_VIOLATION: 'Business rule violation: {rule}'
  } as const
} as const;

// Validation rule sets for different entities
export const VALIDATION_RULES = {
  USER: {
    username: {
      required: true,
      minLength: VALIDATION_CONSTANTS.STRING.MIN_LENGTH.NAME,
      maxLength: VALIDATION_CONSTANTS.STRING.MAX_LENGTH.NAME,
      pattern: /^[a-zA-Z0-9_-]+$/
    },
    email: {
      required: true,
      pattern: VALIDATION_CONSTANTS.STRING.PATTERNS.EMAIL
    },
    password: {
      required: true,
      minLength: VALIDATION_CONSTANTS.STRING.MIN_LENGTH.PASSWORD,
      pattern: VALIDATION_CONSTANTS.STRING.PATTERNS.PASSWORD
    },
    firstName: {
      required: true,
      minLength: VALIDATION_CONSTANTS.STRING.MIN_LENGTH.NAME,
      maxLength: VALIDATION_CONSTANTS.STRING.MAX_LENGTH.NAME
    },
    lastName: {
      required: true,
      minLength: VALIDATION_CONSTANTS.STRING.MIN_LENGTH.NAME,
      maxLength: VALIDATION_CONSTANTS.STRING.MAX_LENGTH.NAME
    }
  },

  TRAFFIC_DATA: {
    vehicleCount: {
      required: true,
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.VOLUME.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.VOLUME.MAX
    },
    averageSpeed: {
      required: true,
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.SPEED.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.SPEED.MAX
    },
    occupancy: {
      required: true,
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.OCCUPANCY.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.OCCUPANCY.MAX
    },
    timestamp: {
      required: true,
      isValidDate: true
    },
    location: {
      required: true,
      isValidCoordinate: true
    }
  },

  INCIDENT: {
    type: {
      required: true,
      enum: ['accident', 'construction', 'hazard', 'weather', 'emergency', 'maintenance', 'event', 'other']
    },
    severity: {
      required: true,
      enum: ['low', 'medium', 'high', 'critical']
    },
    description: {
      required: true,
      minLength: VALIDATION_CONSTANTS.STRING.MIN_LENGTH.DESCRIPTION,
      maxLength: VALIDATION_CONSTANTS.STRING.MAX_LENGTH.DESCRIPTION
    },
    location: {
      required: true,
      isValidCoordinate: true
    }
  },

  SENSOR: {
    deviceId: {
      required: true,
      pattern: VALIDATION_CONSTANTS.STRING.PATTERNS.UUID
    },
    type: {
      required: true,
      enum: ['traffic', 'weather', 'air_quality', 'noise', 'vibration', 'camera', 'radar', 'lidar']
    },
    value: {
      required: true,
      type: 'number'
    },
    unit: {
      required: true,
      type: 'string'
    },
    timestamp: {
      required: true,
      isValidDate: true,
      isRecent: true
    }
  },

  ROUTE: {
    origin: {
      required: true,
      isValidCoordinate: true
    },
    destination: {
      required: true,
      isValidCoordinate: true
    },
    waypoints: {
      type: 'array',
      maxItems: VALIDATION_CONSTANTS.ARRAY.MAX_ITEMS.SEGMENTS,
      items: {
        isValidCoordinate: true
      }
    }
  },

  WEATHER_DATA: {
    temperature: {
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.TEMPERATURE.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.TEMPERATURE.MAX
    },
    humidity: {
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.HUMIDITY.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.HUMIDITY.MAX
    },
    windSpeed: {
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.WINDSPEED.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.WINDSPEED.MAX
    },
    visibility: {
      min: VALIDATION_CONSTANTS.NUMBER.RANGES.VISIBILITY.MIN,
      max: VALIDATION_CONSTANTS.NUMBER.RANGES.VISIBILITY.MAX
    }
  }
} as const;
