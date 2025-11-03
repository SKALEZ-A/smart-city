-- Smart City Traffic Optimization Platform - Database Initialization
-- Comprehensive SQL script for setting up PostgreSQL database with PostGIS extensions

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
CREATE EXTENSION IF NOT EXISTS postgis_raster;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
CREATE EXTENSION IF NOT EXISTS pg_buffercache;
CREATE EXTENSION IF NOT EXISTS pgstattuple;
CREATE EXTENSION IF NOT EXISTS tablefunc;
CREATE EXTENSION IF NOT EXISTS intarray;
CREATE EXTENSION IF NOT EXISTS hstore;

-- Create database schema
CREATE SCHEMA IF NOT EXISTS traffic_optimization;
SET search_path TO traffic_optimization, public;

-- ===========================================
-- CORE TABLES
-- ===========================================

-- Users table for authentication and authorization
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    role VARCHAR(50) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'operator', 'analyst', 'viewer')),
    department VARCHAR(100),
    phone VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ DEFAULT NOW(),
    failed_login_attempts INTEGER DEFAULT 0,
    account_locked_until TIMESTAMPTZ,
    two_factor_enabled BOOLEAN DEFAULT false,
    two_factor_secret VARCHAR(255),
    preferences JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(user_id),
    updated_by UUID REFERENCES users(user_id)
);

-- Intersections table with geospatial data
CREATE TABLE IF NOT EXISTS intersections (
    intersection_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    intersection_type VARCHAR(50) DEFAULT 'signalized' CHECK (intersection_type IN ('signalized', 'roundabout', 'unsignalized', 'pedestrian_crossing')),
    signal_type VARCHAR(50) DEFAULT 'traffic_light' CHECK (signal_type IN ('traffic_light', 'flashing', 'stop_sign', 'yield_sign', 'none')),
    lanes_north INTEGER DEFAULT 0,
    lanes_south INTEGER DEFAULT 0,
    lanes_east INTEGER DEFAULT 0,
    lanes_west INTEGER DEFAULT 0,
    total_lanes INTEGER GENERATED ALWAYS AS (lanes_north + lanes_south + lanes_east + lanes_west) STORED,
    speed_limit INTEGER DEFAULT 30,
    pedestrian_crossings BOOLEAN DEFAULT false,
    bicycle_lanes BOOLEAN DEFAULT false,
    bus_routes TEXT[],
    emergency_routes BOOLEAN DEFAULT false,
    school_zone BOOLEAN DEFAULT false,
    hospital_zone BOOLEAN DEFAULT false,
    commercial_zone BOOLEAN DEFAULT false,
    residential_zone BOOLEAN DEFAULT false,
    traffic_volume_category VARCHAR(20) DEFAULT 'medium' CHECK (traffic_volume_category IN ('low', 'medium', 'high', 'very_high')),
    congestion_hotspot BOOLEAN DEFAULT false,
    environmental_zone VARCHAR(50),
    maintenance_schedule JSONB DEFAULT '{}',
    camera_ids TEXT[],
    sensor_ids TEXT[],
    iot_device_count INTEGER DEFAULT 0,
    last_sensor_update TIMESTAMPTZ,
    operational_status VARCHAR(20) DEFAULT 'active' CHECK (operational_status IN ('active', 'maintenance', 'inactive', 'failed')),
    notes TEXT,
    bounding_box GEOGRAPHY(POLYGON, 4326),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(user_id),
    updated_by UUID REFERENCES users(user_id)
);

