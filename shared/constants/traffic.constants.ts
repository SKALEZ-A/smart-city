// Traffic-related constants
export const TRAFFIC_CONSTANTS = {
  // Congestion levels
  CONGESTION_LEVELS: {
    NONE: 'none',
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    SEVERE: 'severe',
    CRITICAL: 'critical'
  } as const,

  // Vehicle types
  VEHICLE_TYPES: {
    CAR: 'car',
    TRUCK: 'truck',
    BUS: 'bus',
    MOTORCYCLE: 'motorcycle',
    BICYCLE: 'bicycle',
    PEDESTRIAN: 'pedestrian',
    EMERGENCY: 'emergency',
    AUTONOMOUS: 'autonomous',
    ELECTRIC: 'electric'
  } as const,

  // Traffic flow directions
  DIRECTIONS: {
    NORTH: 'north',
    SOUTH: 'south',
    EAST: 'east',
    WEST: 'west',
    NORTHEAST: 'northeast',
    NORTHWEST: 'northwest',
    SOUTHEAST: 'southeast',
    SOUTHWEST: 'southwest'
  } as const,

  // Signal states
  SIGNAL_STATES: {
    RED: 'red',
    YELLOW: 'yellow',
    GREEN: 'green',
    FLASHING_RED: 'flashing_red',
    FLASHING_YELLOW: 'flashing_yellow',
    FLASHING_GREEN: 'flashing_green',
    OFF: 'off',
    MAINTENANCE: 'maintenance'
  } as const,

  // Lane types
  LANE_TYPES: {
    THROUGH: 'through',
    LEFT_TURN: 'left_turn',
    RIGHT_TURN: 'right_turn',
    U_TURN: 'u_turn',
    BICYCLE: 'bicycle',
    BUS: 'bus',
    HOV: 'hov',
    EMERGENCY: 'emergency',
    REVERSIBLE: 'reversible'
  } as const,

  // Intersection types
  INTERSECTION_TYPES: {
    SIGNALIZED: 'signalized',
    ROUNDABOUT: 'roundabout',
    STOP_SIGN: 'stop_sign',
    YIELD_SIGN: 'yield_sign',
    TRAFFIC_CIRCLE: 'traffic_circle',
    NO_CONTROL: 'no_control'
  } as const,

  // Speed limits (km/h)
  SPEED_LIMITS: {
    HIGHWAY: 100,
    URBAN: 50,
    RESIDENTIAL: 30,
    SCHOOL_ZONE: 20,
    CONSTRUCTION: 40
  } as const,

  // Traffic volume thresholds
  TRAFFIC_THRESHOLDS: {
    LIGHT: 500,      // vehicles per hour
    MODERATE: 1000,
    HEAVY: 1500,
    CONGESTED: 2000,
    SEVERE: 2500
  } as const,

  // Congestion factors
  CONGESTION_FACTORS: {
    SPEED_RATIO_THRESHOLD: 0.7,    // Speed ratio for congestion detection
    QUEUE_LENGTH_FACTOR: 50,       // Meters per vehicle in queue
    OCCUPANCY_THRESHOLD: 0.25,     // Occupancy threshold for congestion
    DENSITY_THRESHOLD: 30          // Vehicles per km for congestion
  } as const,

  // Time constants
  TIME_CONSTANTS: {
    PEAK_HOURS: {
      MORNING_START: 7,
      MORNING_END: 9,
      EVENING_START: 16,
      EVENING_END: 19
    },
    SIGNAL_CYCLE: {
      MIN: 60,     // seconds
      MAX: 180,
      DEFAULT: 120
    },
    PREDICTION_HORIZON: {
      SHORT: 15,   // minutes
      MEDIUM: 60,
      LONG: 240
    }
  } as const,

  // Environmental factors
  ENVIRONMENTAL_IMPACT: {
    EMISSIONS_FACTOR: {
      DIESEL: 2.68,    // kg CO2 per liter
      GASOLINE: 2.31,
      ELECTRIC: 0.0
    },
    FUEL_CONSUMPTION: {
      IDLE: 0.5,       // liters per hour
      STOP_AND_GO: 1.2,
      STEADY: 0.8
    }
  } as const,

  // Safety thresholds
  SAFETY_THRESHOLDS: {
    MINIMUM_HEADWAY: 2.0,        // seconds
    SAFE_FOLLOWING_DISTANCE: 50, // meters at 50 km/h
    ACCIDENT_RESPONSE_TIME: 300, // seconds
    EMERGENCY_CLEARANCE: 600     // seconds
  } as const,

  // Incident severity levels
  INCIDENT_SEVERITY: {
    LOW: {
      RESPONSE_TIME: 1800,    // 30 minutes
      IMPACT_RADIUS: 100,     // meters
      TRAFFIC_IMPACT: 0.2     // 20% capacity reduction
    },
    MEDIUM: {
      RESPONSE_TIME: 900,     // 15 minutes
      IMPACT_RADIUS: 500,
      TRAFFIC_IMPACT: 0.5
    },
    HIGH: {
      RESPONSE_TIME: 300,     // 5 minutes
      IMPACT_RADIUS: 1000,
      TRAFFIC_IMPACT: 0.8
    },
    CRITICAL: {
      RESPONSE_TIME: 60,      // 1 minute
      IMPACT_RADIUS: 2000,
      TRAFFIC_IMPACT: 1.0     // complete closure
    }
  } as const,

  // Route optimization
  ROUTE_OPTIMIZATION: {
    MAX_ALTERNATIVES: 3,
    TOLL_PENALTY: 1.5,           // multiplier for toll roads
    HIGHWAY_PREFERENCE: 1.2,     // preference multiplier
    TIME_WEIGHT: 0.6,            // weight for travel time vs distance
    DISTANCE_WEIGHT: 0.4,
    SAFETY_WEIGHT: 0.3,
    ENVIRONMENTAL_WEIGHT: 0.1
  } as const,

  // Traffic prediction
  PREDICTION_CONSTANTS: {
    CONFIDENCE_THRESHOLDS: {
      HIGH: 0.8,
      MEDIUM: 0.6,
      LOW: 0.4
    },
    ACCURACY_TARGETS: {
      SPEED: 0.85,     // 85% accuracy
      VOLUME: 0.80,
      CONGESTION: 0.75
    },
    MODEL_UPDATE_FREQUENCY: 3600, // seconds (1 hour)
    HISTORICAL_DATA_MINIMUM: 168  // hours (1 week)
  } as const,

  // Data collection intervals
  DATA_INTERVALS: {
    REAL_TIME: 30,        // seconds
    HIGH_FREQUENCY: 60,   // seconds
    MEDIUM_FREQUENCY: 300, // 5 minutes
    LOW_FREQUENCY: 3600   // 1 hour
  } as const,

  // Quality thresholds
  QUALITY_THRESHOLDS: {
    DATA_COMPLETENESS: 0.95,    // 95% data availability
    SIGNAL_STRENGTH: -80,       // dBm for sensor connectivity
    ACCURACY_TOLERANCE: 0.05,   // 5% error tolerance
    LATENCY_MAXIMUM: 5000       // milliseconds
  } as const,

  // Emergency vehicle priorities
  EMERGENCY_PRIORITIES: {
    FIRE: {
      RESPONSE_TIME: 300,       // seconds
      SIGNAL_PREEMPTION: true,
      ROUTE_PRIORITY: 'highest'
    },
    AMBULANCE: {
      RESPONSE_TIME: 480,
      SIGNAL_PREEMPTION: true,
      ROUTE_PRIORITY: 'high'
    },
    POLICE: {
      RESPONSE_TIME: 300,
      SIGNAL_PREEMPTION: true,
      ROUTE_PRIORITY: 'high'
    }
  } as const
} as const;

