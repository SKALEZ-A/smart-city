-- Traffic Predictions Seed Data
-- Generated: 2025-11-01
-- Description: Sample predictions for traffic optimization

INSERT INTO traffic_predictions (
    id, intersection_id, prediction_time, predicted_congestion_level,
    predicted_vehicle_count, predicted_average_speed, prediction_model_used,
    confidence_score, factors, created_at
) VALUES
-- Main St & Central Ave predictions
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c01', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
 NOW() + INTERVAL '15 minutes', 'high', 220, 25.5, 'LSTM_TimeSeries_v2',
 85.5, '["historical_pattern", "weather_forecast", "event_schedule"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c02', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
 NOW() + INTERVAL '30 minutes', 'severe', 280, 18.2, 'LSTM_TimeSeries_v2',
 78.3, '["rush_hour", "construction_nearby", "weather_forecast"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c03', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
 NOW() + INTERVAL '45 minutes', 'medium', 180, 32.1, 'LSTM_TimeSeries_v2',
 72.8, '["rush_hour_ending", "historical_pattern"]', NOW()),

-- Oak Ave & Elm St predictions
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c04', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
 NOW() + INTERVAL '15 minutes', 'low', 95, 42.8, 'RandomForest_Classifier_v1',
 91.2, '["weekend_pattern", "clear_weather"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c05', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
 NOW() + INTERVAL '30 minutes', 'medium', 135, 35.6, 'RandomForest_Classifier_v1',
 87.9, '["school_traffic", "historical_pattern"]', NOW()),

-- Pine Rd & Maple Ln predictions
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c06', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
 NOW() + INTERVAL '15 minutes', 'high', 245, 22.3, 'NeuralNetwork_v3',
 82.1, '["event_traffic", "weather_forecast", "historical_pattern"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c07', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
 NOW() + INTERVAL '30 minutes', 'severe', 320, 15.8, 'NeuralNetwork_v3',
 75.4, '["concert_ending", "bar_traffic", "weather_forecast"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c08', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
 NOW() + INTERVAL '45 minutes', 'medium', 190, 28.9, 'NeuralNetwork_v3',
 79.6, '["event_dispersal", "historical_pattern"]', NOW()),

-- Broadway & 5th Ave predictions
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c09', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
 NOW() + INTERVAL '15 minutes', 'medium', 165, 31.2, 'GradientBoost_v2',
 88.7, '["business_district", "historical_pattern"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c10', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
 NOW() + INTERVAL '30 minutes', 'high', 210, 26.8, 'GradientBoost_v2',
 84.3, '["lunch_rush", "delivery_traffic"]', NOW()),

-- Park Ave & 42nd St predictions
('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
 NOW() + INTERVAL '15 minutes', 'low', 85, 44.5, 'TimeSeries_ARIMA_v1',
 93.1, '["maintenance_mode", "low_traffic_period"]', NOW()),

('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380c12', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
 NOW() + INTERVAL '30 minutes', 'low', 92, 43.2, 'TimeSeries_ARIMA_v1',
 90.8, '["maintenance_mode", "weekend_pattern"]', NOW());