-- Traffic signals configuration
CREATE TABLE IF NOT EXISTS traffic_signals (
    signal_id VARCHAR(50) PRIMARY KEY,
    intersection_id VARCHAR(50) NOT NULL REFERENCES intersections(intersection_id) ON DELETE CASCADE,
    direction VARCHAR(20) NOT NULL CHECK (direction IN ('north', 'south', 'east', 'west', 'northwest', 'northeast', 'southwest', 'southeast')),
    phase_order INTEGER NOT NULL,
    green_duration INTEGER DEFAULT 30,
    yellow_duration INTEGER DEFAULT 5,
    red_duration INTEGER DEFAULT 30,
    pedestrian_green_duration INTEGER DEFAULT 15,
    pedestrian_clearance_duration INTEGER DEFAULT 5,
    left_turn_arrow BOOLEAN DEFAULT false,
    right_turn_on_red BOOLEAN DEFAULT false,
    bicycle_signal BOOLEAN DEFAULT false,
    adaptive_timing_enabled BOOLEAN DEFAULT false,
    current_phase VARCHAR(20) DEFAULT 'red' CHECK (current_phase IN ('red', 'yellow', 'green', 'pedestrian_green', 'flashing_red', 'flashing_yellow')),
    last_phase_change TIMESTAMPTZ,
    emergency_override BOOLEAN DEFAULT false,
    emergency_override_reason TEXT,
    maintenance_mode BOOLEAN DEFAULT false,
    fault_status VARCHAR(50) DEFAULT 'operational' CHECK (fault_status IN ('operational', 'fault_detected', 'under_maintenance', 'failed')),
    fault_description TEXT,
    power_status VARCHAR(20) DEFAULT 'powered' CHECK (power_status IN ('powered', 'battery_backup', 'power_failure')),
    battery_level DECIMAL(5,2),
    communication_status VARCHAR(20) DEFAULT 'online' CHECK (communication_status IN ('online', 'offline', 'intermittent')),
    last_communication TIMESTAMPTZ DEFAULT NOW(),
    firmware_version VARCHAR(50),
    hardware_version VARCHAR(50),
    installation_date DATE,
    warranty_expiry DATE,
    next_maintenance_date DATE,
    maintenance_history JSONB DEFAULT '[]',
    performance_metrics JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Core traffic data table with partitioning
CREATE TABLE IF NOT EXISTS traffic_data (
    data_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intersection_id VARCHAR(50) NOT NULL REFERENCES intersections(intersection_id),
    timestamp TIMESTAMPTZ NOT NULL,
    collection_method VARCHAR(20) DEFAULT 'sensor' CHECK (collection_method IN ('sensor', 'camera', 'manual', 'estimated', 'simulated')),
    data_quality_score DECIMAL(3,2) DEFAULT 1.0 CHECK (data_quality_score >= 0 AND data_quality_score <= 1),

    -- Vehicle counts and classifications
    vehicle_count INTEGER NOT NULL DEFAULT 0 CHECK (vehicle_count >= 0),
    vehicle_count_by_type JSONB DEFAULT '{}',
    vehicle_types_cars INTEGER DEFAULT 0,
    vehicle_types_trucks INTEGER DEFAULT 0,
    vehicle_types_buses INTEGER DEFAULT 0,
    vehicle_types_motorcycles INTEGER DEFAULT 0,
    vehicle_types_bicycles INTEGER DEFAULT 0,
    vehicle_types_pedestrians INTEGER DEFAULT 0,
    vehicle_types_emergency INTEGER DEFAULT 0,
    vehicle_types_other INTEGER DEFAULT 0,

    -- Speed and flow metrics
    average_speed DECIMAL(5,2) CHECK (average_speed >= 0),
    median_speed DECIMAL(5,2) CHECK (median_speed >= 0),
    min_speed DECIMAL(5,2) CHECK (min_speed >= 0),
    max_speed DECIMAL(5,2) CHECK (max_speed >= 0),
    speed_distribution JSONB DEFAULT '{}',
    flow_rate INTEGER CHECK (flow_rate >= 0), -- vehicles per hour per lane
    density DECIMAL(5,3) CHECK (density >= 0), -- vehicles per kilometer per lane

    -- Congestion metrics
    congestion_level VARCHAR(20) DEFAULT 'unknown' CHECK (congestion_level IN ('free_flow', 'light', 'moderate', 'heavy', 'congested', 'gridlock')),
    congestion_score DECIMAL(3,2) CHECK (congestion_score >= 0 AND congestion_score <= 1),
    queue_length INTEGER DEFAULT 0 CHECK (queue_length >= 0), -- meters
    queue_length_by_lane JSONB DEFAULT '{}',
    travel_time INTEGER CHECK (travel_time >= 0), -- seconds
    delay_time INTEGER DEFAULT 0 CHECK (delay_time >= 0), -- seconds
    stopped_delay INTEGER DEFAULT 0 CHECK (stopped_delay >= 0), -- seconds

    -- Lane-specific data
    lane_data JSONB DEFAULT '[]',

    -- Environmental conditions
    weather_condition VARCHAR(50),
    visibility INTEGER CHECK (visibility >= 0), -- meters
    temperature DECIMAL(4,1),
    humidity DECIMAL(5,2) CHECK (humidity >= 0 AND humidity <= 100),
    wind_speed DECIMAL(4,1) CHECK (wind_speed >= 0),
    wind_direction INTEGER CHECK (wind_direction >= 0 AND wind_direction <= 360),
    precipitation DECIMAL(5,2) DEFAULT 0 CHECK (precipitation >= 0),
    precipitation_type VARCHAR(20) CHECK (precipitation_type IN ('none', 'rain', 'snow', 'sleet', 'hail')),
    road_condition VARCHAR(30) CHECK (road_condition IN ('dry', 'wet', 'icy', 'snowy', 'flooded')),
    road_temperature DECIMAL(4,1),

    -- Air quality and emissions
    air_quality_pm25 DECIMAL(6,2),
    air_quality_pm10 DECIMAL(6,2),
    air_quality_no2 DECIMAL(6,2),
    air_quality_co DECIMAL(5,3),
    air_quality_o3 DECIMAL(6,2),
    air_quality_so2 DECIMAL(5,3),
    air_quality_nh3 DECIMAL(6,2),
    air_quality_aqi INTEGER CHECK (air_quality_aqi >= 0),
    air_quality_category VARCHAR(20),

    -- Noise pollution
    noise_level DECIMAL(5,1), -- dB
    noise_events INTEGER DEFAULT 0,

    -- Energy and emissions
    energy_consumption DECIMAL(8,2), -- kWh
    fuel_consumption DECIMAL(8,2), -- liters
    carbon_emissions DECIMAL(8,2), -- kg CO2
    nitrogen_emissions DECIMAL(8,2), -- kg NOx
    particulate_emissions DECIMAL(8,2), -- kg PM

    -- Incident flags
    incident_detected BOOLEAN DEFAULT false,
    incident_type VARCHAR(50),
    incident_severity VARCHAR(20) CHECK (incident_severity IN ('low', 'medium', 'high', 'critical')),

    -- Predictive data
    predicted_congestion VARCHAR(20),
    predicted_travel_time INTEGER,
    prediction_confidence DECIMAL(3,2) CHECK (prediction_confidence >= 0 AND prediction_confidence <= 1),
    prediction_factors TEXT[],

    -- System metadata
    data_source VARCHAR(50) DEFAULT 'sensor',
    processing_time INTEGER, -- milliseconds
    batch_id UUID,
    version INTEGER DEFAULT 1,
    is_anomaly BOOLEAN DEFAULT false,
    anomaly_score DECIMAL(3,2),
    validation_errors TEXT[],

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (timestamp);

-- Create partitions for traffic_data (last 3 months + future 1 month)
CREATE TABLE IF NOT EXISTS traffic_data_y2023m10 PARTITION OF traffic_data
    FOR VALUES FROM ('2023-10-01') TO ('2023-11-01');

CREATE TABLE IF NOT EXISTS traffic_data_y2023m11 PARTITION OF traffic_data
    FOR VALUES FROM ('2023-11-01') TO ('2023-12-01');

CREATE TABLE IF NOT EXISTS traffic_data_y2023m12 PARTITION OF traffic_data
    FOR VALUES FROM ('2023-12-01') TO ('2024-01-01');

CREATE TABLE IF NOT EXISTS traffic_data_y2024m01 PARTITION OF traffic_data
    FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');

CREATE TABLE IF NOT EXISTS traffic_data_y2024m02 PARTITION OF traffic_data
    FOR VALUES FROM ('2024-02-01') TO ('2024-03-01');

CREATE TABLE IF NOT EXISTS traffic_data_y2024m03 PARTITION OF traffic_data
    FOR VALUES FROM ('2024-03-01') TO ('2024-04-01');

-- Traffic predictions table
CREATE TABLE IF NOT EXISTS traffic_predictions (
    prediction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intersection_id VARCHAR(50) NOT NULL REFERENCES intersections(intersection_id),
    timestamp TIMESTAMPTZ NOT NULL,
    prediction_horizon INTEGER NOT NULL, -- minutes
    model_version VARCHAR(50) NOT NULL,
    model_type VARCHAR(50) NOT NULL,

    -- Prediction outputs
    predicted_vehicle_count INTEGER,
    predicted_average_speed DECIMAL(5,2),
    predicted_congestion_level VARCHAR(20),
    predicted_travel_time INTEGER,
    predicted_queue_length INTEGER,

    -- Prediction metadata
    confidence_score DECIMAL(3,2) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
    prediction_interval JSONB DEFAULT '{}', -- confidence intervals
    feature_importance JSONB DEFAULT '{}',

    -- Factors considered
    prediction_factors JSONB DEFAULT '{}',
    external_factors JSONB DEFAULT '{}', -- weather, events, etc.

    -- Actual outcomes (filled later)
    actual_vehicle_count INTEGER,
    actual_average_speed DECIMAL(5,2),
    actual_congestion_level VARCHAR(20),
    actual_travel_time INTEGER,
    actual_queue_length INTEGER,

    -- Accuracy metrics
    accuracy_score DECIMAL(3,2),
    error_metrics JSONB DEFAULT '{}',

    -- Model performance
    training_data_used JSONB DEFAULT '{}',
    model_drift_score DECIMAL(3,2),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
) PARTITION BY RANGE (timestamp);

-- Traffic incidents table
CREATE TABLE IF NOT EXISTS traffic_incidents (
    incident_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    intersection_id VARCHAR(50) REFERENCES intersections(intersection_id),
    external_incident_id VARCHAR(100), -- from external systems

    -- Incident details
    incident_type VARCHAR(50) NOT NULL CHECK (incident_type IN (
        'accident', 'breakdown', 'road_work', 'weather', 'flooding', 'fire',
        'hazardous_material', 'construction', 'event', 'protest', 'other'
    )),
    severity VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    description TEXT NOT NULL,
    location GEOGRAPHY(POINT, 4326),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),

    -- Impact assessment
    affected_lanes TEXT[],
    estimated_duration INTEGER, -- minutes
    traffic_impact VARCHAR(20) CHECK (traffic_impact IN ('minor', 'moderate', 'major', 'critical')),

    -- Status tracking
    status VARCHAR(30) NOT NULL DEFAULT 'reported' CHECK (status IN (
        'reported', 'confirmed', 'responding', 'on_scene', 'contained',
        'resolved', 'cancelled', 'false_alarm'
    )),
    priority INTEGER DEFAULT 3 CHECK (priority >= 1 AND priority <= 5),

    -- Timeline
    reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    confirmed_at TIMESTAMPTZ,
    responding_at TIMESTAMPTZ,
    on_scene_at TIMESTAMPTZ,
    contained_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,

    -- Response details
    responding_agency VARCHAR(100),
    responding_units TEXT[],
    estimated_response_time INTEGER, -- minutes
    actual_response_time INTEGER, -- minutes

    -- Additional information
    weather_conditions JSONB DEFAULT '{}',
    road_conditions VARCHAR(50),
    visibility_conditions VARCHAR(50),
    time_of_day VARCHAR(20),
    day_of_week VARCHAR(10),

    -- Media and evidence
    photos_urls TEXT[],
    videos_urls TEXT[],
    witness_reports TEXT[],

    -- Follow-up
    root_cause TEXT,
    lessons_learned TEXT,
    preventive_measures TEXT[],

    -- Metadata
    reported_by VARCHAR(100),
    reported_method VARCHAR(30) CHECK (reported_method IN ('sensor', 'camera', 'call', 'app', 'social_media', 'other')),
    data_source VARCHAR(50) DEFAULT 'system',
    verification_status VARCHAR(20) DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'verified', 'disputed')),
    confidence_score DECIMAL(3,2),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(user_id),
    updated_by UUID REFERENCES users(user_id)
);

