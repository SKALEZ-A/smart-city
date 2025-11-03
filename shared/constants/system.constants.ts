// System and infrastructure constants
export const SYSTEM_CONSTANTS = {
  // System status levels
  STATUS_LEVELS: {
    OPERATIONAL: 'operational',
    DEGRADED: 'degraded',
    MAINTENANCE: 'maintenance',
    OUTAGE: 'outage',
    UNKNOWN: 'unknown'
  } as const,

  // Component status levels
  COMPONENT_STATUS: {
    HEALTHY: 'healthy',
    WARNING: 'warning',
    CRITICAL: 'critical',
    UNKNOWN: 'unknown',
    MAINTENANCE: 'maintenance'
  } as const,

  // Environment types
  ENVIRONMENTS: {
    DEVELOPMENT: 'development',
    STAGING: 'staging',
    PRODUCTION: 'production',
    TESTING: 'testing',
    DEMO: 'demo'
  } as const,

  // Deployment types
  DEPLOYMENT_TYPES: {
    BLUE_GREEN: 'blue_green',
    ROLLING: 'rolling',
    CANARY: 'canary',
    RECREATE: 'recreate',
    STATEFUL: 'stateful'
  } as const,

  // Scaling types
  SCALING_TYPES: {
    HORIZONTAL: 'horizontal',
    VERTICAL: 'vertical',
    AUTO: 'auto',
    MANUAL: 'manual'
  } as const,

  // Component types
  COMPONENT_TYPES: {
    API: 'api',
    DATABASE: 'database',
    CACHE: 'cache',
    QUEUE: 'queue',
    STORAGE: 'storage',
    NETWORK: 'network',
    COMPUTE: 'compute',
    LOAD_BALANCER: 'load_balancer',
    MONITORING: 'monitoring',
    LOGGING: 'logging'
  } as const,

  // Service ports
  PORTS: {
    API_GATEWAY: 8000,
    TRAFFIC_API: 8001,
    AUTH_SERVICE: 8002,
    ANALYTICS_SERVICE: 8003,
    NOTIFICATION_SERVICE: 8004,
    IOT_GATEWAY: 8005,
    MONITORING: 9090,
    GRAFANA: 3000,
    PROMETHEUS: 9090,
    REDIS: 6379,
    POSTGRESQL: 5432,
    MONGODB: 27017,
    ELASTICSEARCH: 9200,
    RABBITMQ: 5672,
    KAFKA: 9092
  } as const,

  // Database configurations
  DATABASE: {
    CONNECTION_POOL: {
      MIN: 2,
      MAX: 20,
      IDLE_TIMEOUT: 30000,
      ACQUIRE_TIMEOUT: 60000
    },
    RETRY: {
      ATTEMPTS: 3,
      DELAY: 1000,
      BACKOFF: 2
    },
    MIGRATION: {
      TIMEOUT: 300000, // 5 minutes
      LOCK_TIMEOUT: 60000
    }
  } as const,

  // Cache configurations
  CACHE: {
    TTL: {
      SHORT: 300,    // 5 minutes
      MEDIUM: 3600,  // 1 hour
      LONG: 86400,   // 24 hours
      FOREVER: -1
    },
    STRATEGIES: {
      LRU: 'lru',
      LFU: 'lfu',
      FIFO: 'fifo',
      RANDOM: 'random'
    }
  } as const,

  // Message queue configurations
  QUEUE: {
    RETRY_POLICY: {
      MAX_ATTEMPTS: 3,
      BACKOFF_MULTIPLIER: 2,
      INITIAL_DELAY: 1000,
      MAX_DELAY: 30000
    },
    DEAD_LETTER_QUEUE: {
      ENABLED: true,
      MAX_RETRIES: 5,
      RETENTION: 604800 // 7 days
    },
    PRIORITY_LEVELS: {
      HIGH: 10,
      MEDIUM: 5,
      LOW: 1
    }
  } as const,

  // Security configurations
  SECURITY: {
    JWT: {
      ALGORITHM: 'HS256',
      EXPIRATION: 3600, // 1 hour
      REFRESH_EXPIRATION: 2592000, // 30 days
      ISSUER: 'smart-city-traffic-optimizer',
      AUDIENCE: 'traffic-api'
    },
    PASSWORD: {
      MIN_LENGTH: 8,
      REQUIRE_UPPERCASE: true,
      REQUIRE_LOWERCASE: true,
      REQUIRE_NUMBERS: true,
      REQUIRE_SYMBOLS: true,
      PREVENT_REUSE: 5
    },
    RATE_LIMITING: {
      WINDOW: 900000, // 15 minutes
      MAX_REQUESTS: 1000,
      BLOCK_DURATION: 3600000 // 1 hour
    },
    CORS: {
      ALLOWED_ORIGINS: ['http://localhost:3000', 'https://app.smartcitytraffic.com'],
      ALLOWED_METHODS: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      ALLOWED_HEADERS: ['Content-Type', 'Authorization', 'X-Requested-With'],
      MAX_AGE: 86400 // 24 hours
    }
  } as const,

  // Monitoring configurations
  MONITORING: {
    METRICS: {
      INTERVAL: 15000, // 15 seconds
      RETENTION: 2592000, // 30 days
      AGGREGATION: {
        RAW: 3600000,     // 1 hour
        HOURLY: 86400000, // 24 hours
        DAILY: 604800000  // 7 days
      }
    },
    ALERTING: {
      CHANNELS: ['email', 'sms', 'slack', 'webhook'],
      ESCALATION: {
        WARNING: 300000,   // 5 minutes
        CRITICAL: 60000,   // 1 minute
        RESOLVE: 1800000   // 30 minutes
      }
    },
    LOGGING: {
      LEVELS: ['debug', 'info', 'warning', 'error', 'critical'],
      FORMAT: 'json',
      RETENTION: 2592000, // 30 days
      ROTATION: 'daily'
    }
  } as const,

  // Performance thresholds
  PERFORMANCE_THRESHOLDS: {
    RESPONSE_TIME: {
      API: 2000,      // ms
      DATABASE: 100,  // ms
      CACHE: 10       // ms
    },
    THROUGHPUT: {
      API: 1000,      // requests/second
      DATABASE: 10000, // queries/second
      CACHE: 50000    // operations/second
    },
    ERROR_RATE: {
      API: 0.01,      // 1%
      DATABASE: 0.001, // 0.1%
      CACHE: 0.0001   // 0.01%
    },
    AVAILABILITY: {
      API: 0.999,     // 99.9%
      DATABASE: 0.9999, // 99.99%
      CACHE: 0.999    // 99.9%
    }
  } as const,

  // Resource limits
  RESOURCE_LIMITS: {
    CPU: {
      SOFT: 80, // percentage
      HARD: 95
    },
    MEMORY: {
      SOFT: 85, // percentage
      HARD: 95
    },
    DISK: {
      SOFT: 80, // percentage
      HARD: 90
    },
    NETWORK: {
      BANDWIDTH: 1000, // Mbps
      LATENCY: 50      // ms
    }
  } as const,

  // Backup configurations
  BACKUP: {
    SCHEDULE: '0 2 * * *', // Daily at 2 AM
    RETENTION: {
      DAILY: 30,   // days
      WEEKLY: 12,  // weeks
      MONTHLY: 24  // months
    },
    COMPRESSION: 'gzip',
    ENCRYPTION: 'AES256',
    VERIFICATION: true,
    OFFSITE: true
  } as const,

  // Scaling configurations
  SCALING: {
    AUTO: {
      ENABLED: true,
      METRICS: ['cpu', 'memory', 'requests'],
      THRESHOLDS: {
        SCALE_UP: 80,   // percentage
        SCALE_DOWN: 30
      },
      COOLDOWN: 300,    // seconds
      MIN_INSTANCES: 2,
      MAX_INSTANCES: 20
    },
    MANUAL: {
      STEP_SIZE: 1,
      MAX_STEP: 5
    }
  } as const,

  // Integration configurations
  INTEGRATIONS: {
    WEBHOOK: {
      TIMEOUT: 30000, // ms
      RETRIES: 3,
      SIGNATURE_VERIFICATION: true
    },
    API: {
      VERSION: 'v1',
      TIMEOUT: 30000,
      RETRIES: 3,
      CIRCUIT_BREAKER: {
        FAILURE_THRESHOLD: 5,
        RECOVERY_TIMEOUT: 60000,
        MONITORING_PERIOD: 10000
      }
    },
    STREAMING: {
      BATCH_SIZE: 1000,
      FLUSH_INTERVAL: 5000, // ms
      COMPRESSION: 'snappy',
      PARTITIONING: 'round_robin'
    }
  } as const,

  // Maintenance configurations
  MAINTENANCE: {
    SCHEDULE: {
      WEEKLY: '0 3 * * 0',     // Sunday 3 AM
      MONTHLY: '0 4 1 * *',    // First day of month 4 AM
      QUARTERLY: '0 5 1 */3 *' // First day of quarter 5 AM
    },
    DURATION: {
      MINOR: 1800000,   // 30 minutes
      MAJOR: 14400000,  // 4 hours
      CRITICAL: 43200000 // 12 hours
    },
    NOTIFICATION: {
      ADVANCE: 604800000, // 1 week
      REMINDER: 86400000,  // 24 hours
      START: 3600000       // 1 hour
    }
  } as const,

  // Disaster recovery configurations
  DISASTER_RECOVERY: {
    RTO: 3600000, // 1 hour Recovery Time Objective
    RPO: 300000,  // 5 minutes Recovery Point Objective
    BACKUP_REGIONS: ['us-east-1', 'us-west-2', 'eu-west-1'],
    FAILOVER: {
      AUTOMATIC: true,
      HEALTH_CHECKS: 30000, // 30 seconds
      TIMEOUT: 300000       // 5 minutes
    },
    REPLICATION: {
      SYNCHRONOUS: false,
      LAG_TOLERANCE: 5000 // 5 seconds
    }
  } as const
} as const;

