-- Seed data for traffic data
-- This file populates the traffic_data table with realistic historical data

-- Function to generate traffic data for a specific intersection and time period
CREATE OR REPLACE FUNCTION generate_traffic_data_for_intersection(
    intersection_uuid UUID,
    start_timestamp TIMESTAMP WITH TIME ZONE,
    end_timestamp TIMESTAMP WITH TIME ZONE,
    records_count INTEGER DEFAULT 1000
) RETURNS VOID AS $$
DECLARE
    current_time TIMESTAMP WITH TIME ZONE := start_timestamp;
    interval_minutes INTEGER := 5; -- 5-minute intervals
    record_counter INTEGER := 0;
BEGIN
    WHILE current_time <= end_timestamp AND record_counter < records_count LOOP
        -- Generate realistic traffic data based on time of day and patterns
        INSERT INTO traffic_data (
            intersection_id, timestamp, vehicle_count, average_speed, congestion_level,
            queue_length, travel_time, weather_condition, temperature, humidity,
            wind_speed, precipitation, vehicle_types, incident_detected, metadata
        ) VALUES (
            intersection_uuid,
            current_time,
            generate_vehicle_count(current_time),
            generate_average_speed(current_time),
            generate_congestion_level(current_time),
            generate_queue_length(current_time),
            generate_travel_time(current_time),
            generate_weather_condition(current_time),
            generate_temperature(current_time),
            generate_humidity(current_time),
            generate_wind_speed(current_time),
            generate_precipitation(current_time),
            generate_vehicle_types(current_time),
            random() < 0.05, -- 5% chance of incident
            jsonb_build_object(
                'data_source', 'historical_seed',
                'processing_time', (random() * 100 + 50)::integer,
                'data_quality', (random() * 20 + 80)::integer,
                'anomalies', CASE WHEN random() < 0.1 THEN '["outlier_detection"]' ELSE '[]' END
            )
        );

        current_time := current_time + (interval_minutes || ' minutes')::INTERVAL;
        record_counter := record_counter + 1;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Helper functions for generating realistic traffic data