-- Routes and navigation
CREATE TABLE IF NOT EXISTS routes (
    route_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    route_type VARCHAR(30) DEFAULT 'standard' CHECK (route_type IN ('standard', 'emergency', 'bus', 'bicycle', 'pedestrian', 'freight')),
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance', 'closed')),

    -- Route geometry
    geometry GEOGRAPHY(LINESTRING, 4326) NOT NULL,
    start_point GEOGRAPHY(POINT, 4326) NOT NULL,
    end_point GEOGRAPHY(POINT, 4326) NOT NULL,
    length_meters INTEGER NOT NULL,
    estimated_duration INTEGER, -- seconds without traffic

    -- Route properties
    speed_limit INTEGER,
    lanes INTEGER DEFAULT 1,
    direction VARCHAR(20) CHECK (direction IN ('oneway', 'twoway', 'bidirectional')),
    road_type VARCHAR(50) CHECK (road_type IN ('highway', 'arterial', 'collector', 'local', 'alley')),
    surface_type VARCHAR(30) CHECK (surface_type IN ('asphalt', 'concrete', 'gravel', 'dirt')),
    toll_required BOOLEAN DEFAULT false,
    toll_amount DECIMAL(6,2),

    -- Usage and popularity
    usage_frequency VARCHAR(20) DEFAULT 'medium' CHECK (usage_frequency IN ('low', 'medium', 'high', 'very_high')),
    peak_hours JSONB DEFAULT '[]',
    seasonal_variations JSONB DEFAULT '{}',

    -- Safety and accessibility
    safety_rating DECIMAL(3,1) CHECK (safety_rating >= 0 AND safety_rating <= 5),
    accessibility_features TEXT[],
    pedestrian_friendly BOOLEAN DEFAULT false,
    bicycle_friendly BOOLEAN DEFAULT false,

    -- Environmental impact
    environmental_impact VARCHAR(20) CHECK (environmental_impact IN ('low', 'medium', 'high')),
    green_route BOOLEAN DEFAULT false,

    -- Alternative routes
    alternative_routes JSONB DEFAULT '[]',

    -- Maintenance and updates
    last_surveyed DATE,
    next_maintenance DATE,
    maintenance_history JSONB DEFAULT '[]',

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(user_id),
    updated_by UUID REFERENCES users(user_id)
);