// Derived constants for calculations
export const TRAFFIC_CALCULATIONS = {
  // Speed conversion factors
  SPEED_CONVERSIONS: {
    KMH_TO_MPH: 0.621371,
    MPH_TO_KMH: 1.60934,
    MS_TO_KMH: 3.6,
    KMH_TO_MS: 1 / 3.6
  },

  // Distance calculations
  DISTANCE_CALCULATIONS: {
    EARTH_RADIUS_KM: 6371,
    SAFE_FOLLOWING_DISTANCE: (speed: number) => speed * 0.028, // seconds * speed
    STOPPING_DISTANCE: (speed: number) => (speed * speed) / (250 * 0.7), // rough estimate
  },

  // Traffic flow calculations
  FLOW_CALCULATIONS: {
    DENSITY_FROM_OCCUPANCY: (occupancy: number, avgLength: number = 5) =>
      occupancy / (avgLength / 1000), // vehicles per km
    SPEED_FROM_DENSITY: (density: number, maxDensity: number = 150, freeFlowSpeed: number = 60) =>
      freeFlowSpeed * (1 - density / maxDensity),
    CAPACITY_ESTIMATION: (lanes: number, speed: number) =>
      lanes * (speed / 50) * 1800 // vehicles per hour
  },

  // Emission calculations
  EMISSION_CALCULATIONS: {
    CO2_PER_LITER_DIESEL: 2.68,
    CO2_PER_LITER_GASOLINE: 2.31,
    FUEL_CONSUMPTION_RATE: (speed: number, acceleration: number = 0) => {
      const baseConsumption = 0.08; // liters per km
      const speedFactor = speed > 0 ? Math.max(0.5, speed / 50) : 1;
      const accelFactor = 1 + Math.abs(acceleration) * 0.1;
      return baseConsumption * speedFactor * accelFactor;
    }
  },

  // Signal timing calculations
  SIGNAL_CALCULATIONS: {
    WEBSTER_OPTIMIZATION: (flows: number[], saturations: number[]) => {
      const totalFlow = flows.reduce((sum, flow) => sum + flow, 0);
      const maxSaturation = Math.max(...saturations);
      const cycleLength = Math.min(180, Math.max(60,
        (1.5 * 3.6 + 5) / (1 - maxSaturation)
      ));
      return {
        cycleLength,
        greenTimes: flows.map(flow => (flow / totalFlow) * (cycleLength - 12))
      };
    },

    CRITICAL_LANE_ANALYSIS: (approachFlows: number[], laneConfigs: any[]) => {
      // Simplified critical lane volume calculation
      return Math.max(...approachFlows);
    }
  }
} as const;

