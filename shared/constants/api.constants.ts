// API and endpoint constants
export const API_CONSTANTS = {
  // API versions
  VERSIONS: {
    V1: 'v1',
    V2: 'v2',
    BETA: 'beta'
  } as const,

  // HTTP status codes
  STATUS_CODES: {
    OK: 200,
    CREATED: 201,
    ACCEPTED: 202,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    METHOD_NOT_ALLOWED: 405,
    CONFLICT: 409,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
    BAD_GATEWAY: 502,
    SERVICE_UNAVAILABLE: 503,
    GATEWAY_TIMEOUT: 504
  } as const,

  // HTTP methods
  METHODS: {
    GET: 'GET',
    POST: 'POST',
    PUT: 'PUT',
    DELETE: 'DELETE',
    PATCH: 'PATCH',
    OPTIONS: 'OPTIONS',
    HEAD: 'HEAD'
  } as const,

  // Content types
  CONTENT_TYPES: {
    JSON: 'application/json',
    XML: 'application/xml',
    FORM_URLENCODED: 'application/x-www-form-urlencoded',
    MULTIPART_FORM: 'multipart/form-data',
    TEXT: 'text/plain',
    HTML: 'text/html',
    CSV: 'text/csv',
    PDF: 'application/pdf',
    ZIP: 'application/zip',
    OCTET_STREAM: 'application/octet-stream'
  } as const,

  // API endpoints
  ENDPOINTS: {
    // Authentication
    AUTH: {
      LOGIN: '/auth/login',
      LOGOUT: '/auth/logout',
      REFRESH: '/auth/refresh',
      REGISTER: '/auth/register',
      VERIFY: '/auth/verify',
      RESET_PASSWORD: '/auth/reset-password',
      CHANGE_PASSWORD: '/auth/change-password'
    },

    // Traffic Management
    TRAFFIC: {
      INTERSECTIONS: '/traffic/intersections',
      DATA: '/traffic/data',
      PREDICTIONS: '/traffic/predictions',
      SIGNALS: '/traffic/signals',
      INCIDENTS: '/traffic/incidents',
      ROUTES: '/traffic/routes',
      OPTIMIZATION: '/traffic/optimization'
    },

    // Analytics
    ANALYTICS: {
      DASHBOARD: '/analytics/dashboard',
      REPORTS: '/analytics/reports',
      METRICS: '/analytics/metrics',
      TRENDS: '/analytics/trends',
      COMPARISONS: '/analytics/comparisons',
      PREDICTIVE: '/analytics/predictive'
    },

    // IoT Management
    IOT: {
      DEVICES: '/iot/devices',
      SENSORS: '/iot/sensors',
      GATEWAYS: '/iot/gateways',
      READINGS: '/iot/readings',
      COMMANDS: '/iot/commands',
      FIRMWARE: '/iot/firmware'
    },

    // User Management
    USERS: {
      PROFILE: '/users/profile',
      PREFERENCES: '/users/preferences',
      SESSIONS: '/users/sessions',
      ACTIVITIES: '/users/activities',
      NOTIFICATIONS: '/users/notifications'
    },

    // System Management
    SYSTEM: {
      HEALTH: '/system/health',
      METRICS: '/system/metrics',
      LOGS: '/system/logs',
      CONFIG: '/system/config',
      BACKUP: '/system/backup',
      MAINTENANCE: '/system/maintenance'
    },

    // Admin
    ADMIN: {
      USERS: '/admin/users',
      ROLES: '/admin/roles',
      PERMISSIONS: '/admin/permissions',
      ORGANIZATIONS: '/admin/organizations',
      AUDIT: '/admin/audit',
      SETTINGS: '/admin/settings'
    }
  } as const,

  // API response formats
  RESPONSE_FORMATS: {
    SUCCESS: {
      status: 'success',
      data: null,
      message: '',
      timestamp: '',
      requestId: ''
    },
    ERROR: {
      status: 'error',
      error: {
        code: '',
        message: '',
        details: null,
        timestamp: '',
        requestId: '',
        path: '',
        method: ''
      }
    },
    PAGINATED: {
      status: 'success',
      data: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false
      },
      timestamp: '',
      requestId: ''
    }
  } as const,

  // Rate limiting
  RATE_LIMITS: {
    DEFAULT: {
      WINDOW: 900000, // 15 minutes
      MAX_REQUESTS: 1000
    },
    AUTH: {
      WINDOW: 300000, // 5 minutes
      MAX_REQUESTS: 5
    },
    API: {
      WINDOW: 60000, // 1 minute
      MAX_REQUESTS: 60
    },
    HEAVY_OPERATIONS: {
      WINDOW: 3600000, // 1 hour
      MAX_REQUESTS: 10
    }
  } as const,

  // Pagination defaults
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 20,
    MAX_LIMIT: 1000,
    PAGE_SIZES: [10, 20, 50, 100, 200, 500]
  } as const,

  // Sorting options
  SORTING: {
    DIRECTIONS: ['asc', 'desc'],
    DEFAULT_DIRECTION: 'desc',
    FIELDS: {
      TRAFFIC: ['timestamp', 'volume', 'speed', 'congestion'],
      ANALYTICS: ['date', 'value', 'percentage', 'rank'],
      USERS: ['createdAt', 'updatedAt', 'name', 'email'],
      SYSTEM: ['timestamp', 'level', 'component', 'status']
    }
  } as const,

  // Filtering options
  FILTERING: {
    OPERATORS: {
      EQUALS: 'eq',
      NOT_EQUALS: 'ne',
      GREATER_THAN: 'gt',
      GREATER_THAN_OR_EQUAL: 'gte',
      LESS_THAN: 'lt',
      LESS_THAN_OR_EQUAL: 'lte',
      IN: 'in',
      NOT_IN: 'nin',
      CONTAINS: 'contains',
      NOT_CONTAINS: 'not_contains',
      STARTS_WITH: 'starts_with',
      ENDS_WITH: 'ends_with',
      REGEX: 'regex',
      BETWEEN: 'between'
    },
    DATE_RANGES: {
      TODAY: 'today',
      YESTERDAY: 'yesterday',
      THIS_WEEK: 'this_week',
      LAST_WEEK: 'last_week',
      THIS_MONTH: 'this_month',
      LAST_MONTH: 'last_month',
      THIS_YEAR: 'this_year',
      LAST_YEAR: 'last_year',
      CUSTOM: 'custom'
    }
  } as const,

  // Caching headers
  CACHE_HEADERS: {
    MAX_AGE: {
      STATIC: 86400,    // 24 hours
      DYNAMIC: 300,     // 5 minutes
      REALTIME: 60,     // 1 minute
      NO_CACHE: 0
    },
    CACHE_CONTROL: {
      PUBLIC: 'public',
      PRIVATE: 'private',
      NO_CACHE: 'no-cache',
      NO_STORE: 'no-store'
    }
  } as const,

  // API error codes
  ERROR_CODES: {
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    AUTHENTICATION_ERROR: 'AUTHENTICATION_ERROR',
    AUTHORIZATION_ERROR: 'AUTHORIZATION_ERROR',
    NOT_FOUND: 'NOT_FOUND',
    CONFLICT: 'CONFLICT',
    RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
    INTERNAL_ERROR: 'INTERNAL_ERROR',
    EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
    DATABASE_ERROR: 'DATABASE_ERROR',
    NETWORK_ERROR: 'NETWORK_ERROR',
    TIMEOUT_ERROR: 'TIMEOUT_ERROR',
    QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
    MAINTENANCE_MODE: 'MAINTENANCE_MODE'
  } as const,

  // API middleware
  MIDDLEWARE: {
    AUTH: 'auth',
    RATE_LIMIT: 'rateLimit',
    CORS: 'cors',
    COMPRESSION: 'compression',
    LOGGING: 'logging',
    VALIDATION: 'validation',
    CACHE: 'cache',
    ERROR_HANDLER: 'errorHandler'
  } as const,

  // WebSocket events
  WEBSOCKET_EVENTS: {
    CONNECT: 'connect',
    DISCONNECT: 'disconnect',
    TRAFFIC_UPDATE: 'traffic_update',
    INCIDENT_ALERT: 'incident_alert',
    PREDICTION_UPDATE: 'prediction_update',
    SYSTEM_ALERT: 'system_alert',
    USER_NOTIFICATION: 'user_notification',
    REAL_TIME_DATA: 'real_time_data'
  } as const,

  // GraphQL schemas
  GRAPHQL: {
    MAX_DEPTH: 10,
    MAX_COMPLEXITY: 1000,
    INTROSPECTION: true,
    PLAYGROUND: true,
    TRACING: true,
    CACHE_SIZE: '10MB'
  } as const,

  // File upload
  FILE_UPLOAD: {
    MAX_SIZE: 10485760, // 10MB
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/csv'],
    UPLOAD_PATH: '/uploads',
    TEMP_PATH: '/tmp/uploads',
    RETENTION: 604800000 // 7 days
  } as const,

  // API documentation
  DOCUMENTATION: {
    SWAGGER: {
      ENABLED: true,
      PATH: '/api-docs',
      TITLE: 'Smart City Traffic Optimizer API',
      VERSION: '1.0.0',
      DESCRIPTION: 'API for managing smart city traffic optimization'
    },
    OPENAPI: {
      VERSION: '3.0.0',
      FORMAT: 'json',
      VALIDATE: true
    }
  } as const,

  // API testing
  TESTING: {
    MOCK_DATA: true,
    RESPONSE_DELAY: 0,
    ERROR_SIMULATION: false,
    LOAD_TESTING: {
      CONCURRENT_USERS: 100,
      RAMP_UP_TIME: 30,
      TEST_DURATION: 300,
      THINK_TIME: 1000
    }
  } as const
} as const;

