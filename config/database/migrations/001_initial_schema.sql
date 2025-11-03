-- Smart City Traffic Optimizer Database Schema
-- Migration: 001_initial_schema
-- Created: 2025-11-01
-- Description: Initial database schema with all core tables

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "timescaledb";

-- =====================================================
-- CORE ENTITIES
-- =====================================================

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'traffic_manager')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    phone VARCHAR(20),
    department VARCHAR(100),
    last_login_at TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT FALSE,
    email_verified_at TIMESTAMP WITH TIME ZONE,
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    preferences JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for users
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_created_at ON users(created_at);

-- Intersections table
CREATE TABLE intersections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    type VARCHAR(50) NOT NULL DEFAULT 'signalized' CHECK (type IN ('signalized', 'roundabout', 'stop_sign', 'yield')),
    signals INTEGER DEFAULT 4 CHECK (signals BETWEEN 2 AND 8),
    lanes JSONB DEFAULT '[]',
    connected_roads JSONB DEFAULT '[]',
    traffic_capacity INTEGER DEFAULT 1000,
    current_signal_plan VARCHAR(100),
    emergency_override BOOLEAN DEFAULT FALSE,
    maintenance_mode BOOLEAN DEFAULT FALSE,
    last_maintenance TIMESTAMP WITH TIME ZONE,
    next_maintenance TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Spatial index for intersections
CREATE INDEX idx_intersections_location ON intersections USING GIST (location);
CREATE INDEX idx_intersections_type ON intersections(type);
CREATE INDEX idx_intersections_signals ON intersections(signals);

-- =====================================================
-- TRAFFIC DATA (Time-series)
-- =====================================================

-- Traffic data table (TimescaleDB hypertable)
CREATE TABLE traffic_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intersection_id UUID NOT NULL REFERENCES intersections(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    vehicle_count INTEGER NOT NULL CHECK (vehicle_count >= 0),
    average_speed DECIMAL(5,2) NOT NULL CHECK (average_speed >= 0),
    congestion_level VARCHAR(20) NOT NULL CHECK (congestion_level IN ('low', 'medium', 'high', 'severe')),
    queue_length DECIMAL(6,2) DEFAULT 0 CHECK (queue_length >= 0),
    travel_time INTEGER NOT NULL CHECK (travel_time >= 0),

    -- Weather conditions
    weather_condition VARCHAR(50) DEFAULT 'clear' CHECK (weather_condition IN ('clear', 'rain', 'snow', 'fog', 'wind', 'storm')),
    visibility DECIMAL(6,2) DEFAULT 10000 CHECK (visibility >= 0),
    temperature DECIMAL(4,1) DEFAULT 20,
    humidity DECIMAL(5,2) DEFAULT 50 CHECK (humidity BETWEEN 0 AND 100),
    wind_speed DECIMAL(5,2) DEFAULT 5 CHECK (wind_speed >= 0),
    precipitation DECIMAL(5,2) DEFAULT 0 CHECK (precipitation >= 0),

    -- Vehicle breakdown
    vehicle_types JSONB DEFAULT '{
        "cars": 0,
        "trucks": 0,
        "buses": 0,
        "motorcycles": 0,
        "bicycles": 0,
        "pedestrians": 0
    }',

    -- Lane-specific data
    lane_data JSONB DEFAULT '[]',

    -- Incident detection
    incident_detected BOOLEAN DEFAULT FALSE,
    incident_type VARCHAR(50) CHECK (incident_type IN ('accident', 'construction', 'breakdown', 'emergency', 'congestion', 'weather', 'other')),

    -- Emergency vehicles
    emergency_vehicles JSONB DEFAULT '{
        "ambulance": 0,
        "fire_truck": 0,
        "police": 0,
        "other": 0
    }',

    -- Environmental data
    air_quality_data JSONB DEFAULT '{
        "pm25": 10,
        "pm10": 20,
        "no2": 20,
        "co": 0.5,
        "o3": 30,
        "so2": 5,
        "aqi": 50
    }',
    noise_level DECIMAL(5,1) DEFAULT 65 CHECK (noise_level >= 0),
    energy_consumption DECIMAL(8,2) DEFAULT 0,
    carbon_emissions DECIMAL(8,2) DEFAULT 0,

    -- Predictive data
    predictive_data JSONB DEFAULT '{
        "predictedCongestion": 25,
        "predictedTravelTime": 0,
        "confidence": 80,
        "factors": []
    }',

    -- Metadata
    metadata JSONB DEFAULT '{
        "dataSource": "sensor",
        "processingTime": 0,
        "dataQuality": 90,
        "anomalies": []
    }',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Convert to TimescaleDB hypertable