// Validation rules for traffic data
export const TRAFFIC_VALIDATION_RULES = {
  SPEED: {
    MIN: 0,
    MAX: 200, // km/h
    REASONABLE_RANGE: [0, 150]
  },
  VOLUME: {
    MIN: 0,
    MAX: 10000, // vehicles per hour
    REASONABLE_MAX: 5000
  },
  OCCUPANCY: {
    MIN: 0,
    MAX: 1,
    REASONABLE_RANGE: [0, 0.95]
  },
  DENSITY: {
    MIN: 0,
    MAX: 300, // vehicles per km
    REASONABLE_MAX: 200
  },
  QUEUE_LENGTH: {
    MIN: 0,
    MAX: 5000, // meters
    REASONABLE_MAX: 2000
  },
  TRAVEL_TIME: {
    MIN: 0,
    MAX: 7200, // seconds (2 hours)
    REASONABLE_MAX: 3600 // 1 hour
  }
} as const;

// Default configurations
export const TRAFFIC_DEFAULTS = {
  PREDICTION_HORIZON: 15, // minutes
  SIGNAL_CYCLE_LENGTH: 120, // seconds
  MIN_GREEN_TIME: 10, // seconds
  MAX_GREEN_TIME: 90, // seconds
  YELLOW_TIME: 4, // seconds
  ALL_RED_TIME: 2, // seconds
  PEDESTRIAN_WALK_TIME: 7, // seconds
  PEDESTRIAN_CLEAR_TIME: 10, // seconds
  DETECTOR_LOOP_LENGTH: 6, // meters
  SATURATION_FLOW_RATE: 1800, // vehicles per hour per lane
  MINIMUM_HEADWAY: 2.0, // seconds
  STARTUP_LOST_TIME: 2.0, // seconds
  EXTENSION_LOST_TIME: 1.0, // seconds
  QUEUE_DISCHARGE_RATE: 1800, // vehicles per hour
  CRITICAL_GAP: 4.5, // seconds
  FOLLOW_UP_TIME: 2.5 // seconds
} as const;
