-- Performance optimization migration
-- Migration: 002_add_indexes_performance
-- Created: 2025-11-01
-- Description: Add performance indexes and optimizations

-- =====================================================
-- ADDITIONAL INDEXES FOR PERFORMANCE
-- =====================================================

-- Traffic data - additional composite indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_traffic_data_intersection_congestion_timestamp
    ON traffic_data (intersection_id, congestion_level, timestamp DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_traffic_data_weather_timestamp
    ON traffic_data (weather_condition, timestamp DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_traffic_data_vehicle_count_timestamp
    ON traffic_data (vehicle_count, timestamp DESC);

-- Partial indexes for common queries
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_traffic_data_recent_high_congestion
    ON traffic_data (intersection_id, timestamp DESC, vehicle_count)
    WHERE congestion_level IN ('high', 'severe') AND timestamp > NOW() - INTERVAL '24 hours';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_traffic_data_incidents_recent
    ON traffic_data (intersection_id, timestamp DESC)
    WHERE incident_detected = true AND timestamp > NOW() - INTERVAL '7 days';

-- Incidents - additional indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_incidents_location_timestamp
    ON incidents USING GIST (location) WHERE created_at > NOW() - INTERVAL '30 days';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_incidents_status_priority
    ON incidents (status, priority DESC, created_at DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_incidents_type_severity
    ON incidents (type, severity, created_at DESC);

-- IoT devices - additional indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_iot_devices_protocol_status
    ON iot_devices (protocol, status);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_iot_devices_battery_signal
    ON iot_devices (battery_level, signal_strength) WHERE status = 'online';

-- Sensor readings - additional indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sensor_readings_device_type_timestamp
    ON sensor_readings (device_id, sensor_type, timestamp DESC);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_sensor_readings_quality_timestamp
    ON sensor_readings (quality, timestamp DESC) WHERE quality < 80;

-- System logs - additional indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_system_logs_level_timestamp
    ON system_logs (level, timestamp DESC) WHERE timestamp > NOW() - INTERVAL '7 days';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_system_logs_service_level
    ON system_logs (service, level, timestamp DESC);

-- API usage - additional indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_api_usage_endpoint_status_timestamp
    ON api_usage (endpoint, status_code, timestamp DESC) WHERE timestamp > NOW() - INTERVAL '30 days';

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_api_usage_user_endpoint
    ON api_usage (user_id, endpoint, timestamp DESC);

-- =====================================================
-- MATERIALIZED VIEWS FOR COMMON QUERIES
-- =====================================================

-- Real-time congestion overview
CREATE MATERIALIZED VIEW IF NOT EXISTS realtime_congestion_overview AS
SELECT
    i.id as intersection_id,
    i.name as intersection_name,
    i.latitude,
    i.longitude,
    i.type as intersection_type,
    td.timestamp as last_update,
    td.vehicle_count,
    td.average_speed,
    td.congestion_level,
    td.queue_length,
    td.travel_time,
    td.incident_detected,
    CASE
        WHEN td.timestamp > NOW() - INTERVAL '5 minutes' THEN 'current'
        WHEN td.timestamp > NOW() - INTERVAL '15 minutes' THEN 'recent'
        ELSE 'stale'
    END as data_freshness
FROM intersections i
LEFT JOIN LATERAL (
    SELECT * FROM traffic_data
    WHERE intersection_id = i.id
    ORDER BY timestamp DESC
    LIMIT 1
) td ON true;

-- Create unique index for the materialized view
CREATE UNIQUE INDEX IF NOT EXISTS idx_realtime_congestion_overview_intersection
    ON realtime_congestion_overview (intersection_id);

-- Daily traffic summary
CREATE MATERIALIZED VIEW IF NOT EXISTS daily_traffic_summary AS
SELECT
    intersection_id,
    DATE(timestamp) as date,
    COUNT(*) as total_readings,
    AVG(vehicle_count) as avg_daily_traffic,
    MAX(vehicle_count) as peak_traffic,
    MIN(vehicle_count) as min_traffic,
    AVG(average_speed) as avg_speed,
    MODE() WITHIN GROUP (ORDER BY congestion_level) as dominant_congestion,
    SUM(CASE WHEN incident_detected THEN 1 ELSE 0 END) as incident_count,
    AVG(temperature) as avg_temperature,
    SUM(precipitation) as total_precipitation
FROM traffic_data
WHERE timestamp >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY intersection_id, DATE(timestamp)
ORDER BY date DESC, intersection_id;

-- Create unique index for the materialized view
CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_traffic_summary_intersection_date
    ON daily_traffic_summary (intersection_id, date);

-- IoT device health summary
CREATE MATERIALIZED VIEW IF NOT EXISTS iot_device_health_summary AS
SELECT
    d.id as device_id,
    d.device_id as device_identifier,
    d.name,
    d.type,
    d.status,
    d.last_seen,
    EXTRACT(EPOCH FROM (NOW() - d.last_seen))/3600 as hours_since_last_seen,
    d.battery_level,
    d.signal_strength,
    COUNT(sr.id) as total_readings_last_24h,
    AVG(sr.quality) as avg_data_quality_last_24h,
    MAX(sr.timestamp) as last_reading_time,
    COUNT(CASE WHEN sr.quality < 80 THEN 1 END) as low_quality_readings_last_24h
FROM iot_devices d
LEFT JOIN sensor_readings sr ON d.id = sr.device_id
    AND sr.timestamp >= NOW() - INTERVAL '24 hours'
GROUP BY d.id, d.device_id, d.name, d.type, d.status, d.last_seen, d.battery_level, d.signal_strength;

-- Create unique index for the materialized view
CREATE UNIQUE INDEX IF NOT EXISTS idx_iot_device_health_summary_device
    ON iot_device_health_summary (device_id);

-- =====================================================
-- PARTITIONING SETUP FOR LARGE TABLES
-- =====================================================

-- Function to create monthly partitions for traffic_data
CREATE OR REPLACE FUNCTION create_traffic_data_partition(start_date DATE, end_date DATE)
RETURNS VOID AS $$
DECLARE
    partition_name TEXT;
    partition_start DATE := start_date;
BEGIN
    WHILE partition_start < end_date LOOP
        partition_name := 'traffic_data_' || TO_CHAR(partition_start, 'YYYY_MM');

        -- Check if partition already exists
        IF NOT EXISTS (
            SELECT 1 FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relname = partition_name AND n.nspname = 'public'
        ) THEN
            EXECUTE format(
                'CREATE TABLE IF NOT EXISTS %I PARTITION OF traffic_data
                FOR VALUES FROM (%L) TO (%L)',
                partition_name,
                partition_start,
                partition_start + INTERVAL '1 month'
            );

            -- Add indexes to partition
            EXECUTE format(
                'CREATE INDEX IF NOT EXISTS idx_%s_intersection_timestamp ON %I (intersection_id, timestamp DESC)',
                partition_name, partition_name
            );
        END IF;

        partition_start := partition_start + INTERVAL '1 month';
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Create partitions for the next 12 months
SELECT create_traffic_data_partition(CURRENT_DATE, CURRENT_DATE + INTERVAL '12 months');

-- =====================================================
-- QUERY OPTIMIZATION FUNCTIONS
-- =====================================================

-- Function to get traffic summary for multiple intersections
CREATE OR REPLACE FUNCTION get_multi_intersection_traffic_summary(
    intersection_ids UUID[],
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW() - INTERVAL '1 hour',
    end_time TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)
RETURNS TABLE (
    intersection_id UUID,
    reading_count BIGINT,
    avg_vehicle_count NUMERIC,
    avg_speed NUMERIC,
    max_congestion VARCHAR,
    incident_count BIGINT,
    avg_temperature NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        td.intersection_id,
        COUNT(*) as reading_count,
        ROUND(AVG(td.vehicle_count)::numeric, 1) as avg_vehicle_count,
        ROUND(AVG(td.average_speed)::numeric, 1) as avg_speed,
        MODE() WITHIN GROUP (ORDER BY td.congestion_level) as max_congestion,
        COUNT(CASE WHEN td.incident_detected THEN 1 END) as incident_count,
        ROUND(AVG(td.temperature)::numeric, 1) as avg_temperature
    FROM traffic_data td
    WHERE td.intersection_id = ANY(intersection_ids)
        AND td.timestamp BETWEEN start_time AND end_time
    GROUP BY td.intersection_id
    ORDER BY td.intersection_id;
END;
$$ LANGUAGE plpgsql;

-- Function to find nearest intersections to a point
CREATE OR REPLACE FUNCTION find_nearest_intersections(
    center_lat DOUBLE PRECISION,
    center_lng DOUBLE PRECISION,
    max_distance DOUBLE PRECISION DEFAULT 2000,
    limit_count INTEGER DEFAULT 10
)
RETURNS TABLE (
    intersection_id UUID,
    name VARCHAR,
    distance DOUBLE PRECISION,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    type VARCHAR
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        i.id,
        i.name,
        ST_Distance(i.location, ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326))::DOUBLE PRECISION as distance,
        i.latitude,
        i.longitude,
        i.type
    FROM intersections i
    WHERE ST_DWithin(
        i.location,
        ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326),
        max_distance
    )
    ORDER BY i.location <-> ST_SetSRID(ST_MakePoint(center_lng, center_lat), 4326)
    LIMIT limit_count;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- DATA CLEANUP POLICIES
-- =====================================================

-- Function to clean old data based on retention policies
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS TABLE (
    table_name TEXT,
    records_deleted BIGINT,
    oldest_record TIMESTAMP WITH TIME ZONE
) AS $$
DECLARE
    traffic_deleted BIGINT;
    sensor_deleted BIGINT;
    logs_deleted BIGINT;
    api_deleted BIGINT;
    oldest_traffic TIMESTAMP WITH TIME ZONE;
    oldest_sensor TIMESTAMP WITH TIME ZONE;
    oldest_logs TIMESTAMP WITH TIME ZONE;
    oldest_api TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Clean traffic data (keep 90 days)
    DELETE FROM traffic_data WHERE timestamp < NOW() - INTERVAL '90 days';
    GET DIAGNOSTICS traffic_deleted = ROW_COUNT;

    SELECT MIN(timestamp) INTO oldest_traffic FROM traffic_data;

    -- Clean sensor readings (keep 180 days)
    DELETE FROM sensor_readings WHERE timestamp < NOW() - INTERVAL '180 days';
    GET DIAGNOSTICS sensor_deleted = ROW_COUNT;

    SELECT MIN(timestamp) INTO oldest_sensor FROM sensor_readings;

    -- Clean system logs (keep 365 days)
    DELETE FROM system_logs WHERE timestamp < NOW() - INTERVAL '365 days';
    GET DIAGNOSTICS logs_deleted = ROW_COUNT;

    SELECT MIN(timestamp) INTO oldest_logs FROM system_logs;

    -- Clean API usage logs (keep 180 days)
    DELETE FROM api_usage WHERE timestamp < NOW() - INTERVAL '180 days';
    GET DIAGNOSTICS api_deleted = ROW_COUNT;

    SELECT MIN(timestamp) INTO oldest_api FROM api_usage;

    RETURN QUERY
    SELECT 'traffic_data'::TEXT, traffic_deleted, oldest_traffic
    UNION ALL
    SELECT 'sensor_readings'::TEXT, sensor_deleted, oldest_sensor
    UNION ALL
    SELECT 'system_logs'::TEXT, logs_deleted, oldest_logs
    UNION ALL
    SELECT 'api_usage'::TEXT, api_deleted, oldest_api;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- MONITORING AND ALERTING FUNCTIONS
-- =====================================================

-- Function to get system health metrics
CREATE OR REPLACE FUNCTION get_system_health_metrics()
RETURNS TABLE (
    metric_name TEXT,
    metric_value NUMERIC,
    status TEXT,
    last_updated TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    -- Traffic data freshness
    SELECT
        'avg_data_freshness_minutes'::TEXT,
        EXTRACT(EPOCH FROM (NOW() - AVG(timestamp)))/60::NUMERIC,
        CASE
            WHEN EXTRACT(EPOCH FROM (NOW() - AVG(timestamp)))/60 < 10 THEN 'healthy'
            WHEN EXTRACT(EPOCH FROM (NOW() - AVG(timestamp)))/60 < 30 THEN 'warning'
            ELSE 'critical'
        END,
        NOW()
    FROM (
        SELECT DISTINCT ON (intersection_id) timestamp
        FROM traffic_data
        ORDER BY intersection_id, timestamp DESC
    ) latest_readings

    UNION ALL

    -- IoT device online percentage
    SELECT
        'iot_device_online_percentage'::TEXT,
        (COUNT(CASE WHEN status = 'online' THEN 1 END)::NUMERIC / COUNT(*)) * 100,
        CASE
            WHEN (COUNT(CASE WHEN status = 'online' THEN 1 END)::NUMERIC / COUNT(*)) > 0.8 THEN 'healthy'
            WHEN (COUNT(CASE WHEN status = 'online' THEN 1 END)::NUMERIC / COUNT(*)) > 0.6 THEN 'warning'
            ELSE 'critical'
        END,
        NOW()
    FROM iot_devices

    UNION ALL

    -- Recent incident count
    SELECT
        'incidents_last_24h'::TEXT,
        COUNT(*)::NUMERIC,
        CASE
            WHEN COUNT(*) < 10 THEN 'healthy'
            WHEN COUNT(*) < 25 THEN 'warning'
            ELSE 'critical'
        END,
        NOW()
    FROM incidents
    WHERE created_at >= NOW() - INTERVAL '24 hours'

    UNION ALL

    -- Database size
    SELECT
        'database_size_mb'::TEXT,
        pg_database_size(current_database())::NUMERIC / 1024 / 1024,
        CASE
            WHEN pg_database_size(current_database()) < 1000000000 THEN 'healthy' -- 1GB
            WHEN pg_database_size(current_database()) < 5000000000 THEN 'warning' -- 5GB
            ELSE 'critical'
        END,
        NOW();
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- SCHEDULED MAINTENANCE
-- =====================================================

-- Refresh materialized views (call this periodically)
CREATE OR REPLACE FUNCTION refresh_analytics_views()
RETURNS VOID AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY realtime_congestion_overview;
    REFRESH MATERIALIZED VIEW CONCURRENTLY daily_traffic_summary;
    REFRESH MATERIALIZED VIEW CONCURRENTLY iot_device_health_summary;

    -- Update the last refresh timestamp
    INSERT INTO system_config (config_key, config_value, description, updated_by)
    VALUES (
        'analytics.last_refresh',
        jsonb_build_object('timestamp', NOW(), 'status', 'completed'),
        'Last analytics refresh timestamp',
        (SELECT id FROM users WHERE role = 'admin' LIMIT 1)
    )
    ON CONFLICT (config_key) DO UPDATE SET
        config_value = EXCLUDED.config_value,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- FINAL OPTIMIZATION
-- =====================================================

-- Analyze tables for query optimization
ANALYZE traffic_data;
ANALYZE incidents;
ANALYZE iot_devices;
ANALYZE sensor_readings;
ANALYZE system_logs;
ANALYZE api_usage;

-- Vacuum analyze for maintenance
VACUUM ANALYZE;
