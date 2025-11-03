// IoT and sensor type definitions
export type SensorType = 'traffic' | 'weather' | 'air_quality' | 'noise' | 'vibration' | 'camera' | 'radar' | 'lidar' | 'infrared' | 'ultrasonic' | 'gps' | 'accelerometer' | 'gyroscope' | 'magnetometer' | 'pressure' | 'temperature' | 'humidity' | 'light' | 'proximity';

export type DeviceType = 'sensor' | 'actuator' | 'gateway' | 'edge_computer' | 'smart_light' | 'traffic_signal' | 'variable_sign' | 'camera' | 'speaker' | 'display' | 'charging_station' | 'parking_meter';

export type ConnectivityType = 'wifi' | 'bluetooth' | 'zigbee' | 'lora' | 'nb_iot' | 'lte_m' | '5g' | 'satellite' | 'wired' | 'powerline' | 'mesh';

export type PowerSource = 'grid' | 'battery' | 'solar' | 'wind' | 'kinetic' | 'rf_harvesting' | 'thermal';

export type DeviceStatus = 'online' | 'offline' | 'maintenance' | 'faulty' | 'sleeping' | 'booting' | 'updating' | 'calibrating';

export type DataFormat = 'json' | 'xml' | 'csv' | 'binary' | 'protobuf' | 'avro' | 'parquet';

export interface IoTDevice {
  id: string;
  name: string;
  type: DeviceType;
  model: string;
  manufacturer: string;
  serialNumber: string;
  firmwareVersion: string;
  hardwareVersion: string;
  location: {
    latitude: number;
    longitude: number;
    altitude?: number;
    address?: string;
    zone: string;
    installation: {
      pole?: string;
      height?: number; // meters
      orientation?: number; // degrees
    };
  };
  connectivity: {
    type: ConnectivityType;
    macAddress: string;
    ipAddress?: string;
    gateway: string;
    signalStrength: number; // dBm
    bandwidth: number; // Mbps
    latency: number; // ms
  };
  power: {
    source: PowerSource;
    batteryLevel?: number; // percentage
    voltage: number; // V
    current: number; // A
    powerConsumption: number; // W
    backupBattery?: {
      capacity: number; // mAh
      voltage: number; // V
      lastReplaced: Date;
    };
  };
  sensors: Sensor[];
  actuators?: Actuator[];
  status: DeviceStatus;
  lastSeen: Date;
  uptime: number; // seconds
  health: {
    cpuUsage: number; // percentage
    memoryUsage: number; // percentage
    storageUsage: number; // percentage
    temperature: number; // Celsius
    errorCount: number;
    warningCount: number;
  };
  configuration: DeviceConfig;
  maintenance: {
    lastMaintenance: Date;
    nextMaintenance: Date;
    schedule: string;
    technician: string;
  };
  security: {
    encryption: boolean;
    authentication: string;
    certificates: {
      ca: string;
      device: string;
      expiresAt: Date;
    };
  };
  metadata: {
    installedAt: Date;
    warranty: Date;
    cost: number;
    depreciation: number;
    tags: string[];
  };
}

export interface Sensor {
  id: string;
  deviceId: string;
  type: SensorType;
  name: string;
  description: string;
  specifications: {
    range: {
      min: number;
      max: number;
      unit: string;
    };
    accuracy: number; // percentage or absolute value
    precision: number;
    resolution: number;
    samplingRate: number; // Hz
    responseTime: number; // ms
    operatingConditions: {
      temperature: {
        min: number;
        max: number;
        unit: string;
      };
      humidity: {
        min: number;
        max: number;
        unit: string;
      };
    };
  };
  calibration: {
    lastCalibrated: Date;
    nextCalibration: Date;
    method: string;
    reference: string;
    offset: number;
    scale: number;
  };
  data: {
    format: DataFormat;
    schema: Record<string, any>;
    compression?: string;
    encryption?: string;
  };
  status: 'operational' | 'maintenance' | 'faulty' | 'calibrating';
  lastReading: Date;
  readingsCount: number;
  errorRate: number;
}

export interface Actuator {
  id: string;
  deviceId: string;
  type: 'signal' | 'light' | 'speaker' | 'display' | 'valve' | 'motor' | 'relay' | 'servo';
  name: string;
  description: string;
  specifications: {
    controlType: 'digital' | 'analog' | 'pwm';
    range: {
      min: number;
      max: number;
      unit: string;
    };
    speed: number; // operations per second
    power: number; // W
    responseTime: number; // ms
  };
  state: {
    current: any;
    target?: any;
    lastChanged: Date;
    transitions: number;
  };
  commands: {
    name: string;
    parameters: Record<string, any>;
    response: Record<string, any>;
  }[];
  safety: {
    emergencyStop: boolean;
    timeout: number; // seconds
    limits: {
      min: number;
      max: number;
    };
  };
  status: 'operational' | 'maintenance' | 'faulty' | 'moving';
}

export interface DeviceConfig {
  id: string;
  deviceId: string;
  version: string;
  settings: Record<string, any>;
  schedules: {
    name: string;
    type: 'interval' | 'cron' | 'event';
    expression: string;
    action: string;
    parameters: Record<string, any>;
  }[];
  alerts: {
    condition: string;
    threshold: any;
    severity: 'low' | 'medium' | 'high' | 'critical';
    action: 'notify' | 'shutdown' | 'restart' | 'maintenance';
  }[];
  dataRetention: {
    raw: number; // days
    aggregated: number; // days
    compressed: number; // days
  };
  security: {
    passwordPolicy: string;
    sessionTimeout: number;
    failedLoginAttempts: number;
  };
  network: {
    protocols: string[];
    ports: number[];
    firewall: {
      rules: {
        source: string;
        destination: string;
        action: 'allow' | 'deny';
      }[];
    };
  };
}

