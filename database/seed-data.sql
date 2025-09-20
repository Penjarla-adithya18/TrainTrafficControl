-- Seed Data for Railways AI System
-- Sample data for testing and development

-- ================================
-- SAMPLE TRACK SECTIONS
-- ================================

INSERT INTO track_sections (section_code, start_station_id, end_station_id, distance_km, max_speed_kmh, is_single_line, max_capacity) 
SELECT 
    'NDLS-BCT-001',
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'BCT'),
    1384.5,
    130,
    false,
    8
UNION ALL
SELECT 
    'NDLS-HWH-001',
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'HWH'),
    1447.2,
    130,
    false,
    10
UNION ALL
SELECT 
    'NDLS-MAS-001',
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'MAS'),
    2186.8,
    140,
    false,
    6
UNION ALL
SELECT 
    'BCT-SBC-001',
    (SELECT station_id FROM stations WHERE station_code = 'BCT'),
    (SELECT station_id FROM stations WHERE station_code = 'SBC'),
    1279.3,
    120,
    false,
    8;

-- ================================
-- SAMPLE TRAINS
-- ================================

INSERT INTO trains (train_number, train_name, train_type_id, origin_station_id, destination_station_id)
SELECT 
    '12951',
    'Mumbai Rajdhani Express',
    (SELECT type_id FROM train_types WHERE type_code = 'EXP'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'BCT')
UNION ALL
SELECT 
    '12301',
    'Howrah Rajdhani Express',
    (SELECT type_id FROM train_types WHERE type_code = 'EXP'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'HWH')
UNION ALL
SELECT 
    '12615',
    'Grand Trunk Express',
    (SELECT type_id FROM train_types WHERE type_code = 'MAIL'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'MAS')
UNION ALL
SELECT 
    '12627',
    'Karnataka Express',
    (SELECT type_id FROM train_types WHERE type_code = 'EXP'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT station_id FROM stations WHERE station_code = 'SBC')
UNION ALL
SELECT 
    '19019',
    'Dehradun Express',
    (SELECT type_id FROM train_types WHERE type_code = 'EXP'),
    (SELECT station_id FROM stations WHERE station_code = 'BCT'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS');

-- ================================
-- SAMPLE TRAIN SCHEDULES
-- ================================

-- Mumbai Rajdhani Express Schedule
INSERT INTO train_schedules (train_id, station_id, arrival_time, departure_time, platform_number, stop_duration_minutes, distance_from_origin_km, day_of_operation, effective_from)
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12951'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    NULL,
    '16:55:00',
    '1',
    0,
    0,
    ARRAY[1,2,3,4,5,6,7],
    '2025-01-01'
UNION ALL
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12951'),
    (SELECT station_id FROM stations WHERE station_code = 'BCT'),
    '08:35:00',
    NULL,
    '18',
    0,
    1384.5,
    ARRAY[1,2,3,4,5,6,7],
    '2025-01-01';

-- Howrah Rajdhani Express Schedule
INSERT INTO train_schedules (train_id, station_id, arrival_time, departure_time, platform_number, stop_duration_minutes, distance_from_origin_km, day_of_operation, effective_from)
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12301'),
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    NULL,
    '16:55:00',
    '2',
    0,
    0,
    ARRAY[2,3,4,5,6,7],
    '2025-01-01'
UNION ALL
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12301'),
    (SELECT station_id FROM stations WHERE station_code = 'HWH'),
    '10:05:00',
    NULL,
    '1',
    0,
    1447.2,
    ARRAY[2,3,4,5,6,7],
    '2025-01-01';

-- ================================
-- SAMPLE TRAIN TRACKING (Current Day)
-- ================================

INSERT INTO train_tracking (
    train_id, 
    schedule_date, 
    current_station_id, 
    current_section_id,
    current_status, 
    scheduled_departure, 
    actual_departure,
    scheduled_arrival,
    delay_minutes, 
    speed_kmh, 
    passenger_count,
    latitude,
    longitude
)
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12951'),
    CURRENT_DATE,
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT section_id FROM track_sections WHERE section_code = 'NDLS-BCT-001'),
    'delayed',
    CURRENT_DATE + INTERVAL '16 hours 55 minutes',
    CURRENT_DATE + INTERVAL '17 hours 10 minutes',
    CURRENT_DATE + INTERVAL '1 day 8 hours 35 minutes',
    15,
    95,
    1200,
    28.6433,
    77.2194