SELECT create_hypertable('traffic_data', 'timestamp', if_not_exists => TRUE);

-- Indexes for traffic data
CREATE INDEX idx_traffic_data_intersection_timestamp ON traffic_data (intersection_id, timestamp DESC);
CREATE INDEX idx_traffic_data_timestamp ON traffic_data (timestamp DESC);
CREATE INDEX idx_traffic_data_congestion ON traffic_data (congestion_level);
CREATE INDEX idx_traffic_data_incident ON traffic_data (incident_detected) WHERE incident_detected = true;

-- =====================================================
-- INCIDENTS AND EVENTS
-- =====================================================

-- Incidents table
CREATE TABLE incidents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type VARCHAR(50) NOT NULL CHECK (type IN ('accident', 'construction', 'breakdown', 'emergency', 'congestion', 'weather', 'other')),
    description TEXT NOT NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'investigating')),

    -- Location
    location GEOGRAPHY(POINT, 4326),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    intersection_id UUID REFERENCES intersections(id),

    -- Affected areas
    affected_lanes JSONB DEFAULT '[]',
    estimated_duration INTEGER CHECK (estimated_duration > 0), -- minutes
    actual_duration INTEGER CHECK (actual_duration >= 0), -- minutes

    -- Response
    reported_by UUID REFERENCES users(id),
    assigned_to UUID REFERENCES users(id),
    priority INTEGER DEFAULT 1 CHECK (priority BETWEEN 1 AND 100),
    resolution_notes TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES users(id),

    -- Media and evidence
    media_urls JSONB DEFAULT '[]',
    witness_info JSONB,

    -- Impact assessment
    traffic_impact JSONB DEFAULT '{}',
    estimated_cost DECIMAL(10,2),

    -- Metadata
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for incidents
CREATE INDEX idx_incidents_type ON incidents(type);
CREATE INDEX idx_incidents_severity ON incidents(severity);
CREATE INDEX idx_incidents_status ON incidents(status);
CREATE INDEX idx_incidents_location ON incidents USING GIST (location);
CREATE INDEX idx_incidents_created_at ON incidents(created_at DESC);
CREATE INDEX idx_incidents_assigned_to ON incidents(assigned_to);

-- Incident comments table
CREATE TABLE incident_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id),
    comment TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT FALSE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Incident media table