-- IoT Devices registry
CREATE TABLE IF NOT EXISTS iot_devices (
    device_id VARCHAR(50) PRIMARY KEY,
    device_type VARCHAR(50) NOT NULL CHECK (device_type IN (
        'traffic_sensor', 'air_quality_sensor', 'weather_sensor', 'camera',
        'inductive_loop', 'radar_sensor', 'lidar_sensor', 'thermal_camera',
        'sound_sensor', 'vibration_sensor', 'parking_sensor', 'other'
    )),
    device_model VARCHAR(100),
    manufacturer VARCHAR(100),
    firmware_version VARCHAR(50),
    hardware_version VARCHAR(50),

    -- Location and assignment
    intersection_id VARCHAR(50) REFERENCES intersections(intersection_id),
    location GEOGRAPHY(POINT, 4326),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    installation_height DECIMAL(5,2), -- meters
    installation_angle INTEGER, -- degrees
    coverage_area GEOGRAPHY(POLYGON, 4326),

    -- Operational status
    status VARCHAR(20) DEFAULT 'offline' CHECK (status IN (
        'online', 'offline', 'maintenance', 'fault', 'calibrating', 'updating'
    )),
    operational_mode VARCHAR(30) DEFAULT 'normal' CHECK (operational_mode IN (
        'normal', 'calibration', 'testing', 'emergency', 'low_power', 'sleep'
    )),
    battery_level DECIMAL(5,2) CHECK (battery_level >= 0 AND battery_level <= 100),
    power_source VARCHAR(30) CHECK (power_source IN ('grid', 'battery', 'solar', 'kinetic')),
    solar_panel_efficiency DECIMAL(4,2),

    -- Communication
    communication_protocol VARCHAR(30) CHECK (communication_protocol IN (
        'mqtt', 'http', 'coap', 'websocket', 'cellular', 'wifi', 'bluetooth', 'lora'
    )),
    ip_address INET,
    mac_address MACADDR,
    network_strength DECIMAL(4,1), -- dBm
    data_encryption BOOLEAN DEFAULT true,

    -- Data collection
    sampling_interval INTEGER DEFAULT 60, -- seconds
    data_retention_days INTEGER DEFAULT 30,
    compression_enabled BOOLEAN DEFAULT false,
    real_time_streaming BOOLEAN DEFAULT true,

    -- Sensor capabilities
    capabilities JSONB DEFAULT '{}',
    calibration_data JSONB DEFAULT '{}',
    measurement_ranges JSONB DEFAULT '{}',

    -- Maintenance and lifecycle
    installation_date DATE,
    warranty_expiry DATE,
    last_maintenance DATE,
    next_maintenance DATE,
    maintenance_schedule JSONB DEFAULT '{}',
    maintenance_history JSONB DEFAULT '[]',

    -- Performance metrics
    uptime_percentage DECIMAL(5,2),
    data_quality_score DECIMAL(3,2),
    error_rate DECIMAL(5,4),
    response_time INTEGER, -- milliseconds
    throughput INTEGER, -- data points per minute

    -- Environmental conditions
    operating_temperature_min DECIMAL(4,1),
    operating_temperature_max DECIMAL(4,1),
    operating_humidity_min DECIMAL(5,2),
    operating_humidity_max DECIMAL(5,2),

    -- Security
    security_features JSONB DEFAULT '{}',
    last_security_audit DATE,
    vulnerability_status VARCHAR(20) CHECK (vulnerability_status IN ('secure', 'vulnerable', 'critical')),

    -- Metadata
    tags TEXT[],
    custom_properties JSONB DEFAULT '{}',
    notes TEXT,

    -- Timestamps
    first_seen TIMESTAMPTZ DEFAULT NOW(),
    last_seen TIMESTAMPTZ,
    last_data_received TIMESTAMPTZ,
    last_status_update TIMESTAMPTZ DEFAULT NOW(),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(user_id),
    updated_by UUID REFERENCES users(user_id)
);

