-- Traffic Incidents Seed Data
-- Generated: 2025-11-01
-- Description: Sample incident data for testing and analysis

INSERT INTO incidents (
    id, intersection_id, incident_type, description, severity,
    start_time, end_time, location, reported_by, status,
    response_time_minutes, vehicles_involved, injuries_reported,
    economic_impact, weather_conditions, created_at
) VALUES
-- Active incidents
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d01', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
 'accident', 'Multi-vehicle collision involving delivery truck and passenger car',
 'major', NOW() - INTERVAL '45 minutes', NULL,
 ST_SetSRID(ST_MakePoint(-73.9701, 40.7801), 4326),
 '550e8400-e29b-41d4-a716-446655440000', 'active',
 8, 3, 1, 15000.00, 'clear', NOW() - INTERVAL '45 minutes'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d02', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
 'construction', 'Emergency road repair due to water main break',
 'moderate', NOW() - INTERVAL '2 hours', NULL,
 ST_SetSRID(ST_MakePoint(-74.0061, 40.7129), 4326),
 '550e8400-e29b-41d4-a716-446655440001', 'active',
 15, 0, 0, 8500.00, 'clear', NOW() - INTERVAL '2 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d03', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
 'breakdown', 'Disabled vehicle blocking right lane',
 'minor', NOW() - INTERVAL '30 minutes', NULL,
 ST_SetSRID(ST_MakePoint(-73.9851, 40.7301), 4326),
 NULL, 'active',
 12, 1, 0, 2500.00, 'clear', NOW() - INTERVAL '30 minutes'),

-- Resolved incidents (last 7 days)
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d04', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
 'accident', 'Rear-end collision during morning rush hour',
 'moderate', NOW() - INTERVAL '3 days 2 hours', NOW() - INTERVAL '3 days 30 minutes',
 ST_SetSRID(ST_MakePoint(-73.9901, 40.7501), 4326),
 '550e8400-e29b-41d4-a716-446655440002', 'resolved',
 6, 2, 0, 5200.00, 'light_rain', NOW() - INTERVAL '3 days 2 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d05', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
 'emergency', 'Medical emergency - ambulance response',
 'severe', NOW() - INTERVAL '5 days 1 hour', NOW() - INTERVAL '5 days 15 minutes',
 ST_SetSRID(ST_MakePoint(-74.0059, 40.7127), 4326),
 '550e8400-e29b-41d4-a716-446655440003', 'resolved',
 3, 0, 0, 1200.00, 'clear', NOW() - INTERVAL '5 days 1 hour'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d06', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
 'congestion', 'Major traffic jam due to sports event',
 'major', NOW() - INTERVAL '1 day 4 hours', NOW() - INTERVAL '1 day 2 hours',
 ST_SetSRID(ST_MakePoint(-73.9781, 40.7551), 4326),
 '550e8400-e29b-41d4-a716-446655440000', 'resolved',
 25, 0, 0, 45000.00, 'clear', NOW() - INTERVAL '1 day 4 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d07', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
 'breakdown', 'Commercial vehicle breakdown',
 'minor', NOW() - INTERVAL '2 days 3 hours', NOW() - INTERVAL '2 days 2 hours',
 ST_SetSRID(ST_MakePoint(-73.9702, 40.7802), 4326),
 NULL, 'resolved',
 18, 1, 0, 3800.00, 'clear', NOW() - INTERVAL '2 days 3 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d08', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
 'accident', 'Sideswipe accident involving cyclist',
 'moderate', NOW() - INTERVAL '4 days 6 hours', NOW() - INTERVAL '4 days 5 hours',
 ST_SetSRID(ST_MakePoint(-73.9852, 40.7302), 4326),
 '550e8400-e29b-41d4-a716-446655440001', 'resolved',
 9, 2, 1, 8200.00, 'fog', NOW() - INTERVAL '4 days 6 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d09', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
 'construction', 'Utility pole replacement work',
 'minor', NOW() - INTERVAL '6 days 8 hours', NOW() - INTERVAL '6 days 2 hours',
 ST_SetSRID(ST_MakePoint(-73.9902, 40.7502), 4326),
 '550e8400-e29b-41d4-a716-446655440003', 'resolved',
 45, 0, 0, 15600.00, 'clear', NOW() - INTERVAL '6 days 8 hours'),

-- Closed incidents (older than 7 days)
('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d10', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
 'emergency', 'Fire department response to false alarm',
 'minor', NOW() - INTERVAL '10 days 2 hours', NOW() - INTERVAL '10 days 1 hour',
 ST_SetSRID(ST_MakePoint(-74.0060, 40.7128), 4326),
 '550e8400-e29b-41d4-a716-446655440002', 'closed',
 5, 0, 0, 800.00, 'clear', NOW() - INTERVAL '10 days 2 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d11', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a13',
 'accident', 'Hit and run pedestrian accident',
 'severe', NOW() - INTERVAL '14 days 5 hours', NOW() - INTERVAL '14 days 3 hours',
 ST_SetSRID(ST_MakePoint(-73.9700, 40.7800), 4326),
 '550e8400-e29b-41d4-a716-446655440000', 'closed',
 12, 1, 2, 28500.00, 'heavy_rain', NOW() - INTERVAL '14 days 5 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d12', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a14',
 'congestion', 'Traffic signal malfunction causing backup',
 'moderate', NOW() - INTERVAL '8 days 7 hours', NOW() - INTERVAL '8 days 4 hours',
 ST_SetSRID(ST_MakePoint(-73.9850, 40.7300), 4326),
 '550e8400-e29b-41d4-a716-446655440001', 'closed',
 35, 0, 0, 32000.00, 'clear', NOW() - INTERVAL '8 days 7 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d13', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a15',
 'breakdown', 'Multiple vehicle breakdowns during heat wave',
 'major', NOW() - INTERVAL '12 days 3 hours', NOW() - INTERVAL '12 days 1 hour',
 ST_SetSRID(ST_MakePoint(-73.9780, 40.7550), 4326),
 NULL, 'closed',
 28, 3, 0, 11200.00, 'hot', NOW() - INTERVAL '12 days 3 hours'),

('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380d14', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12',
 'accident', 'Chain reaction collision involving 4 vehicles',
 'severe', NOW() - INTERVAL '16 days 6 hours', NOW() - INTERVAL '16 days 2 hours',
 ST_SetSRID(ST_MakePoint(-73.9900, 40.7500), 4326),
 '550e8400-e29b-41d4-a716-446655440003', 'closed',
 7, 4, 3, 67800.00, 'icy_roads', NOW() - INTERVAL '16 days 6 hours');