CREATE TABLE incident_media (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
    filename VARCHAR(255) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size INTEGER NOT NULL,
    url VARCHAR(500) NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- PREDICTIONS AND ANALYTICS
-- =====================================================

-- Predictions table
CREATE TABLE predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intersection_id UUID NOT NULL REFERENCES intersections(id) ON DELETE CASCADE,
    prediction_type VARCHAR(50) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    prediction_horizon INTEGER NOT NULL, -- minutes ahead
    predicted_value JSONB NOT NULL,
    confidence DECIMAL(5,2) NOT NULL CHECK (confidence BETWEEN 0 AND 100),
    model_version VARCHAR(50) NOT NULL,
    features_used JSONB DEFAULT '{}',
    actual_value JSONB,
    accuracy DECIMAL(5,2),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for predictions
CREATE INDEX idx_predictions_intersection_timestamp ON predictions (intersection_id, timestamp DESC);
CREATE INDEX idx_predictions_type ON predictions(prediction_type);
CREATE INDEX idx_predictions_model_version ON predictions(model_version);

-- Analytics cache table
CREATE TABLE analytics_cache (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cache_key VARCHAR(255) UNIQUE NOT NULL,
    data JSONB NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- IoT DEVICES AND SENSORS
-- =====================================================

-- IoT devices table
CREATE TABLE iot_devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255),
    type VARCHAR(50) NOT NULL,
    model VARCHAR(100),
    manufacturer VARCHAR(100),
    firmware_version VARCHAR(50),
    hardware_version VARCHAR(50),

    -- Location
    location GEOGRAPHY(POINT, 4326),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    intersection_id UUID REFERENCES intersections(id),

    -- Connectivity
    protocol VARCHAR(20) DEFAULT 'mqtt' CHECK (protocol IN ('mqtt', 'coap', 'http', 'websocket', 'lora', 'sigfox', 'nb_iot')),
    ip_address INET,
    mac_address MACADDR,
    network_info JSONB DEFAULT '{}',

    -- Status
    status VARCHAR(20) DEFAULT 'offline' CHECK (status IN ('online', 'offline', 'maintenance', 'error')),
    battery_level DECIMAL(5,2) CHECK (battery_level BETWEEN 0 AND 100),
    signal_strength DECIMAL(5,2) CHECK (signal_strength BETWEEN 0 AND 100),
    last_seen TIMESTAMP WITH TIME ZONE,
    uptime BIGINT DEFAULT 0,

    -- Configuration
    config JSONB DEFAULT '{}',
    calibration_data JSONB DEFAULT '{}',

    -- Maintenance
    last_maintenance TIMESTAMP WITH TIME ZONE,
    next_maintenance TIMESTAMP WITH TIME ZONE,
    maintenance_notes TEXT,

    -- Metadata
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for IoT devices
CREATE INDEX idx_iot_devices_device_id ON iot_devices(device_id);
CREATE INDEX idx_iot_devices_type ON iot_devices(type);
CREATE INDEX idx_iot_devices_status ON iot_devices(status);
CREATE INDEX idx_iot_devices_location ON iot_devices USING GIST (location);
CREATE INDEX idx_iot_devices_last_seen ON iot_devices(last_seen);

-- Sensor readings table (TimescaleDB hypertable)
CREATE TABLE sensor_readings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_type VARCHAR(50) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    readings JSONB NOT NULL,
    quality DECIMAL(5,2) DEFAULT 100 CHECK (quality BETWEEN 0 AND 100),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Convert to TimescaleDB hypertable
SELECT create_hypertable('sensor_readings', 'timestamp', if_not_exists => TRUE);

-- Indexes for sensor readings
CREATE INDEX idx_sensor_readings_device_timestamp ON sensor_readings (device_id, timestamp DESC);
CREATE INDEX idx_sensor_readings_sensor_type ON sensor_readings (sensor_type);
CREATE INDEX idx_sensor_readings_timestamp ON sensor_readings (timestamp DESC);

-- Device commands table
CREATE TABLE device_commands (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES iot_devices(id) ON DELETE CASCADE,
    command VARCHAR(100) NOT NULL,
    parameters JSONB DEFAULT '{}',
    status VARCHAR(20) DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'acknowledged', 'completed', 'failed', 'timeout')),
    priority VARCHAR(10) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),
    sent_at TIMESTAMP WITH TIME ZONE,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    response JSONB,
    error_message TEXT,
    timeout_seconds INTEGER DEFAULT 30,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for device commands
CREATE INDEX idx_device_commands_device_status ON device_commands (device_id, status);
CREATE INDEX idx_device_commands_status ON device_commands(status);
CREATE INDEX idx_device_commands_created_at ON device_commands(created_at DESC);

-- =====================================================
-- ROUTING AND NAVIGATION
-- =====================================================

-- Routes table
CREATE TABLE routes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_id VARCHAR(100) UNIQUE NOT NULL,
    origin GEOGRAPHY(POINT, 4326) NOT NULL,
    destination GEOGRAPHY(POINT, 4326) NOT NULL,
    waypoints JSONB DEFAULT '[]',
    distance DECIMAL(10,2) NOT NULL, -- meters
    duration INTEGER NOT NULL, -- seconds
    duration_with_traffic INTEGER,
    polyline TEXT,
    steps JSONB DEFAULT '[]',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Active navigation sessions