UNION ALL
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12301'),
    CURRENT_DATE,
    (SELECT station_id FROM stations WHERE station_code = 'NDLS'),
    (SELECT section_id FROM track_sections WHERE section_code = 'NDLS-HWH-001'),
    'on_time',
    CURRENT_DATE + INTERVAL '16 hours 55 minutes',
    CURRENT_DATE + INTERVAL '16 hours 55 minutes',
    CURRENT_DATE + INTERVAL '1 day 10 hours 5 minutes',
    0,
    110,
    980,
    28.6433,
    77.2194
UNION ALL
SELECT 
    (SELECT train_id FROM trains WHERE train_number = '12615'),
    CURRENT_DATE,
    (SELECT station_id FROM stations WHERE station_code = 'MAS'),
    NULL,
    'on_time',
    CURRENT_DATE + INTERVAL '14 hours 30 minutes',
    CURRENT_DATE + INTERVAL '14 hours 30 minutes',
    CURRENT_DATE + INTERVAL '2 days 6 hours 15 minutes',
    0,
    85,
    850,
    13.0827,
    80.2707;

-- ================================
-- SAMPLE DISRUPTIONS
-- ================================

INSERT INTO disruptions (
    disruption_code,
    disruption_type,
    title,
    description,
    severity,
    start_time,
    estimated_end_time,
    impact_radius_km,
    status
) VALUES 
(
    'DIS-20250919-001',
    'signal_failure',
    'Signal Failure at Junction XYZ',
    'Signal failure affecting northbound traffic. Technical team dispatched.',
    'high',
    NOW() - INTERVAL '2 hours',
    NOW() + INTERVAL '4 hours',
    15.0,
    'active'
),
(
    'DIS-20250919-002',
    'weather',
    'Heavy Rain Affecting Speed',
    'Heavy rainfall in the region requiring speed restrictions.',
    'medium',
    NOW() - INTERVAL '1 hour',
    NOW() + INTERVAL '6 hours',
    50.0,
    'active'
),
(
    'DIS-20250919-003',
    'maintenance',
    'Scheduled Track Maintenance',
    'Planned maintenance work on Track Section ABC.',
    'low',
    NOW() + INTERVAL '2 hours',
    NOW() + INTERVAL '8 hours',
    5.0,
    'active'
);

-- ================================
-- SAMPLE OPTIMIZATION REQUESTS
-- ================================

INSERT INTO optimization_requests (
    request_type,
    status,
    priority,
    requested_by_user_id,
    optimization_horizon_hours,
    constraints,
    train_count,
    section_count,
    processing_start_time,
    processing_end_time,
    processing_duration_seconds,
    success_rate,
    total_delay_reduction_minutes,
    affected_passengers
) VALUES 
(
    'schedule_optimization',
    'completed',
    'high',
    (SELECT user_id FROM users WHERE username = 'controller1'),
    4,
    '{"max_delay_minutes": 30, "priority_weights": {"high": 0.8, "medium": 0.5, "low": 0.2}}',
    25,
    8,
    NOW() - INTERVAL '45 minutes',
    NOW() - INTERVAL '42 minutes',
    180,
    87.5,
    45,
    2500
),
(
    'disruption_response',
    'processing',
    'critical',
    (SELECT user_id FROM users WHERE username = 'controller1'),
    2,
    '{"emergency_mode": true, "allow_rerouting": true}',
    15,
    5,
    NOW() - INTERVAL '5 minutes',
    NULL,
    NULL,
    NULL,
    NULL,
    1200
);