-- Analytics and reporting tables
CREATE TABLE IF NOT EXISTS analytics_reports (
    report_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_type VARCHAR(50) NOT NULL,
    report_name VARCHAR(255) NOT NULL,
    description TEXT,

    -- Report parameters
    parameters JSONB DEFAULT '{}',
    date_range TSRANGE,
    intersections TEXT[],
    filters JSONB DEFAULT '{}',

    -- Report content
    summary_data JSONB DEFAULT '{}',
    detailed_data JSONB DEFAULT '{}',
    charts_data JSONB DEFAULT '{}',
    recommendations TEXT[],

    -- Generation metadata
    generated_by UUID REFERENCES users(user_id),
    generated_at TIMESTAMPTZ DEFAULT NOW(),
    generation_time INTEGER, -- seconds
    data_points_processed INTEGER,

    -- Report status
    status VARCHAR(20) DEFAULT 'completed' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,

    -- Access control
    visibility VARCHAR(20) DEFAULT 'private' CHECK (visibility IN ('public', 'private', 'shared')),
    shared_with UUID[] DEFAULT '{}',

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- System configuration and settings
CREATE TABLE IF NOT EXISTS system_config (
    config_key VARCHAR(100) PRIMARY KEY,
    config_value JSONB NOT NULL,
    config_type VARCHAR(30) DEFAULT 'global' CHECK (config_type IN ('global', 'intersection', 'device', 'user')),
    scope_id VARCHAR(50), -- intersection_id, device_id, user_id, etc.
    is_encrypted BOOLEAN DEFAULT false,
    description TEXT,
    validation_rules JSONB DEFAULT '{}',
    last_modified_by UUID REFERENCES users(user_id),
    last_modified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audit log table
CREATE TABLE IF NOT EXISTS audit_log (
    audit_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    table_name VARCHAR(100) NOT NULL,
    record_id VARCHAR(100),
    operation VARCHAR(10) NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),
    old_values JSONB,
    new_values JSONB,
    changed_fields TEXT[],
    user_id UUID REFERENCES users(user_id),
    session_id VARCHAR(100),
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    transaction_id UUID
);

-- ===========================================
-- INDEXES FOR PERFORMANCE
-- ===========================================

-- Spatial indexes
CREATE INDEX IF NOT EXISTS idx_intersections_location ON intersections USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_intersections_bounding_box ON intersections USING GIST (bounding_box);
CREATE INDEX IF NOT EXISTS idx_incidents_location ON traffic_incidents USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_routes_geometry ON routes USING GIST (geometry);
CREATE INDEX IF NOT EXISTS idx_routes_start_point ON routes USING GIST (start_point);
CREATE INDEX IF NOT EXISTS idx_routes_end_point ON routes USING GIST (end_point);
CREATE INDEX IF NOT EXISTS idx_iot_devices_location ON iot_devices USING GIST (location);
CREATE INDEX IF NOT EXISTS idx_iot_devices_coverage_area ON iot_devices USING GIST (coverage_area);

-- Temporal indexes
CREATE INDEX IF NOT EXISTS idx_traffic_data_timestamp ON traffic_data (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_data_intersection_timestamp ON traffic_data (intersection_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_predictions_timestamp ON traffic_predictions (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_predictions_intersection_timestamp ON traffic_predictions (intersection_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_reported_at ON traffic_incidents (reported_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON traffic_incidents (status);
CREATE INDEX IF NOT EXISTS idx_iot_devices_last_seen ON iot_devices (last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_timestamp ON audit_log (timestamp DESC);

-- Performance indexes for common queries
CREATE INDEX IF NOT EXISTS idx_traffic_data_congestion ON traffic_data (congestion_level);
CREATE INDEX IF NOT EXISTS idx_traffic_data_vehicle_count ON traffic_data (vehicle_count);
CREATE INDEX IF NOT EXISTS idx_traffic_data_quality_score ON traffic_data (data_quality_score DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_predictions_confidence ON traffic_predictions (confidence_score DESC);
CREATE INDEX IF NOT EXISTS idx_traffic_predictions_accuracy ON traffic_predictions (accuracy_score DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_type_severity ON traffic_incidents (incident_type, severity);
CREATE INDEX IF NOT EXISTS idx_incidents_status_priority ON traffic_incidents (status, priority DESC);
CREATE INDEX IF NOT EXISTS idx_iot_devices_status ON iot_devices (status);
CREATE INDEX IF NOT EXISTS idx_iot_devices_type ON iot_devices (device_type);
CREATE INDEX IF NOT EXISTS idx_routes_type_status ON routes (route_type, status);
CREATE INDEX IF NOT EXISTS idx_analytics_reports_type ON analytics_reports (report_type);
CREATE INDEX IF NOT EXISTS idx_analytics_reports_generated_at ON analytics_reports (generated_at DESC);

-- Partial indexes for active records
CREATE INDEX IF NOT EXISTS idx_active_intersections ON intersections (intersection_id) WHERE operational_status = 'active';
CREATE INDEX IF NOT EXISTS idx_online_devices ON iot_devices (device_id) WHERE status = 'online';
CREATE INDEX IF NOT EXISTS idx_active_routes ON routes (route_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_open_incidents ON traffic_incidents (incident_id) WHERE status NOT IN ('resolved', 'cancelled', 'false_alarm');

-- JSONB indexes for complex queries
CREATE INDEX IF NOT EXISTS idx_traffic_data_vehicle_types ON traffic_data USING GIN (vehicle_count_by_type);
CREATE INDEX IF NOT EXISTS idx_traffic_data_lane_data ON traffic_data USING GIN (lane_data);
CREATE INDEX IF NOT EXISTS idx_traffic_data_prediction_factors ON traffic_data USING GIN (prediction_factors);
CREATE INDEX IF NOT EXISTS idx_traffic_predictions_factors ON traffic_predictions USING GIN (prediction_factors);
CREATE INDEX IF NOT EXISTS idx_traffic_predictions_external_factors ON traffic_predictions USING GIN (external_factors);
CREATE INDEX IF NOT EXISTS idx_incidents_weather ON traffic_incidents USING GIN (weather_conditions);
CREATE INDEX IF NOT EXISTS idx_iot_devices_capabilities ON iot_devices USING GIN (capabilities);
CREATE INDEX IF NOT EXISTS idx_iot_devices_maintenance ON iot_devices USING GIN (maintenance_history);
CREATE INDEX IF NOT EXISTS idx_routes_alternatives ON routes USING GIN (alternative_routes);
CREATE INDEX IF NOT EXISTS idx_analytics_reports_params ON analytics_reports USING GIN (parameters);

-- Full text search indexes
CREATE INDEX IF NOT EXISTS idx_incidents_description_fts ON traffic_incidents USING GIN (to_tsvector('english', description));
CREATE INDEX IF NOT EXISTS idx_routes_description_fts ON routes USING GIN (to_tsvector('english', description));
CREATE INDEX IF NOT EXISTS idx_iot_devices_notes_fts ON iot_devices USING GIN (to_tsvector('english', notes));

-- ===========================================
-- TRIGGERS AND FUNCTIONS
-- ===========================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_intersections_updated_at BEFORE UPDATE ON intersections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_traffic_signals_updated_at BEFORE UPDATE ON traffic_signals FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_traffic_data_updated_at BEFORE UPDATE ON traffic_data FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_traffic_predictions_updated_at BEFORE UPDATE ON traffic_predictions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_traffic_incidents_updated_at BEFORE UPDATE ON traffic_incidents FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_routes_updated_at BEFORE UPDATE ON routes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_iot_devices_updated_at BEFORE UPDATE ON iot_devices FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_analytics_reports_updated_at BEFORE UPDATE ON analytics_reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function for audit logging
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
DECLARE
    old_row JSONB;
    new_row JSONB;
    changed_fields TEXT[];
BEGIN
    -- Convert rows to JSONB
    old_row := CASE WHEN TG_OP != 'INSERT' THEN to_jsonb(OLD) ELSE NULL END;
    new_row := CASE WHEN TG_OP != 'DELETE' THEN to_jsonb(NEW) ELSE NULL END;

    -- Calculate changed fields for UPDATE operations
    IF TG_OP = 'UPDATE' THEN
        SELECT array_agg(key)
        INTO changed_fields
        FROM jsonb_object_keys(old_row) AS key
        WHERE old_row->key != new_row->key;
    END IF;

    -- Insert audit record
    INSERT INTO audit_log (
        table_name,
        record_id,
        operation,
        old_values,
        new_values,
        changed_fields,
        timestamp
    ) VALUES (
        TG_TABLE_NAME,
        CASE
            WHEN TG_OP = 'DELETE' THEN OLD.uuid::TEXT
            ELSE NEW.uuid::TEXT
        END,
        TG_OP,
        old_row,
        new_row,
        changed_fields,
        NOW()
    );

    RETURN CASE
        WHEN TG_OP = 'DELETE' THEN OLD
        ELSE NEW
    END;
END;
$$ LANGUAGE plpgsql;

-- Create audit triggers for critical tables (optional - high volume tables excluded)
-- CREATE TRIGGER audit_users AFTER INSERT OR UPDATE OR DELETE ON users FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
-- CREATE TRIGGER audit_intersections AFTER INSERT OR UPDATE OR DELETE ON intersections FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
-- CREATE TRIGGER audit_incidents AFTER INSERT OR UPDATE OR DELETE ON traffic_incidents FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

-- Function to calculate intersection IoT device count
CREATE OR REPLACE FUNCTION update_intersection_device_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE intersections
        SET iot_device_count = iot_device_count + 1,
            last_sensor_update = NOW()
        WHERE intersection_id = NEW.intersection_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE intersections
        SET iot_device_count = iot_device_count - 1,
            last_sensor_update = NOW()
        WHERE intersection_id = OLD.intersection_id;
        RETURN OLD;
    ELSIF TG_OP = 'UPDATE' THEN
        IF OLD.intersection_id != NEW.intersection_id THEN
            UPDATE intersections
            SET iot_device_count = iot_device_count - 1
            WHERE intersection_id = OLD.intersection_id;

            UPDATE intersections
            SET iot_device_count = iot_device_count + 1,
                last_sensor_update = NOW()
            WHERE intersection_id = NEW.intersection_id;
        END IF;
        RETURN NEW;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_intersection_device_count_trigger
    AFTER INSERT OR UPDATE OR DELETE ON iot_devices
    FOR EACH ROW EXECUTE FUNCTION update_intersection_device_count();

-- Function to validate traffic data quality
CREATE OR REPLACE FUNCTION validate_traffic_data()
RETURNS TRIGGER AS $$
BEGIN
    -- Basic validation rules
    IF NEW.vehicle_count < 0 THEN
        RAISE EXCEPTION 'Vehicle count cannot be negative';
    END IF;

    IF NEW.average_speed < 0 OR NEW.average_speed > 150 THEN
        RAISE EXCEPTION 'Average speed must be between 0 and 150 km/h';
    END IF;

    IF NEW.travel_time < 0 THEN
        RAISE EXCEPTION 'Travel time cannot be negative';
    END IF;

    -- Data quality scoring
    NEW.data_quality_score := CASE
        WHEN NEW.collection_method = 'sensor' THEN 0.95
        WHEN NEW.collection_method = 'camera' THEN 0.85
        WHEN NEW.collection_method = 'manual' THEN 0.75
        ELSE 0.60
    END;

    -- Adjust for missing data
    IF NEW.average_speed IS NULL THEN
        NEW.data_quality_score := NEW.data_quality_score * 0.9;
    END IF;

    IF NEW.weather_condition IS NULL THEN
        NEW.data_quality_score := NEW.data_quality_score * 0.95;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER validate_traffic_data_trigger
    BEFORE INSERT OR UPDATE ON traffic_data
    FOR EACH ROW EXECUTE FUNCTION validate_traffic_data();

-- Function to update intersection congestion hotspot status
CREATE OR REPLACE FUNCTION update_congestion_hotspot()
RETURNS TRIGGER AS $$
DECLARE
    avg_congestion NUMERIC;
    threshold_high NUMERIC := 0.7;
    threshold_low NUMERIC := 0.3;
BEGIN
    -- Calculate average congestion score for the last 24 hours
    SELECT AVG(
        CASE congestion_level
            WHEN 'free_flow' THEN 0.0
            WHEN 'light' THEN 0.2
            WHEN 'moderate' THEN 0.5
            WHEN 'heavy' THEN 0.8
            WHEN 'congested' THEN 0.9
            WHEN 'gridlock' THEN 1.0
            ELSE 0.5
        END
    )
    INTO avg_congestion
    FROM traffic_data
    WHERE intersection_id = NEW.intersection_id
    AND timestamp > NOW() - INTERVAL '24 hours';

    -- Update congestion hotspot status
    UPDATE intersections
    SET congestion_hotspot = CASE
        WHEN avg_congestion > threshold_high THEN true
        WHEN avg_congestion < threshold_low THEN false
        ELSE congestion_hotspot -- keep current status
    END
    WHERE intersection_id = NEW.intersection_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_congestion_hotspot_trigger
    AFTER INSERT ON traffic_data
    FOR EACH ROW EXECUTE FUNCTION update_congestion_hotspot();

-- ===========================================
-- VIEWS FOR COMMON QUERIES
-- ===========================================

-- View for current traffic status
CREATE OR REPLACE VIEW current_traffic_status AS
SELECT
    td.intersection_id,
    i.name as intersection_name,
    td.timestamp,
    td.vehicle_count,
    td.average_speed,
    td.congestion_level,
    td.queue_length,
    td.travel_time,
    td.weather_condition,
    td.temperature,
    td.air_quality_aqi,
    td.noise_level,
    td.data_quality_score,
    td.predicted_congestion,
    td.prediction_confidence
FROM traffic_data td
JOIN intersections i ON td.intersection_id = i.intersection_id
WHERE td.timestamp >= NOW() - INTERVAL '5 minutes'
ORDER BY td.timestamp DESC;

-- View for active incidents
CREATE OR REPLACE VIEW active_incidents_view AS
SELECT
    ti.*,
    i.name as intersection_name,
    i.latitude,
    i.longitude,
    EXTRACT(EPOCH FROM (NOW() - ti.reported_at)) / 60 as minutes_since_reported,
    EXTRACT(EPOCH FROM (NOW() - ti.confirmed_at)) / 60 as minutes_since_confirmed
FROM traffic_incidents ti
LEFT JOIN intersections i ON ti.intersection_id = i.intersection_id
WHERE ti.status NOT IN ('resolved', 'cancelled', 'false_alarm')
ORDER BY ti.priority DESC, ti.reported_at DESC;

-- View for device health status
CREATE OR REPLACE VIEW device_health_status AS
SELECT
    id.device_id,
    id.device_type,
    id.status,
    id.battery_level,
    id.last_seen,
    i.name as intersection_name,
    EXTRACT(EPOCH FROM (NOW() - id.last_seen)) / 60 as minutes_since_last_seen,
    CASE
        WHEN id.last_seen < NOW() - INTERVAL '30 minutes' THEN 'offline'
        WHEN id.battery_level < 20 THEN 'low_battery'
        WHEN id.error_rate > 0.05 THEN 'high_error_rate'
        ELSE 'healthy'
    END as health_status
FROM iot_devices id
LEFT JOIN intersections i ON id.intersection_id = i.intersection_id
ORDER BY
    CASE
        WHEN id.last_seen < NOW() - INTERVAL '30 minutes' THEN 1
        WHEN id.battery_level < 20 THEN 2
        WHEN id.error_rate > 0.05 THEN 3
        ELSE 4
    END,
    id.last_seen DESC;

-- View for traffic analytics summary
CREATE OR REPLACE VIEW traffic_analytics_summary AS
SELECT
    td.intersection_id,
    i.name as intersection_name,
    DATE_TRUNC('hour', td.timestamp) as hour_bucket,
    COUNT(*) as data_points,
    AVG(td.vehicle_count) as avg_vehicle_count,
    AVG(td.average_speed) as avg_speed,
    AVG(td.travel_time) as avg_travel_time,
    MODE() WITHIN GROUP (ORDER BY td.congestion_level) as dominant_congestion,
    AVG(td.air_quality_aqi) as avg_aqi,
    AVG(td.noise_level) as avg_noise,
    AVG(td.carbon_emissions) as avg_emissions
FROM traffic_data td
JOIN intersections i ON td.intersection_id = i.intersection_id
WHERE td.timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY td.intersection_id, i.name, DATE_TRUNC('hour', td.timestamp)
ORDER BY td.intersection_id, hour_bucket DESC;

-- View for prediction accuracy metrics
CREATE OR REPLACE VIEW prediction_accuracy_metrics AS
SELECT
    tp.intersection_id,
    i.name as intersection_name,
    tp.prediction_horizon,
    COUNT(*) as total_predictions,
    AVG(tp.confidence_score) as avg_confidence,
    AVG(tp.accuracy_score) as avg_accuracy,
    STDDEV(tp.accuracy_score) as accuracy_stddev,
    MIN(tp.accuracy_score) as min_accuracy,
    MAX(tp.accuracy_score) as max_accuracy,
    AVG(tp.error_metrics->>'mae')::NUMERIC as avg_mean_absolute_error,
    AVG(tp.error_metrics->>'rmse')::NUMERIC as avg_root_mean_squared_error
FROM traffic_predictions tp
JOIN intersections i ON tp.intersection_id = i.intersection_id
WHERE tp.actual_congestion_level IS NOT NULL
AND tp.timestamp >= NOW() - INTERVAL '30 days'
GROUP BY tp.intersection_id, i.name, tp.prediction_horizon
ORDER BY tp.intersection_id, tp.prediction_horizon;

-- ===========================================
-- DEFAULT DATA INSERTION
-- ===========================================

-- Insert default system configuration
INSERT INTO system_config (config_key, config_value, description) VALUES
('system.version', '"2.1.0"', 'Current system version'),
('system.maintenance_mode', 'false', 'System maintenance mode flag'),
('data.retention.traffic_data', '90', 'Days to retain traffic data'),
('data.retention.predictions', '30', 'Days to retain prediction data'),
('data.retention.incidents', '365', 'Days to retain incident data'),
('alerts.email.enabled', 'true', 'Enable email alerts'),
('alerts.slack.enabled', 'true', 'Enable Slack alerts'),
('monitoring.metrics.enabled', 'true', 'Enable metrics collection'),
('security.session_timeout', '3600', 'Session timeout in seconds'),
('ai.model_update_interval', '86400', 'Model update interval in seconds')
ON CONFLICT (config_key) DO NOTHING;

-- Create default admin user (password should be changed)
INSERT INTO users (username, email, full_name, role, department) VALUES
('admin', 'admin@smartcitytraffic.gov', 'System Administrator', 'admin', 'IT')
ON CONFLICT (username) DO NOTHING;

-- ===========================================
-- PARTITIONING MAINTENANCE FUNCTIONS
-- ===========================================

-- Function to create future partitions
CREATE OR REPLACE FUNCTION create_future_partitions()
RETURNS VOID AS $$
DECLARE
    partition_date DATE;
    partition_name TEXT;
    start_date DATE;
    end_date DATE;
BEGIN
    -- Create partitions for next 3 months
    FOR i IN 0..2 LOOP
        partition_date := DATE_TRUNC('month', NOW() + INTERVAL '1 month' * i);
        partition_name := 'traffic_data_y' || TO_CHAR(partition_date, 'YYYY') || 'm' || TO_CHAR(partition_date, 'MM');
        start_date := partition_date;
        end_date := partition_date + INTERVAL '1 month';

        -- Check if partition already exists
        IF NOT EXISTS (
            SELECT 1 FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relname = partition_name AND n.nspname = 'traffic_optimization'
        ) THEN
            EXECUTE format('CREATE TABLE %I PARTITION OF traffic_data FOR VALUES FROM (%L) TO (%L)',
                partition_name, start_date, end_date);

            RAISE NOTICE 'Created partition: %', partition_name;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to drop old partitions
CREATE OR REPLACE FUNCTION drop_old_partitions(retention_months INTEGER DEFAULT 12)
RETURNS VOID AS $$
DECLARE
    partition_record RECORD;
    cutoff_date DATE;
BEGIN
    cutoff_date := DATE_TRUNC('month', NOW() - INTERVAL '1 month' * retention_months);

    FOR partition_record IN
        SELECT
            c.relname as partition_name,
            pg_get_expr(c.relpartbound, c.oid) as partition_bound
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'traffic_optimization'
        AND c.relname LIKE 'traffic_data_y%m%'
        AND c.relkind = 'r'
    LOOP
        -- Extract partition end date from bound expression
        -- This is a simplified check - in production, you'd want more robust parsing
        IF partition_record.partition_bound LIKE '%TO%' THEN
            -- Check if this partition is older than retention period
            -- (Detailed implementation would parse the actual date from partition_bound)

            RAISE NOTICE 'Would drop old partition: % (bound: %)', partition_record.partition_name, partition_record.partition_bound;
            -- EXECUTE format('DROP TABLE %I', partition_record.partition_name);
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ===========================================
-- PERMISSIONS AND SECURITY
-- ===========================================

-- Create roles
CREATE ROLE traffic_admin;
CREATE ROLE traffic_operator;
CREATE ROLE traffic_analyst;
CREATE ROLE traffic_viewer;

-- Grant permissions
GRANT USAGE ON SCHEMA traffic_optimization TO traffic_admin, traffic_operator, traffic_analyst, traffic_viewer;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA traffic_optimization TO traffic_admin;
GRANT SELECT, INSERT, UPDATE ON traffic_data, traffic_incidents, iot_devices TO traffic_operator;
GRANT SELECT ON ALL TABLES IN SCHEMA traffic_optimization TO traffic_analyst;
GRANT SELECT ON current_traffic_status, active_incidents_view TO traffic_viewer;

-- Grant permissions on sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA traffic_optimization TO traffic_admin, traffic_operator;

-- Grant permissions on views
GRANT SELECT ON current_traffic_status TO traffic_viewer, traffic_analyst, traffic_operator, traffic_admin;
GRANT SELECT ON active_incidents_view TO traffic_viewer, traffic_analyst, traffic_operator, traffic_admin;
GRANT SELECT ON device_health_status TO traffic_viewer, traffic_analyst, traffic_operator, traffic_admin;
GRANT SELECT ON traffic_analytics_summary TO traffic_analyst, traffic_operator, traffic_admin;
GRANT SELECT ON prediction_accuracy_metrics TO traffic_analyst, traffic_operator, traffic_admin;

-- Row Level Security (RLS) policies (optional - for multi-tenant scenarios)
-- ALTER TABLE traffic_data ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY traffic_data_policy ON traffic_data FOR ALL USING (intersection_id IN (SELECT intersection_id FROM user_intersections WHERE user_id = current_user_id()));

-- ===========================================
-- FINAL SETUP
-- ===========================================

-- Create indexes for system tables
CREATE INDEX IF NOT EXISTS idx_system_config_scope ON system_config (config_type, scope_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_table_record ON audit_log (table_name, record_id);

-- Set default search path for future connections
ALTER DATABASE smart_city_traffic SET search_path TO traffic_optimization, public;

-- Create maintenance job schedule (requires pg_cron extension)
-- SELECT cron.schedule('create-future-partitions', '0 2 * * 1', 'SELECT create_future_partitions()');
-- SELECT cron.schedule('cleanup-old-data', '0 3 * * 1', 'SELECT drop_old_partitions()');

-- Final comments
COMMENT ON SCHEMA traffic_optimization IS 'Smart City Traffic Optimization Platform - Main Schema';
COMMENT ON TABLE intersections IS 'Traffic intersections with geospatial and operational data';
COMMENT ON TABLE traffic_data IS 'Real-time and historical traffic data (partitioned by timestamp)';
COMMENT ON TABLE traffic_predictions IS 'AI model predictions for traffic conditions';
COMMENT ON TABLE traffic_incidents IS 'Traffic incidents and disruptions';
COMMENT ON TABLE iot_devices IS 'IoT sensors and devices registry';
COMMENT ON TABLE users IS 'User accounts and authentication data';
COMMENT ON TABLE analytics_reports IS 'Generated analytics reports and summaries';

-- Database initialization complete
SELECT 'Smart City Traffic Optimization Database initialized successfully' as status;