CREATE TABLE navigation_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id VARCHAR(100) UNIQUE NOT NULL,
    user_id UUID REFERENCES users(id),
    route_id UUID REFERENCES routes(id),
    current_position GEOGRAPHY(POINT, 4326),
    current_step INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'cancelled')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    last_update TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- SYSTEM MANAGEMENT
-- =====================================================

-- System logs table
CREATE TABLE system_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    level VARCHAR(10) NOT NULL CHECK (level IN ('error', 'warn', 'info', 'debug')),
    service VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}',
    user_id UUID REFERENCES users(id),
    ip_address INET,
    user_agent TEXT
);

-- Indexes for system logs
CREATE INDEX idx_system_logs_timestamp ON system_logs (timestamp DESC);
CREATE INDEX idx_system_logs_level ON system_logs (level);
CREATE INDEX idx_system_logs_service ON system_logs (service);

-- API usage tracking
CREATE TABLE api_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER NOT NULL,
    response_time INTEGER NOT NULL, -- milliseconds
    request_size INTEGER DEFAULT 0,
    response_size INTEGER DEFAULT 0,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for API usage
CREATE INDEX idx_api_usage_user_timestamp ON api_usage (user_id, timestamp DESC);
CREATE INDEX idx_api_usage_endpoint ON api_usage (endpoint);
CREATE INDEX idx_api_usage_timestamp ON api_usage (timestamp DESC);

-- =====================================================
-- CONFIGURATION AND SETTINGS
-- =====================================================

-- System configuration
CREATE TABLE system_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    is_encrypted BOOLEAN DEFAULT FALSE,
    updated_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- TRIGGERS AND FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add update triggers to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_intersections_updated_at BEFORE UPDATE ON intersections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_incidents_updated_at BEFORE UPDATE ON incidents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_iot_devices_updated_at BEFORE UPDATE ON iot_devices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_device_commands_updated_at BEFORE UPDATE ON device_commands FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_system_config_updated_at BEFORE UPDATE ON system_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function for spatial distance calculations
CREATE OR REPLACE FUNCTION calculate_distance(lat1 float, lng1 float, lat2 float, lng2 float)
RETURNS float AS $$
DECLARE
    dlat float;
    dlng float;
    a float;
    c float;
    earth_radius float := 6371; -- km
BEGIN
    dlat := radians(lat2 - lat1);
    dlng := radians(lng2 - lng1);
    a := sin(dlat/2)^2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng/2)^2;
    c := 2 * atan2(sqrt(a), sqrt(1-a));
    RETURN earth_radius * c * 1000; -- meters
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- =====================================================
-- INITIAL DATA
-- =====================================================

-- Insert default system configuration
INSERT INTO system_config (config_key, config_value, description) VALUES
('traffic.congestion_thresholds', '{"low": 25, "medium": 50, "high": 75}', 'Congestion level thresholds (0-100)'),
('traffic.prediction_intervals', '[15, 30, 60, 120, 240]', 'Prediction time intervals in minutes'),
('traffic.data_retention_days', '30', 'Days to retain traffic data'),
('iot.heartbeat_interval', '300', 'IoT device heartbeat interval in seconds'),
('iot.data_transmission_interval', '60', 'IoT data transmission interval in seconds'),
('security.session_timeout', '3600', 'User session timeout in seconds'),
('security.password_policy', '{"min_length": 8, "require_uppercase": true, "require_numbers": true, "require_special_chars": true}', 'Password policy requirements'),
('notifications.email_enabled', 'true', 'Enable email notifications'),
('notifications.sms_enabled', 'false', 'Enable SMS notifications');

-- Create default admin user (password: admin123 - should be changed in production)
INSERT INTO users (email, password_hash, first_name, last_name, role, status, email_verified) VALUES
('admin@smartcity.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeK2cBpEiFoOjWbW', 'System', 'Administrator', 'admin', 'active', true);

-- =====================================================
-- VIEWS AND MATERIALIZED VIEWS
-- =====================================================