// System health check configurations
export const HEALTH_CHECKS = {
  HTTP: {
    TIMEOUT: 5000,
    INTERVAL: 30000,
    FAILURE_THRESHOLD: 3,
    SUCCESS_THRESHOLD: 2
  },
  DATABASE: {
    QUERY: 'SELECT 1',
    TIMEOUT: 3000,
    INTERVAL: 60000
  },
  CACHE: {
    KEY: 'health_check',
    VALUE: 'ok',
    TTL: 60,
    TIMEOUT: 2000
  },
  QUEUE: {
    TIMEOUT: 5000,
    MESSAGE_LIMIT: 10
  },
  EXTERNAL_API: {
    TIMEOUT: 10000,
    RETRY_ATTEMPTS: 2,
    CIRCUIT_BREAKER: true
  }
} as const;

// System resource allocation
export const RESOURCE_ALLOCATION = {
  PRODUCTION: {
    API_INSTANCES: 4,
    WORKER_INSTANCES: 8,
    DATABASE_CONNECTIONS: 100,
    CACHE_MEMORY: '4GB',
    QUEUE_WORKERS: 16
  },
  STAGING: {
    API_INSTANCES: 2,
    WORKER_INSTANCES: 4,
    DATABASE_CONNECTIONS: 50,
    CACHE_MEMORY: '2GB',
    QUEUE_WORKERS: 8
  },
  DEVELOPMENT: {
    API_INSTANCES: 1,
    WORKER_INSTANCES: 2,
    DATABASE_CONNECTIONS: 20,
    CACHE_MEMORY: '1GB',
    QUEUE_WORKERS: 4
  }
} as const;

// System notification templates
export const NOTIFICATION_TEMPLATES = {
  SYSTEM_ALERT: {
    SUBJECT: 'System Alert: {{component}} - {{severity}}',
    BODY: `
System Alert Details:
- Component: {{component}}
- Status: {{status}}
- Severity: {{severity}}
- Message: {{message}}
- Timestamp: {{timestamp}}

Please investigate immediately.
    `
  },
  MAINTENANCE_NOTIFICATION: {
    SUBJECT: 'Scheduled Maintenance: {{component}}',
    BODY: `
Scheduled Maintenance Notification:
- Component: {{component}}
- Start Time: {{startTime}}
- End Time: {{endTime}}
- Impact: {{impact}}
- Description: {{description}}

System will be unavailable during this period.
    `
  },
  PERFORMANCE_ALERT: {
    SUBJECT: 'Performance Alert: {{metric}} Threshold Exceeded',
    BODY: `
Performance Alert:
- Metric: {{metric}}
- Current Value: {{currentValue}}
- Threshold: {{threshold}}
- Component: {{component}}
- Timestamp: {{timestamp}}

Please review system performance.
    `
  }
} as const;