-- ================================
-- SAMPLE AI PREDICTIONS
-- ================================

INSERT INTO ai_predictions (
    train_id,
    tracking_id,
    prediction_type,
    predicted_value,
    confidence_probability,
    contributing_factors,
    prediction_horizon_minutes
)
SELECT 
    t.train_id,
    tt.tracking_id,
    'delay',
    25,
    0.85,
    '{"weather": 0.4, "traffic_density": 0.35, "historical_performance": 0.25}',
    240
FROM trains t
JOIN train_tracking tt ON t.train_id = tt.train_id
WHERE t.train_number = '12951'
UNION ALL
SELECT 
    t.train_id,
    tt.tracking_id,
    'delay',
    5,
    0.92,
    '{"route_complexity": 0.3, "time_of_day": 0.4, "current_delay": 0.3}',
    240
FROM trains t
JOIN train_tracking tt ON t.train_id = tt.train_id
WHERE t.train_number = '12301';

-- ================================
-- SAMPLE PERFORMANCE METRICS
-- ================================

INSERT INTO daily_performance_metrics (
    metric_date,
    zone,
    division,
    total_trains,
    on_time_trains,
    delayed_trains,
    cancelled_trains,
    average_delay_minutes,
    passenger_satisfaction_score,
    fuel_efficiency_score,
    optimization_requests,
    successful_optimizations,
    disruptions_count,
    disruptions_resolved
)
SELECT 
    CURRENT_DATE - INTERVAL '1 day',
    'Northern',
    'Delhi',
    150,
    125,
    20,
    5,
    12.5,
    4.2,
    87.3,
    8,
    7,
    12,
    10
UNION ALL
SELECT 
    CURRENT_DATE - INTERVAL '1 day',
    'Western',
    'Mumbai',
    180,
    155,
    22,
    3,
    8.7,
    4.4,
    89.1,
    6,
    6,
    8,
    7
UNION ALL
SELECT 
    CURRENT_DATE,
    'Northern',
    'Delhi',
    148,
    118,
    25,
    5,
    15.2,
    4.0,
    85.8,
    12,
    10,
    15,
    12
UNION ALL
SELECT 
    CURRENT_DATE,
    'Western',
    'Mumbai',
    175,
    148,
    24,
    3,
    11.3,
    4.3,
    88.5,
    9,
    8,
    11,
    9;

-- ================================
-- SAMPLE SYSTEM STATUS
-- ================================

INSERT INTO system_status (
    component_name,
    status,
    last_heartbeat,
    response_time_ms,
    error_count,
    uptime_percentage,
    metadata
) VALUES 
(
    'AI_Optimization_Engine',
    'operational',
    NOW(),
    45,
    0,
    99.95,
    '{"version": "1.0.0", "port": 8000, "active_workers": 4}'
),
(
    'Database_PostgreSQL',
    'operational',
    NOW(),
    12,
    0,
    99.99,
    '{"version": "15.0", "connections": 25, "cache_hit_ratio": 0.98}'
),
(
    'Cache_Redis',
    'operational',
    NOW(),
    3,
    0,
    100.0,
    '{"version": "7.0", "memory_usage": "45%", "keys_count": 1250}'
),
(
    'Frontend_React',
    'operational',
    NOW(),
    120,
    2,
    99.8,
    '{"version": "18.0", "port": 3000, "active_sessions": 15}'
),
(
    'Backend_Express',
    'operational',
    NOW(),
    35,
    1,
    99.9,
    '{"version": "4.18", "port": 3001, "api_requests_per_min": 145}'
);

-- Update track section occupancy based on current train positions
UPDATE track_sections 
SET current_occupancy = (
    SELECT COUNT(*) 
    FROM train_tracking 
    WHERE current_section_id = track_sections.section_id 
    AND schedule_date = CURRENT_DATE
);

COMMIT;