CREATE OR REPLACE FUNCTION generate_vehicle_count(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS INTEGER AS $$
DECLARE
    hour_val INTEGER := EXTRACT(hour FROM timestamp_val);
    dow_val INTEGER := EXTRACT(dow FROM timestamp_val);
    base_count INTEGER;
BEGIN
    -- Base traffic patterns
    IF dow_val = 0 OR dow_val = 6 THEN
        -- Weekend
        base_count := 30;
    ELSE
        -- Weekday
        base_count := 50;
    END IF;

    -- Peak hours multiplier
    IF (hour_val >= 7 AND hour_val <= 9) OR (hour_val >= 16 AND hour_val <= 18) THEN
        base_count := (base_count * 2.5)::INTEGER;
    ELSIF hour_val >= 11 AND hour_val <= 14 THEN
        base_count := (base_count * 1.8)::INTEGER;
    ELSIF hour_val >= 22 OR hour_val <= 5 THEN
        base_count := (base_count * 0.3)::INTEGER;
    END IF;

    -- Add randomness (±30%)
    RETURN GREATEST(0, base_count + (base_count * (random() - 0.5) * 0.6)::INTEGER);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_average_speed(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL AS $$
DECLARE
    vehicle_count INTEGER := generate_vehicle_count(timestamp_val);
    base_speed DECIMAL := 45.0; -- Base speed in km/h
    speed_reduction DECIMAL;
BEGIN
    -- Speed decreases with traffic volume
    speed_reduction := (vehicle_count / 100.0) * 25.0; -- Up to 25 km/h reduction
    base_speed := GREATEST(5.0, base_speed - speed_reduction);

    -- Add randomness (±15%)
    RETURN ROUND((base_speed + (base_speed * (random() - 0.5) * 0.3))::numeric, 1);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_congestion_level(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS VARCHAR AS $$
DECLARE
    vehicle_count INTEGER := generate_vehicle_count(timestamp_val);
    avg_speed DECIMAL := generate_average_speed(timestamp_val);
BEGIN
    IF vehicle_count > 80 AND avg_speed < 20 THEN
        RETURN 'severe';
    ELSIF vehicle_count > 60 AND avg_speed < 30 THEN
        RETURN 'high';
    ELSIF vehicle_count > 40 AND avg_speed < 35 THEN
        RETURN 'medium';
    ELSE
        RETURN 'low';
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_queue_length(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL AS $$
DECLARE
    congestion_level VARCHAR := generate_congestion_level(timestamp_val);
BEGIN
    CASE congestion_level
        WHEN 'severe' THEN RETURN ROUND((random() * 200 + 100)::numeric, 1);
        WHEN 'high' THEN RETURN ROUND((random() * 100 + 50)::numeric, 1);
        WHEN 'medium' THEN RETURN ROUND((random() * 50 + 10)::numeric, 1);
        ELSE RETURN 0;
    END CASE;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_travel_time(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS INTEGER AS $$
DECLARE
    avg_speed DECIMAL := generate_average_speed(timestamp_val);
    intersection_distance DECIMAL := 0.5; -- 0.5 km between intersections
BEGIN
    -- Travel time in seconds
    RETURN GREATEST(30, ROUND((intersection_distance / avg_speed * 3600)::numeric)::integer);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_weather_condition(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS VARCHAR AS $$
DECLARE
    conditions VARCHAR[] := ARRAY['clear', 'rain', 'snow', 'fog', 'wind', 'storm'];
    weights INTEGER[] := ARRAY[70, 15, 5, 5, 3, 2]; -- Weighted probabilities
    total_weight INTEGER := 100;
    random_val INTEGER := (random() * total_weight)::INTEGER;
    cumulative INTEGER := 0;
BEGIN
    FOR i IN 1..array_length(conditions, 1) LOOP
        cumulative := cumulative + weights[i];
        IF random_val <= cumulative THEN
            RETURN conditions[i];
        END IF;
    END LOOP;
    RETURN 'clear';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_temperature(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL AS $$
DECLARE
    month_val INTEGER := EXTRACT(month FROM timestamp_val);
    hour_val INTEGER := EXTRACT(hour FROM timestamp_val);
    base_temp DECIMAL;
BEGIN
    -- Seasonal base temperatures
    CASE
        WHEN month_val IN (12, 1, 2) THEN base_temp := 2.0; -- Winter
        WHEN month_val IN (3, 4, 5) THEN base_temp := 12.0; -- Spring
        WHEN month_val IN (6, 7, 8) THEN base_temp := 25.0; -- Summer
        ELSE base_temp := 15.0; -- Fall
    END CASE;

    -- Daily variation (cooler at night)
    IF hour_val >= 22 OR hour_val <= 6 THEN
        base_temp := base_temp - 5.0;
    END IF;

    -- Add randomness (±3°C)
    RETURN ROUND((base_temp + (random() - 0.5) * 6)::numeric, 1);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_humidity(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL AS $$
DECLARE
    base_humidity DECIMAL := 60.0;
    weather_condition VARCHAR := generate_weather_condition(timestamp_val);
BEGIN
    -- Adjust humidity based on weather
    CASE weather_condition
        WHEN 'rain' THEN base_humidity := base_humidity + 15;
        WHEN 'fog' THEN base_humidity := base_humidity + 25;
        WHEN 'snow' THEN base_humidity := base_humidity + 10;
        WHEN 'storm' THEN base_humidity := base_humidity + 20;
        ELSE base_humidity := base_humidity;
    END CASE;

    -- Add randomness (±10%)
    RETURN ROUND(GREATEST(20, LEAST(100, base_humidity + (random() - 0.5) * 20))::numeric, 1);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_wind_speed(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL AS $$
DECLARE
    base_speed DECIMAL := 8.0;
    weather_condition VARCHAR := generate_weather_condition(timestamp_val);
BEGIN
    -- Adjust wind speed based on weather
    CASE weather_condition
        WHEN 'wind' THEN base_speed := base_speed + 15;
        WHEN 'storm' THEN base_speed := base_speed + 25;
        WHEN 'clear' THEN base_speed := base_speed - 3;
        ELSE base_speed := base_speed;
    END CASE;

    -- Add randomness
    RETURN ROUND(GREATEST(0, base_speed + (random() - 0.5) * 10)::numeric, 1);
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_precipitation(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS DECIMAL AS $$
DECLARE
    weather_condition VARCHAR := generate_weather_condition(timestamp_val);
BEGIN
    CASE weather_condition
        WHEN 'rain' THEN RETURN ROUND((random() * 5 + 0.5)::numeric, 2);
        WHEN 'snow' THEN RETURN ROUND((random() * 2 + 0.1)::numeric, 2);
        WHEN 'storm' THEN RETURN ROUND((random() * 10 + 2)::numeric, 2);
        ELSE RETURN 0;
    END CASE;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION generate_vehicle_types(timestamp_val TIMESTAMP WITH TIME ZONE)
RETURNS JSONB AS $$
DECLARE
    total_vehicles INTEGER := generate_vehicle_count(timestamp_val);
BEGIN
    -- Generate realistic vehicle type distribution
    RETURN jsonb_build_object(
        'cars', GREATEST(0, total_vehicles * 0.7 + ((random() - 0.5) * total_vehicles * 0.2)::INTEGER),
        'trucks', GREATEST(0, total_vehicles * 0.15 + ((random() - 0.5) * total_vehicles * 0.1)::INTEGER),
        'buses', GREATEST(0, total_vehicles * 0.05 + ((random() - 0.5) * total_vehicles * 0.05)::INTEGER),
        'motorcycles', GREATEST(0, total_vehicles * 0.05 + ((random() - 0.5) * total_vehicles * 0.05)::INTEGER),
        'bicycles', GREATEST(0, total_vehicles * 0.03 + ((random() - 0.5) * total_vehicles * 0.03)::INTEGER),
        'pedestrians', GREATEST(0, total_vehicles * 0.02 + ((random() - 0.5) * total_vehicles * 0.02)::INTEGER)
    );
END;
$$ LANGUAGE plpgsql;

-- Generate traffic data for key intersections
-- Downtown core (last 7 days, high frequency)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440000',
    NOW() - INTERVAL '7 days',
    NOW(),
    2016  -- 7 days * 24 hours * 12 readings per hour (every 5 minutes)
);

-- Residential area (last 3 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440001',
    NOW() - INTERVAL '3 days',
    NOW(),
    864  -- 3 days * 24 hours * 12 readings per hour
);

-- Highway interchange (last 7 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440002',
    NOW() - INTERVAL '7 days',
    NOW(),
    2016
);

-- University area (last 5 days, academic patterns)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440004',
    NOW() - INTERVAL '5 days',
    NOW(),
    1440  -- 5 days * 24 hours * 12 readings per hour
);

-- Airport area (last 7 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440006',
    NOW() - INTERVAL '7 days',
    NOW(),
    2016
);

-- Hospital area (last 3 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440007',
    NOW() - INTERVAL '3 days',
    NOW(),
    864
);

-- Stadium area (last 2 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440008',
    NOW() - INTERVAL '2 days',
    NOW(),
    576
);

-- Tech park (last 5 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440010',
    NOW() - INTERVAL '5 days',
    NOW(),
    1440
);

-- Shopping mall (last 7 days, retail patterns)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440011',
    NOW() - INTERVAL '7 days',
    NOW(),
    2016
);

-- Transit hub (last 7 days)
SELECT generate_traffic_data_for_intersection(
    '550e8400-e29b-41d4-a716-446655440012',
    NOW() - INTERVAL '7 days',
    NOW(),
    2016
);

-- Generate some incident data to make the system more realistic
INSERT INTO incidents (
    type, description, severity, status, location, latitude, longitude,
    intersection_id, reported_by, assigned_to, priority, metadata
) VALUES
(
    'accident',
    'Multi-vehicle collision at Main Street intersection',
    'high',
    'resolved',
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    40.712776,
    -74.005974,
    '550e8400-e29b-41d4-a716-446655440000',
    '550e8400-e29b-41d4-a716-446655440001', -- admin user
    '550e8400-e29b-41d4-a716-446655440001',
    80,
    '{"vehicles_involved": 3, "injuries": 2, "response_time": 8}'
),
(
    'construction',
    'Road work on Highway 101 Exit 45',
    'medium',
    'active',
    ST_SetSRID(ST_MakePoint(-73.993439, 40.750504), 4326),
    40.750504,
    -73.993439,
    '550e8400-e29b-41d4-a716-446655440002',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440001',
    60,
    '{"expected_completion": "2024-12-01", "lanes_affected": 1}'
),
(
    'weather',
    'Heavy fog reducing visibility at Riverside Drive',
    'medium',
    'resolved',
    ST_SetSRID(ST_MakePoint(-73.977622, 40.761432), 4326),
    40.761432,
    -73.977622,
    '550e8400-e29b-41d4-a716-446655440003',
    '550e8400-e29b-41d4-a716-446655440001',
    '550e8400-e29b-41d4-a716-446655440001',
    70,
    '{"visibility_meters": 50, "duration_hours": 3}'
);

-- Update incident timestamps to be within the data range
UPDATE incidents SET
    created_at = NOW() - INTERVAL '2 days',
    updated_at = NOW() - INTERVAL '2 days'
WHERE id IS NOT NULL;

-- Clean up helper functions (optional - comment out if you want to keep them)
-- DROP FUNCTION generate_traffic_data_for_intersection(UUID, TIMESTAMP WITH TIME ZONE, TIMESTAMP WITH TIME ZONE, INTEGER);
-- DROP FUNCTION generate_vehicle_count(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_average_speed(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_congestion_level(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_queue_length(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_travel_time(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_weather_condition(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_temperature(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_humidity(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_wind_speed(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_precipitation(TIMESTAMP WITH TIME ZONE);
-- DROP FUNCTION generate_vehicle_types(TIMESTAMP WITH TIME ZONE);