-- View for current traffic status
CREATE VIEW current_traffic_status AS
SELECT
    i.id as intersection_id,
    i.name as intersection_name,
    i.latitude,
    i.longitude,
    td.timestamp,
    td.vehicle_count,
    td.average_speed,
    td.congestion_level,
    td.queue_length,
    td.travel_time,
    td.weather_condition,
    td.incident_detected,
    td.incident_type
FROM intersections i
LEFT JOIN LATERAL (
    SELECT * FROM traffic_data
    WHERE intersection_id = i.id
    ORDER BY timestamp DESC
    LIMIT 1
) td ON true;

-- View for active incidents
CREATE VIEW active_incidents_view AS
SELECT
    i.*,
    u.first_name || ' ' || u.last_name as reported_by_name,
    ua.first_name || ' ' || ua.last_name as assigned_to_name
FROM incidents i
LEFT JOIN users u ON i.reported_by = u.id
LEFT JOIN users ua ON i.assigned_to = ua.id
WHERE i.status IN ('active', 'investigating');

-- Materialized view for traffic statistics (refresh every hour)
CREATE MATERIALIZED VIEW hourly_traffic_stats AS
SELECT
    intersection_id,
    date_trunc('hour', timestamp) as hour,
    COUNT(*) as reading_count,
    AVG(vehicle_count) as avg_vehicle_count,
    AVG(average_speed) as avg_speed,
    MIN(average_speed) as min_speed,
    MAX(average_speed) as max_speed,
    MODE() WITHIN GROUP (ORDER BY congestion_level) as dominant_congestion,
    SUM(CASE WHEN incident_detected THEN 1 ELSE 0 END) as incident_count
FROM traffic_data
WHERE timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY intersection_id, date_trunc('hour', timestamp)
ORDER BY hour DESC;

-- Create unique index for materialized view
CREATE UNIQUE INDEX idx_hourly_traffic_stats_unique ON hourly_traffic_stats (intersection_id, hour);

-- =====================================================
-- COMPRESSION POLICIES (TimescaleDB)
-- =====================================================

-- Compress data older than 7 days
ALTER TABLE traffic_data SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'intersection_id',
    timescaledb.compress_orderby = 'timestamp DESC'
);

SELECT add_compression_policy('traffic_data', INTERVAL '7 days');

-- Compress sensor readings older than 3 days
ALTER TABLE sensor_readings SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'device_id',
    timescaledb.compress_orderby = 'timestamp DESC'
);

SELECT add_compression_policy('sensor_readings', INTERVAL '3 days');

-- =====================================================
-- RETENTION POLICIES
-- =====================================================

-- Keep detailed traffic data for 30 days
SELECT add_retention_policy('traffic_data', INTERVAL '30 days');

-- Keep sensor readings for 90 days
SELECT add_retention_policy('sensor_readings', INTERVAL '90 days');

-- Keep API usage logs for 90 days
SELECT add_retention_policy('api_usage', INTERVAL '90 days');

-- Keep system logs for 180 days
SELECT add_retention_policy('system_logs', INTERVAL '180 days');

-- =====================================================
-- PERMISSIONS AND SECURITY
-- =====================================================

-- Row Level Security (RLS) policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;

-- Create roles for different user types
CREATE ROLE traffic_user;
CREATE ROLE traffic_admin;
CREATE ROLE iot_manager;

-- Grant basic permissions
GRANT SELECT ON ALL TABLES IN SCHEMA public TO traffic_user;
GRANT INSERT, UPDATE ON incidents TO traffic_user;
GRANT SELECT ON current_traffic_status TO traffic_user;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO traffic_admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO traffic_admin;

GRANT SELECT, INSERT, UPDATE ON iot_devices, sensor_readings, device_commands TO iot_manager;

-- =====================================================
-- FINAL SETUP
-- =====================================================

-- Analyze tables for query optimization
ANALYZE;

-- Log migration completion
DO $$
BEGIN
    RAISE NOTICE 'Migration 001_initial_schema completed successfully at %', NOW();
END $$;