-- Additional Tables Migration
-- Migration: 003_add_additional_tables
-- Created: 2025-11-01
-- Description: Add tables for enhanced functionality

-- =====================================================
-- SYSTEM CONFIGURATION TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS system_config (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    config_key VARCHAR(255) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    category VARCHAR(100) DEFAULT 'general',
    is_encrypted BOOLEAN DEFAULT FALSE,
    updated_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for system config
CREATE INDEX IF NOT EXISTS idx_system_config_key ON system_config (config_key);
CREATE INDEX IF NOT EXISTS idx_system_config_category ON system_config (category);

-- =====================================================
-- SENSOR READINGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS sensor_readings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    device_id UUID NOT NULL REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_type VARCHAR(50) NOT NULL, -- 'traffic_flow', 'speed', 'occupancy', 'air_quality', 'noise', 'temperature'
    sensor_value NUMERIC NOT NULL,
    unit VARCHAR(20), -- 'vehicles/min', 'km/h', 'percentage', 'µg/m³', 'dB', '°C'
    quality INTEGER CHECK (quality >= 0 AND quality <= 100), -- Data quality score
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    metadata JSONB, -- Additional sensor-specific data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for sensor readings
CREATE INDEX IF NOT EXISTS idx_sensor_readings_device_timestamp ON sensor_readings (device_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_type_timestamp ON sensor_readings (sensor_type, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_readings_quality ON sensor_readings (quality) WHERE quality < 80;

-- Partitioning for sensor readings (monthly partitions)
CREATE TABLE IF NOT EXISTS sensor_readings_y2024m11 PARTITION OF sensor_readings
    FOR VALUES FROM ('2024-11-01') TO ('2024-12-01');

CREATE TABLE IF NOT EXISTS sensor_readings_y2024m12 PARTITION OF sensor_readings
    FOR VALUES FROM ('2024-12-01') TO ('2025-01-01');

CREATE TABLE IF NOT EXISTS sensor_readings_y2025m01 PARTITION OF sensor_readings
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

-- =====================================================
-- SYSTEM LOGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS system_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    level VARCHAR(20) NOT NULL, -- 'error', 'warn', 'info', 'debug'
    service VARCHAR(100) NOT NULL, -- 'api', 'ai-engine', 'iot-manager', 'optimizer'
    message TEXT NOT NULL,
    context JSONB, -- Additional context data
    user_id UUID REFERENCES users(id),
    request_id VARCHAR(100), -- For tracking API requests
    stack_trace TEXT, -- For error logs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for system logs
CREATE INDEX IF NOT EXISTS idx_system_logs_timestamp ON system_logs (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_system_logs_level_timestamp ON system_logs (level, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_system_logs_service_level ON system_logs (service, level, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_system_logs_request_id ON system_logs (request_id) WHERE request_id IS NOT NULL;

-- =====================================================
-- API USAGE TRACKING
-- =====================================================

CREATE TABLE IF NOT EXISTS api_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    user_id UUID REFERENCES users(id),
    api_key_id VARCHAR(100), -- For API key authentication
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL, -- GET, POST, PUT, DELETE
    status_code INTEGER NOT NULL,
    response_time_ms INTEGER,
    request_size_bytes INTEGER,
    response_size_bytes INTEGER,
    user_agent TEXT,
    ip_address INET,
    country_code VARCHAR(3),
    city VARCHAR(100),
    metadata JSONB, -- Additional tracking data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for API usage
CREATE INDEX IF NOT EXISTS idx_api_usage_timestamp ON api_usage (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_user_timestamp ON api_usage (user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_endpoint_status ON api_usage (endpoint, status_code, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_api_usage_country ON api_usage (country_code) WHERE country_code IS NOT NULL;

-- =====================================================
-- OPTIMIZATION RULES TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS optimization_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_name VARCHAR(255) UNIQUE NOT NULL,
    rule_type VARCHAR(50) NOT NULL, -- 'traffic_signal', 'routing', 'congestion_management', 'emergency'
    priority INTEGER DEFAULT 1, -- 1=low, 5=high
    conditions JSONB NOT NULL, -- Rule trigger conditions
    actions JSONB NOT NULL, -- Actions to take when conditions met
    is_active BOOLEAN DEFAULT TRUE,
    effectiveness_score NUMERIC(3,2) CHECK (effectiveness_score >= 0 AND effectiveness_score <= 1),
    last_triggered TIMESTAMP WITH TIME ZONE,
    trigger_count INTEGER DEFAULT 0,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for optimization rules
CREATE INDEX IF NOT EXISTS idx_optimization_rules_type_active ON optimization_rules (rule_type, is_active);
CREATE INDEX IF NOT EXISTS idx_optimization_rules_priority ON optimization_rules (priority DESC);

-- =====================================================
-- NOTIFICATION SYSTEM TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS notification_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_name VARCHAR(255) UNIQUE NOT NULL,
    template_type VARCHAR(50) NOT NULL, -- 'email', 'sms', 'push', 'webhook'
    subject TEXT, -- For email notifications
    body TEXT NOT NULL,
    variables JSONB, -- Available template variables
    is_active BOOLEAN DEFAULT TRUE,
    language VARCHAR(5) DEFAULT 'en', -- Language code
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID REFERENCES notification_templates(id),
    recipient_type VARCHAR(50) NOT NULL, -- 'user', 'system', 'webhook'
    recipient_id VARCHAR(255), -- User ID, email, phone, webhook URL
    priority VARCHAR(20) DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
    status VARCHAR(20) DEFAULT 'pending', -- 'pending', 'sent', 'delivered', 'failed'
    subject TEXT,
    message TEXT NOT NULL,
    metadata JSONB, -- Notification-specific data
    scheduled_at TIMESTAMP WITH TIME ZONE,
    sent_at TIMESTAMP WITH TIME ZONE,
    delivered_at TIMESTAMP WITH TIME ZONE,
    failed_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for notifications
CREATE INDEX IF NOT EXISTS idx_notifications_recipient_status ON notifications (recipient_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_status_scheduled ON notifications (status, scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_priority_status ON notifications (priority, status);

-- =====================================================
-- ANALYTICS AND REPORTING TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS analytics_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_name VARCHAR(255) NOT NULL,
    report_type VARCHAR(50) NOT NULL, -- 'traffic_summary', 'congestion_analysis', 'environmental_impact', 'performance_metrics'
    date_range_start TIMESTAMP WITH TIME ZONE NOT NULL,
    date_range_end TIMESTAMP WITH TIME ZONE NOT NULL,
    parameters JSONB, -- Report generation parameters
    data JSONB NOT NULL, -- Report data
    charts JSONB, -- Chart configurations and data
    insights JSONB, -- AI-generated insights
    generated_by UUID REFERENCES users(id),
    generation_time_seconds NUMERIC(6,2),
    file_size_bytes INTEGER,
    download_count INTEGER DEFAULT 0,
    is_public BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for analytics reports
CREATE INDEX IF NOT EXISTS idx_analytics_reports_type_date ON analytics_reports (report_type, date_range_start DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_reports_public ON analytics_reports (is_public) WHERE is_public = TRUE;

CREATE TABLE IF NOT EXISTS report_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    schedule_name VARCHAR(255) UNIQUE NOT NULL,
    report_type VARCHAR(50) NOT NULL,
    frequency VARCHAR(50) NOT NULL, -- 'daily', 'weekly', 'monthly', 'quarterly'
    parameters JSONB NOT NULL,
    recipients JSONB NOT NULL, -- List of recipients
    next_run TIMESTAMP WITH TIME ZONE NOT NULL,
    last_run TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- WEATHER DATA INTEGRATION
-- =====================================================

CREATE TABLE IF NOT EXISTS weather_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    location_id UUID REFERENCES intersections(id) ON DELETE CASCADE,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    temperature NUMERIC(4,1), -- Celsius
    humidity NUMERIC(4,1), -- Percentage
    pressure NUMERIC(6,1), -- hPa
    wind_speed NUMERIC(5,2), -- km/h
    wind_direction INTEGER, -- Degrees (0-360)
    precipitation NUMERIC(5,2), -- mm/h
    visibility NUMERIC(6,1), -- meters
    uv_index NUMERIC(3,1), -- UV index
    air_quality_index INTEGER, -- AQI
    weather_condition VARCHAR(50), -- 'clear', 'clouds', 'rain', 'snow', 'fog', etc.
    weather_description TEXT,
    source VARCHAR(50) DEFAULT 'openweather', -- Data source
    forecast BOOLEAN DEFAULT FALSE, -- Whether this is forecast data
    forecast_hours_ahead INTEGER, -- Hours ahead if forecast
    accuracy_score NUMERIC(3,2), -- Forecast accuracy (0-1)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for weather data
CREATE INDEX IF NOT EXISTS idx_weather_data_location_timestamp ON weather_data (location_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_weather_data_forecast ON weather_data (forecast, timestamp) WHERE forecast = TRUE;

-- =====================================================
-- EMERGENCY RESPONSE TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS emergency_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    contact_type VARCHAR(50) NOT NULL, -- 'police', 'fire', 'ambulance', 'tow_truck', 'utilities'
    phone_number VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    address TEXT,
    coverage_area GEOMETRY(Polygon, 4326), -- Geographic coverage area
    priority INTEGER DEFAULT 1, -- 1=primary, 2=secondary, 3=tertiary
    response_time_minutes INTEGER, -- Expected response time
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for emergency contacts
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_type_active ON emergency_contacts (contact_type, is_active);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_coverage ON emergency_contacts USING GIST (coverage_area);

CREATE TABLE IF NOT EXISTS emergency_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    incident_id UUID REFERENCES incidents(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES emergency_contacts(id),
    response_type VARCHAR(50) NOT NULL, -- 'automatic', 'manual', 'coordinated'
    status VARCHAR(50) DEFAULT 'dispatched', -- 'dispatched', 'en_route', 'on_scene', 'completed', 'cancelled'
    dispatched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    en_route_at TIMESTAMP WITH TIME ZONE,
    on_scene_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    response_time_minutes INTEGER,
    notes TEXT,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for emergency responses
CREATE INDEX IF NOT EXISTS idx_emergency_responses_incident ON emergency_responses (incident_id);
CREATE INDEX IF NOT EXISTS idx_emergency_responses_status ON emergency_responses (status, dispatched_at DESC);

-- =====================================================
-- MAINTENANCE AND INSPECTION TABLES
-- =====================================================

CREATE TABLE IF NOT EXISTS maintenance_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_type VARCHAR(50) NOT NULL, -- 'traffic_light', 'camera', 'sensor', 'road_surface'
    asset_id UUID NOT NULL, -- References to specific assets
    maintenance_type VARCHAR(100) NOT NULL, -- 'inspection', 'cleaning', 'repair', 'replacement'
    frequency_days INTEGER NOT NULL,
    last_maintenance TIMESTAMP WITH TIME ZONE,
    next_maintenance TIMESTAMP WITH TIME ZONE NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal', -- 'low', 'normal', 'high', 'critical'
    estimated_duration_hours NUMERIC(4,1),
    estimated_cost NUMERIC(10,2),
    assigned_to UUID REFERENCES users(id),
    status VARCHAR(50) DEFAULT 'scheduled', -- 'scheduled', 'in_progress', 'completed', 'overdue'
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for maintenance schedules
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_next ON maintenance_schedules (next_maintenance, priority DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_schedules_asset ON maintenance_schedules (asset_type, asset_id);

CREATE TABLE IF NOT EXISTS maintenance_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    schedule_id UUID REFERENCES maintenance_schedules(id),
    asset_type VARCHAR(50) NOT NULL,
    asset_id UUID NOT NULL,
    maintenance_type VARCHAR(100) NOT NULL,
    performed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    performed_by UUID REFERENCES users(id),
    duration_hours NUMERIC(4,1),
    actual_cost NUMERIC(10,2),
    findings TEXT, -- What was found during maintenance
    actions_taken TEXT, -- What was done
    parts_replaced JSONB, -- Parts replaced with costs
    recommendations TEXT, -- Future recommendations
    photos JSONB, -- URLs to maintenance photos
    next_maintenance_due TIMESTAMP WITH TIME ZONE,
    quality_rating INTEGER CHECK (quality_rating >= 1 AND quality_rating <= 5),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for maintenance records
CREATE INDEX IF NOT EXISTS idx_maintenance_records_asset_date ON maintenance_records (asset_type, asset_id, performed_at DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_records_performed_by ON maintenance_records (performed_by, performed_at DESC);

-- =====================================================
-- AUDIT LOGS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    user_id UUID REFERENCES users(id),
    action VARCHAR(100) NOT NULL, -- 'create', 'update', 'delete', 'login', 'logout'
    resource_type VARCHAR(100) NOT NULL, -- 'user', 'intersection', 'traffic_data', etc.
    resource_id UUID,
    old_values JSONB, -- Previous values for updates
    new_values JSONB, -- New values for creates/updates
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(100),
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT,
    metadata JSONB, -- Additional audit data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for audit logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_timestamp ON audit_logs (user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_resource ON audit_logs (resource_type, resource_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_timestamp ON audit_logs (action, timestamp DESC);

-- =====================================================
-- DATA QUALITY MONITORING
-- =====================================================

CREATE TABLE IF NOT EXISTS data_quality_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_date DATE NOT NULL,
    data_source VARCHAR(100) NOT NULL, -- 'traffic_sensor', 'camera', 'weather_api', etc.
    source_id UUID, -- Specific source identifier
    total_records INTEGER NOT NULL,
    valid_records INTEGER NOT NULL,
    invalid_records INTEGER NOT NULL,
    completeness_score NUMERIC(5,4), -- 0.0000 to 1.0000
    accuracy_score NUMERIC(5,4), -- 0.0000 to 1.0000
    timeliness_score NUMERIC(5,4), -- 0.0000 to 1.0000
    consistency_score NUMERIC(5,4), -- 0.0000 to 1.0000
    issues_found JSONB, -- Details of quality issues
    improvement_actions JSONB, -- Recommended actions
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for data quality metrics
CREATE INDEX IF NOT EXISTS idx_data_quality_metrics_date_source ON data_quality_metrics (metric_date DESC, data_source);
CREATE UNIQUE INDEX IF NOT EXISTS idx_data_quality_metrics_unique ON data_quality_metrics (metric_date, data_source, source_id);

-- =====================================================
-- FINAL CONSTRAINTS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add updated_at triggers to all tables that have this column
CREATE TRIGGER update_system_config_updated_at BEFORE UPDATE ON system_config FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_optimization_rules_updated_at BEFORE UPDATE ON optimization_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notification_templates_updated_at BEFORE UPDATE ON notification_templates FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_notifications_updated_at BEFORE UPDATE ON notifications FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_report_schedules_updated_at BEFORE UPDATE ON report_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_emergency_contacts_updated_at BEFORE UPDATE ON emergency_contacts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_emergency_responses_updated_at BEFORE UPDATE ON emergency_responses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_maintenance_schedules_updated_at BEFORE UPDATE ON maintenance_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically create audit logs
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
DECLARE
    old_row JSONB;
    new_row JSONB;
    action_type VARCHAR(100);
BEGIN
    -- Determine action type
    IF TG_OP = 'INSERT' THEN
        action_type := 'create';
        old_row := NULL;
        new_row := row_to_json(NEW)::JSONB;
    ELSIF TG_OP = 'UPDATE' THEN
        action_type := 'update';
        old_row := row_to_json(OLD)::JSONB;
        new_row := row_to_json(NEW)::JSONB;
    ELSIF TG_OP = 'DELETE' THEN
        action_type := 'delete';
        old_row := row_to_json(OLD)::JSONB;
        new_row := NULL;
    END IF;

    -- Insert audit log
    INSERT INTO audit_logs (
        user_id, action, resource_type, resource_id,
        old_values, new_values, metadata
    ) VALUES (
        NEW.updated_by, -- Assuming tables have updated_by column
        action_type,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        old_row,
        new_row,
        jsonb_build_object('trigger', TG_NAME, 'operation', TG_OP)
    );

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Add audit triggers to critical tables
CREATE TRIGGER audit_users_trigger AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER audit_intersections_trigger AFTER INSERT OR UPDATE OR DELETE ON intersections
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER audit_incidents_trigger AFTER INSERT OR UPDATE OR DELETE ON incidents
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