// API request/response schemas
export const API_SCHEMAS = {
  PAGINATION_SCHEMA: {
    type: 'object',
    properties: {
      page: { type: 'integer', minimum: 1, default: 1 },
      limit: { type: 'integer', minimum: 1, maximum: 1000, default: 20 },
      sort: { type: 'string' },
      order: { type: 'string', enum: ['asc', 'desc'] },
      filters: { type: 'object' }
    }
  },

  ERROR_RESPONSE_SCHEMA: {
    type: 'object',
    required: ['status', 'error'],
    properties: {
      status: { type: 'string', enum: ['error'] },
      error: {
        type: 'object',
        required: ['code', 'message'],
        properties: {
          code: { type: 'string' },
          message: { type: 'string' },
          details: { type: 'object' },
          timestamp: { type: 'string', format: 'date-time' },
          requestId: { type: 'string' },
          path: { type: 'string' },
          method: { type: 'string' }
        }
      }
    }
  },

  SUCCESS_RESPONSE_SCHEMA: {
    type: 'object',
    required: ['status', 'data'],
    properties: {
      status: { type: 'string', enum: ['success'] },
      data: { type: 'object' },
      message: { type: 'string' },
      timestamp: { type: 'string', format: 'date-time' },
      requestId: { type: 'string' }
    }
  },

  PAGINATED_RESPONSE_SCHEMA: {
    type: 'object',
    required: ['status', 'data', 'pagination'],
    properties: {
      status: { type: 'string', enum: ['success'] },
      data: { type: 'array' },
      pagination: {
        type: 'object',
        required: ['page', 'limit', 'total', 'totalPages'],
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          totalPages: { type: 'integer' },
          hasNext: { type: 'boolean' },
          hasPrev: { type: 'boolean' }
        }
      },
      timestamp: { type: 'string', format: 'date-time' },
      requestId: { type: 'string' }
    }
  }
} as const;

// API authentication schemes
export const AUTH_SCHEMES = {
  JWT: {
    TYPE: 'Bearer',
    HEADER: 'Authorization',
    COOKIE: 'jwt_token',
    REFRESH_COOKIE: 'refresh_token'
  },
  API_KEY: {
    HEADER: 'X-API-Key',
    QUERY_PARAM: 'api_key'
  },
  BASIC: {
    HEADER: 'Authorization',
    TYPE: 'Basic'
  },
  OAUTH2: {
    HEADER: 'Authorization',
    TYPE: 'Bearer',
    SCOPES: ['read', 'write', 'admin']
  }
} as const;