export interface SensorReading {
  id: string;
  sensorId: string;
  deviceId: string;
  timestamp: Date;
  value: any;
  unit: string;
  quality: {
    signal: number; // percentage
    accuracy: number; // percentage
    confidence: number; // percentage
  };
  metadata: {
    location?: {
      latitude: number;
      longitude: number;
    };
    conditions: {
      temperature: number;
      humidity: number;
      pressure: number;
    };
    calibration: {
      applied: boolean;
      offset: number;
      scale: number;
    };
  };
  raw: any; // original unprocessed data
  processed: any; // processed/cleaned data
  aggregated?: {
    interval: string; // '1m', '5m', '1h', etc.
    count: number;
    min: number;
    max: number;
    avg: number;
    std: number;
  };
}

export interface IoTNetwork {
  id: string;
  name: string;
  type: 'mesh' | 'star' | 'tree' | 'hybrid';
  protocol: ConnectivityType;
  devices: IoTDevice[];
  gateways: Gateway[];
  topology: {
    nodes: string[]; // device IDs
    edges: {
      source: string;
      target: string;
      quality: number;
      latency: number;
    }[];
  };
  performance: {
    coverage: number; // percentage
    reliability: number; // percentage
    latency: number; // ms
    throughput: number; // Mbps
    packetLoss: number; // percentage
  };
  security: {
    encryption: string;
    authentication: string;
    accessControl: string;
  };
  management: {
    monitoring: boolean;
    alerting: boolean;
    autoHealing: boolean;
    loadBalancing: boolean;
  };
}

export interface Gateway {
  id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
    coverage: number; // meters
  };
  connectivity: {
    upstream: ConnectivityType;
    downstream: ConnectivityType;
  };
  capacity: {
    devices: number;
    throughput: number; // Mbps
    storage: number; // GB
  };
  processing: {
    cpu: string;
    memory: number; // GB
    edgeComputing: boolean;
  };
  status: DeviceStatus;
  connectedDevices: number;
  dataFlow: {
    incoming: number; // bytes/second
    outgoing: number; // bytes/second
    processed: number; // messages/second
  };
}

export interface EdgeComputingNode {
  id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
    coverage: number; // meters
  };
  hardware: {
    cpu: string;
    gpu?: string;
    memory: number; // GB
    storage: number; // GB
  };
  software: {
    os: string;
    runtime: string;
    frameworks: string[];
  };
  models: {
    deployed: string[]; // model IDs
    running: string[];
    performance: Record<string, number>;
  };
  data: {
    localStorage: number; // GB used
    cache: {
      size: number; // GB
      hitRate: number; // percentage
    };
  };
  network: {
    bandwidth: number; // Mbps
    latency: number; // ms
    connections: number;
  };
  status: DeviceStatus;
  uptime: number; // seconds
  health: {
    cpuUsage: number;
    memoryUsage: number;
    temperature: number;
    errorRate: number;
  };
}

export interface IoTDataStream {
  id: string;
  name: string;
  source: string; // device or sensor ID
  destination: string; // service or storage endpoint
  format: DataFormat;
  protocol: 'mqtt' | 'http' | 'websocket' | 'kafka' | 'nats' | 'rabbitmq';
  quality: {
    reliability: number; // percentage
    latency: number; // ms
    throughput: number; // messages/second
    dataLoss: number; // percentage
  };
  processing: {
    filters: string[];
    transformations: string[];
    aggregations: string[];
    routing: string[];
  };
  security: {
    encryption: boolean;
    authentication: boolean;
    authorization: string;
  };
  monitoring: {
    enabled: boolean;
    metrics: string[];
    alerts: {
      condition: string;
      threshold: any;
      action: string;
    }[];
  };
  status: 'active' | 'paused' | 'stopped' | 'error';
  createdAt: Date;
}

export interface FirmwareUpdate {
  id: string;
  deviceId: string;
  version: string;
  size: number; // bytes
  checksum: string;
  compatibility: string[];
  changes: string[];
  priority: 'low' | 'medium' | 'high' | 'critical';
  schedule: {
    startTime: Date;
    endTime: Date;
    maintenanceWindow: boolean;
  };
  rollout: {
    strategy: 'immediate' | 'gradual' | 'canary' | 'scheduled';
    batchSize: number;
    rollback: boolean;
  };
  status: 'pending' | 'downloading' | 'installing' | 'verifying' | 'completed' | 'failed';
  progress: number; // percentage
  logs: string[];
}

export interface IoTDashboard {
  id: string;
  name: string;
  description: string;
  widgets: Widget[];
  layout: {
    columns: number;
    rows: number;
    widgets: {
      id: string;
      x: number;
      y: number;
      width: number;
      height: number;
    }[];
  };
  filters: {
    devices: string[];
    sensors: string[];
    timeRange: {
      start: Date;
      end: Date;
    };
    locations: string[];
  };
  refreshInterval: number; // seconds
  permissions: {
    view: string[];
    edit: string[];
    share: string[];
  };
}

export interface Widget {
  id: string;
  type: 'chart' | 'gauge' | 'map' | 'table' | 'alert' | 'status' | 'control';
  title: string;
  dataSource: {
    type: 'sensor' | 'device' | 'stream' | 'api';
    query: string;
    refresh: number; // seconds
  };
  configuration: Record<string, any>;
  styling: {
    theme: string;
    colors: string[];
    size: {
      width: number;
      height: number;
    };
  };
}
