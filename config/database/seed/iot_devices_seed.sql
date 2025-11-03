-- Seed data for IoT devices
-- This file populates the iot_devices table with various sensors and devices

-- Insert traffic sensors
INSERT INTO iot_devices (
    id, device_id, name, type, model, manufacturer, firmware_version,
    latitude, longitude, location, intersection_id, protocol, status,
    battery_level, signal_strength, config, metadata
) VALUES
-- Traffic sensors for downtown intersections
(
    '660e8400-e29b-41d4-a716-446655440000',
    'TS_MAIN_001',
    'Main Street Traffic Sensor North',
    'traffic_sensor',
    'TS-5000',
    'TrafficTech Solutions',
    '2.1.3',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'mqtt',
    'online',
    87.5,
    92.3,
    '{
        "sampling_rate": 30,
        "detection_zones": ["northbound", "southbound"],
        "speed_threshold": 5,
        "classification_enabled": true,
        "night_mode": true
    }',
    '{
        "installation_date": "2024-01-15",
        "maintenance_schedule": "quarterly",
        "power_source": "solar",
        "camera_resolution": "1080p",
        "detection_accuracy": 98.5
    }'
),
(
    '660e8400-e29b-41d4-a716-446655440001',
    'TS_MAIN_002',
    'Main Street Traffic Sensor South',
    'traffic_sensor',
    'TS-5000',
    'TrafficTech Solutions',
    '2.1.3',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'mqtt',
    'online',
    91.2,
    89.7,
    '{
        "sampling_rate": 30,
        "detection_zones": ["southbound"],
        "speed_threshold": 5,
        "classification_enabled": true
    }',
    '{
        "installation_date": "2024-01-15",
        "power_source": "grid",
        "detection_accuracy": 97.8
    }'
),
-- Air quality sensors
(
    '660e8400-e29b-41d4-a716-446655440002',
    'AQ_MAIN_001',
    'Main Street Air Quality Monitor',
    'air_quality_sensor',
    'AQ-Pro 2000',
    'EnviroSense Inc',
    '3.0.1',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'coap',
    'online',
    94.1,
    88.9,
    '{
        "sampling_rate": 60,
        "calibration_interval": 168,
        "alarm_thresholds": {
            "pm25": 35,
            "pm10": 50,
            "no2": 40
        }
    }',
    '{
        "installation_date": "2024-02-01",
        "calibration_date": "2024-10-15",
        "sensor_types": ["pm25", "pm10", "no2", "co", "o3", "so2", "co2"],
        "accuracy": 95.2
    }'
),
-- Weather station
(
    '660e8400-e29b-41d4-a716-446655440003',
    'WS_MAIN_001',
    'Main Street Weather Station',
    'weather_station',
    'WeatherGuard Pro',
    'MeteoTech Systems',
    '1.4.2',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'mqtt',
    'online',
    78.3,
    91.4,
    '{
        "sampling_rate": 300,
        "sensors": ["temperature", "humidity", "wind_speed", "wind_direction", "precipitation", "visibility"],
        "forecast_enabled": true
    }',
    '{
        "installation_date": "2024-01-20",
        "calibration_date": "2024-09-01",
        "anemometer_height": 10,
        "rain_gauge_type": "tipping_bucket"
    }'
),
-- Smart traffic signals
(
    '660e8400-e29b-41d4-a716-446655440004',
    'SS_MAIN_001',
    'Main Street Smart Signal Controller',
    'smart_signal',
    'SignalMaster 3000',
    'TrafficControl Systems',
    '4.1.0',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'mqtt',
    'online',
    NULL,
    95.6,
    '{
        "timing_plans": ["adaptive", "coordinated", "emergency"],
        "detection_zones": 8,
        "pedestrian_signals": true,
        "bike_signals": true,
        "emergency_override": true,
        "adaptive_algorithm": "real_time_optimization"
    }',
    '{
        "installation_date": "2024-03-01",
        "last_firmware_update": "2024-10-01",
        "signal_heads": 12,
        "detector_loops": 8,
        "power_backup": "48h"
    }'
),
-- VMS (Variable Message Signs)
(
    '660e8400-e29b-41d4-a716-446655440005',
    'VMS_MAIN_001',
    'Main Street VMS North',
    'vms',
    'InfoBoard LED-2000',
    'Digital Display Corp',
    '2.2.1',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'http',
    'online',
    NULL,
    89.2,
    '{
        "display_type": "full_color",
        "brightness_control": "automatic",
        "message_templates": ["congestion", "accident", "weather", "construction", "event"],
        "font_sizes": [18, 24, 32],
        "scroll_speed": "medium"
    }',
    '{
        "installation_date": "2024-02-15",
        "screen_size": "96x32",
        "pixel_pitch": "10mm",
        "brightness_range": "0-8000cd",
        "power_consumption": "150W"
    }'
),
-- Environmental monitor
(
    '660e8400-e29b-41d4-a716-446655440006',
    'EM_MAIN_001',
    'Main Street Environmental Monitor',
    'environmental_monitor',
    'EcoSense Pro',
    'GreenTech Solutions',
    '1.3.0',
    40.712776,
    -74.005974,
    ST_SetSRID(ST_MakePoint(-74.005974, 40.712776), 4326),
    '550e8400-e29b-41d4-a716-446655440000',
    'mqtt',
    'online',
    85.7,
    90.1,
    '{
        "sensors": ["noise", "vibration", "light", "radiation"],
        "sampling_rate": 60,
        "alert_thresholds": {
            "noise_level": 70,
            "vibration": 0.5
        }
    }',
    '{
        "installation_date": "2024-02-10",
        "sensor_accuracy": 96.8,
        "power_source": "solar",
        "data_storage": "32GB"
    }'
),
-- Cameras for different intersections
(
    '660e8400-e29b-41d4-a716-446655440007',
    'CAM_OAK_001',
    'Oak Street Traffic Camera',
    'camera',
    'VisionCam HD-4000',
    'SecureView Technologies',
    '3.1.2',
    40.758896,
    -73.985130,
    ST_SetSRID(ST_MakePoint(-73.985130, 40.758896), 4326),
    '550e8400-e29b-41d4-a716-446655440001',
    'websocket',
    'online',
    NULL,
    93.8,
    '{
        "resolution": "4K",
        "frame_rate": 30,
        "night_vision": true,
        "motion_detection": true,
        "license_plate_recognition": true,
        "object_detection": ["vehicle", "pedestrian", "bicycle"],
        "recording_retention": 30
    }',
    '{
        "installation_date": "2024-01-25",
        "field_of_view": "120°",
        "storage_capacity": "2TB",
        "compression": "H.265",
        "ai_processing": true
    }'
),
-- Highway sensors
(
    '660e8400-e29b-41d4-a716-446655440008',
    'TS_HWY_001',
    'Highway 101 Traffic Sensor Lane 1',
    'traffic_sensor',
    'Highway TS-7000',
    'RoadSense Technologies',
    '1.5.0',
    40.750504,
    -73.993439,
    ST_SetSRID(ST_MakePoint(-73.993439, 40.750504), 4326),
    '550e8400-e29b-41d4-a716-446655440002',
    'lora',
    'online',
    92.4,
    87.6,
    '{
        "sampling_rate": 15,
        "highway_mode": true,
        "speed_detection_range": "20-120",
        "vehicle_classification": true,
        "incident_detection": true
    }',
    '{
        "installation_date": "2024-03-10",
        "detection_range": "500m",
        "power_source": "inductive",
        "data_transmission": "lora_wan"
    }'
),
(
    '660e8400-e29b-41d4-a716-446655440009',
    'TS_HWY_002',
    'Highway 101 Traffic Sensor Lane 2',
    'traffic_sensor',
    'Highway TS-7000',
    'RoadSense Technologies',
    '1.5.0',
    40.750504,
    -73.993439,
    ST_SetSRID(ST_MakePoint(-73.993439, 40.750504), 4326),
    '550e8400-e29b-41d4-a716-446655440002',
    'lora',
    'online',
    89.1,
    91.2,
    '{
        "sampling_rate": 15,
        "highway_mode": true,
        "lane_specific": true,
        "merge_detection": true
    }',
    '{
        "installation_date": "2024-03-10",
        "lane_assignment": "lane_2",
        "detection_accuracy": 97.3
    }'
),
-- University area sensors
(
    '660e8400-e29b-41d4-a716-446655440010',
    'TS_UNI_001',
    'University Campus Traffic Sensor',
    'traffic_sensor',
    'Campus TS-3000',
    'EduTraffic Solutions',
    '2.0.8',
    40.729515,
    -73.996460,
    ST_SetSRID(ST_MakePoint(-73.996460, 40.729515), 4326),
    '550e8400-e29b-41d4-a716-446655440004',
    'mqtt',
    'online',
    83.7,
    94.5,
    '{
        "sampling_rate": 45,
        "pedestrian_priority": true,
        "bike_detection": true,
        "campus_hours": true,
        "event_detection": true
    }',
    '{
        "installation_date": "2024-02-20",
        "academic_schedule": true,
        "pedestrian_volume": "high",
        "bike_lanes": true
    }'
),
(
    '660e8400-e29b-41d4-a716-446655440011',
    'AQ_UNI_001',
    'University Air Quality Monitor',
    'air_quality_sensor',
    'EduAir Pro',
    'Campus Environmental',
    '1.2.1',
    40.729515,
    -73.996460,
    ST_SetSRID(ST_MakePoint(-73.996460, 40.729515), 4326),
    '550e8400-e29b-41d4-a716-446655440004',
    'coap',
    'online',
    91.8,
    89.3,
    '{
        "sampling_rate": 120,
        "educational_use": true,
        "research_data": true,
        "student_access": true
    }',
    '{
        "installation_date": "2024-03-01",
        "research_partners": ["Environmental Science Dept", "Public Health Dept"],
        "data_sharing": true
    }'
),
-- Airport sensors
(
    '660e8400-e29b-41d4-a716-446655440012',
    'TS_AIR_001',
    'Airport Terminal Traffic Sensor',
    'traffic_sensor',
    'AeroTraffic TS-8000',
    'Airport Systems Inc',
    '1.7.2',
    40.641311,
    -73.778137,
    ST_SetSRID(ST_MakePoint(-73.778137, 40.641311), 4326),
    '550e8400-e29b-41d4-a716-446655440006',
    'mqtt',
    'online',
    88.9,
    92.1,
    '{
        "sampling_rate": 20,
        "airport_mode": true,
        "flight_schedule_integration": true,
        "security_zones": true,
        "peak_hour_detection": true
    }',
    '{
        "installation_date": "2024-04-01",
        "terminal_zones": ["domestic", "international", "cargo"],
        "flight_data_integration": true
    }'
),
-- Hospital sensors
(
    '660e8400-e29b-41d4-a716-446655440013',
    'TS_HOSP_001',
    'Medical Center Traffic Sensor',
    'traffic_sensor',
    'MediTraffic TS-4000',
    'Healthcare Traffic Systems',
    '1.3.5',
    40.767272,
    -73.962493,
    ST_SetSRID(ST_MakePoint(-73.962493, 40.767272), 4326),
    '550e8400-e29b-41d4-a716-446655440007',
    'mqtt',
    'online',
    90.2,
    95.7,
    '{
        "sampling_rate": 25,
        "emergency_priority": true,
        "ambulance_detection": true,
        "hospital_zone": true,
        "visitor_patterns": true
    }',
    '{
        "installation_date": "2024-02-28",
        "emergency_routes": true,
        "patient_transport": true,
        "parking_optimization": true
    }'
),
-- Stadium sensors
(
    '660e8400-e29b-41d4-a716-446655440014',
    'TS_STAD_001',
    'Sports Complex Traffic Sensor North',
    'traffic_sensor',
    'EventTraffic TS-6000',
    'Sports Venue Systems',
    '2.1.1',
    40.829643,
    -73.926175,
    ST_SetSRID(ST_MakePoint(-73.926175, 40.829643), 4326),
    '550e8400-e29b-41d4-a716-446655440008',
    'mqtt',
    'online',
    86.4,
    90.8,
    '{
        "sampling_rate": 10,
        "event_mode": true,
        "crowd_management": true,
        "parking_guidance": true,
        "peak_capacity": 5000
    }',
    '{
        "installation_date": "2024-05-01",
        "event_types": ["sports", "concerts", "festivals"],
        "crowd_monitoring": true,
        "parking_spaces": 2500
    }'
),
-- Residential area sensors
(
    '660e8400-e29b-41d4-a716-446655440015',
    'TS_RES_001',
    'Residential District Traffic Sensor',
    'traffic_sensor',
    'Neighborhood TS-2000',
    'Community Traffic Solutions',
    '1.1.9',
    40.783060,
    -73.971249,
    ST_SetSRID(ST_MakePoint(-73.971249, 40.783060), 4326),
    '550e8400-e29b-41d4-a716-446655440009',
    'mqtt',
    'online',
    92.6,
    87.4,
    '{
        "sampling_rate": 60,
        "residential_mode": true,
        "school_zone_detection": false,
        "quiet_hours": "22:00-06:00",
        "community_alerts": true
    }',
    '{
        "installation_date": "2024-01-30",
        "neighborhood_id": "RES_001",
        "community_engagement": true
    }'
),
-- Tech park sensors
(
    '660e8400-e29b-41d4-a716-446655440016',
    'TS_TECH_001',
    'Tech Park Traffic Sensor',
    'traffic_sensor',
    'SmartCity TS-5500',
    'Urban IoT Solutions',
    '3.0.0',
    40.748440,
    -74.024330,
    ST_SetSRID(ST_MakePoint(-74.024330, 40.748440), 4326),
    '550e8400-e29b-41d4-a716-446655440010',
    'mqtt',
    'online',
    89.3,
    93.2,
    '{
        "sampling_rate": 30,
        "smart_city_integration": true,
        "autonomous_vehicle_detection": true,
        "connectivity_monitoring": true,
        "data_analytics": true
    }',
    '{
        "installation_date": "2024-06-01",
        "smart_infrastructure": true,
        "v2i_communication": true,
        "research_partnership": true
    }'
),
-- Shopping mall sensors
(
    '660e8400-e29b-41d4-a716-446655440017',
    'TS_MALL_001',
    'Shopping Center Traffic Sensor',
    'traffic_sensor',
    'RetailTraffic TS-4500',
    'Commercial Traffic Systems',
    '1.9.3',
    40.750740,
    -73.993556,
    ST_SetSRID(ST_MakePoint(-73.993556, 40.750740), 4326),
    '550e8400-e29b-41d4-a716-446655440011',
    'mqtt',
    'online',
    87.1,
    91.9,
    '{
        "sampling_rate": 20,
        "retail_mode": true,
        "parking_occupancy": true,
        "customer_flow": true,
        "business_hours": "09:00-21:00"
    }',
    '{
        "installation_date": "2024-03-15",
        "parking_spaces": 1200,
        "store_count": 85,
        "peak_hours": ["11:00-14:00", "17:00-20:00"]
    }'
),
-- Transit hub sensors
(
    '660e8400-e29b-41d4-a716-446655440018',
    'TS_TRANSIT_001',
    'Transit Station Traffic Sensor',
    'traffic_sensor',
    'TransitFlow TS-6500',
    'Public Transport Systems',
    '2.3.1',
    40.752726,
    -73.977229,
    ST_SetSRID(ST_MakePoint(-73.977229, 40.752726), 4326),
    '550e8400-e29b-41d4-a716-446655440012',
    'mqtt',
    'online',
    85.9,
    94.3,
    '{
        "sampling_rate": 12,
        "transit_integration": true,
        "modal_shift_analysis": true,
        "congestion_management": true,
        "real_time_updates": true
    }',
    '{
        "installation_date": "2024-04-15",
        "rail_lines": ["A", "B", "C", "D"],
        "bus_routes": 12,
        "daily_ridership": 50000
    }'
),
-- Port sensors
(
    '660e8400-e29b-41d4-a716-446655440019',
    'TS_PORT_001',
    'Port Authority Traffic Sensor',
    'traffic_sensor',
    'PortTraffic TS-5800',
    'Maritime Traffic Solutions',
    '1.6.4',
    40.702149,
    -74.014744,
    ST_SetSRID(ST_MakePoint(-74.014744, 40.702149), 4326),
    '550e8400-e29b-41d4-a716-446655440013',
    'lora',
    'online',
    91.7,
    86.8,
    '{
        "sampling_rate": 25,
        "port_operations": true,
        "truck_traffic": true,
        "cargo_monitoring": true,
        "security_zones": true
    }',
    '{
        "installation_date": "2024-05-01",
        "cargo_volume": "2.5M TEU/year",
        "truck_movements": 15000,
        "security_clearance": "port_authority"
    }'
);

-- Update last_seen timestamps to simulate active devices
UPDATE iot_devices SET last_seen = NOW() WHERE status = 'online';
