-- Real-time Data Streaming Functions for Railways AI System
-- PostgreSQL functions for real-time data processing and streaming

-- ================================
-- REAL-TIME DATA STREAMING FUNCTIONS
-- ================================

-- Function to get live train positions within a geographic area
CREATE OR REPLACE FUNCTION get_live_train_positions(
    center_lat DECIMAL DEFAULT 28.6433,
    center_lon DECIMAL DEFAULT 77.2194,
    radius_km DECIMAL DEFAULT 50.0
)
RETURNS TABLE (
    train_id UUID,
    train_number VARCHAR,
    train_name VARCHAR,
    latitude DECIMAL,
    longitude DECIMAL,
    speed_kmh INTEGER,
    heading_degrees INTEGER,
    current_status train_status,
    delay_minutes INTEGER,
    last_update_seconds INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        rtp.train_id,
        t.train_number,
        t.train_name,
        rtp.latitude,
        rtp.longitude,
        rtp.speed_kmh,
        rtp.heading_degrees,
        tt.current_status,
        tt.delay_minutes,
        EXTRACT(EPOCH FROM (NOW() - rtp.timestamp))::INTEGER as last_update_seconds
    FROM realtime_train_positions rtp
    JOIN trains t ON rtp.train_id = t.train_id
    JOIN train_tracking tt ON rtp.train_id = tt.train_id AND tt.schedule_date = CURRENT_DATE
    WHERE rtp.timestamp > NOW() - INTERVAL '10 minutes'
      AND ST_DWithin(
          ST_Point(rtp.longitude, rtp.latitude)::geography,
          ST_Point(center_lon, center_lat)::geography,
          radius_km * 1000
      )
    ORDER BY rtp.timestamp DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get live section utilization summary
CREATE OR REPLACE FUNCTION get_live_section_utilization()
RETURNS TABLE (
    section_id UUID,
    section_code VARCHAR,
    start_station VARCHAR,
    end_station VARCHAR,
    current_occupancy INTEGER,
    max_capacity INTEGER,
    utilization_percentage DECIMAL,
    status VARCHAR,
    trains_in_section TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ts.section_id,
        ts.section_code,
        s1.station_name as start_station,
        s2.station_name as end_station,
        ts.current_occupancy,
        ts.max_capacity,
        ROUND(ts.current_occupancy::DECIMAL / NULLIF(ts.max_capacity, 0) * 100, 2) as utilization_percentage,
        CASE 
            WHEN ts.current_occupancy >= ts.max_capacity THEN 'full'
            WHEN ts.current_occupancy > ts.max_capacity * 0.8 THEN 'congested'
            WHEN ts.current_occupancy > ts.max_capacity * 0.5 THEN 'moderate'
            ELSE 'free'
        END as status,
        ARRAY_AGG(t.train_number ORDER BY rso.entry_time) as trains_in_section
    FROM track_sections ts
    JOIN stations s1 ON ts.start_station_id = s1.station_id
    JOIN stations s2 ON ts.end_station_id = s2.station_id
    LEFT JOIN realtime_section_occupancy rso ON ts.section_id = rso.section_id AND rso.is_active = TRUE
    LEFT JOIN trains t ON rso.train_id = t.train_id
    GROUP BY ts.section_id, ts.section_code, s1.station_name, s2.station_name, 
             ts.current_occupancy, ts.max_capacity
    ORDER BY utilization_percentage DESC;
END;
$$ LANGUAGE plpgsql;

-- Function to get real-time performance dashboard data
CREATE OR REPLACE FUNCTION get_realtime_dashboard_summary()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'timestamp', NOW(),
        'trains', json_build_object(
            'total_running', (SELECT COUNT(*) FROM train_tracking WHERE schedule_date = CURRENT_DATE),
            'on_time', (SELECT COUNT(*) FROM train_tracking WHERE schedule_date = CURRENT_DATE AND delay_minutes <= 5),
            'delayed', (SELECT COUNT(*) FROM train_tracking WHERE schedule_date = CURRENT_DATE AND delay_minutes > 5),
            'average_delay', (SELECT ROUND(AVG(delay_minutes), 2) FROM train_tracking WHERE schedule_date = CURRENT_DATE)
        ),
        'sections', json_build_object(
            'total', (SELECT COUNT(*) FROM track_sections),
            'congested', (SELECT COUNT(*) FROM track_sections WHERE current_occupancy > max_capacity * 0.8),
            'average_utilization', (SELECT ROUND(AVG(current_occupancy::DECIMAL / NULLIF(max_capacity, 0) * 100), 2) FROM track_sections)
        ),
        'disruptions', json_build_object(
            'active', (SELECT COUNT(*) FROM disruptions WHERE status = 'active'),
            'critical', (SELECT COUNT(*) FROM disruptions WHERE status = 'active' AND severity = 'critical'),
            'high', (SELECT COUNT(*) FROM disruptions WHERE status = 'active' AND severity = 'high')
        ),
        'alerts', json_build_object(
            'unacknowledged', (SELECT COUNT(*) FROM realtime_alerts WHERE is_acknowledged = FALSE AND (expires_at IS NULL OR expires_at > NOW())),
            'critical', (SELECT COUNT(*) FROM realtime_alerts WHERE is_acknowledged = FALSE AND priority = 'critical')
        ),
        'system', json_build_object(
            'optimization_active', (SELECT COUNT(*) > 0 FROM optimization_requests WHERE status = 'processing'),
            'ai_engine_status', 'operational',
            'database_status', 'operational'
        )
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to create real-time alert
CREATE OR REPLACE FUNCTION create_realtime_alert(
    p_alert_type VARCHAR,
    p_priority priority_level,
    p_title VARCHAR,
    p_message TEXT,
    p_target_users UUID[] DEFAULT NULL,
    p_target_roles user_role[] DEFAULT NULL,
    p_related_train_id UUID DEFAULT NULL,
    p_related_disruption_id UUID DEFAULT NULL,
    p_expires_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    p_auto_generated BOOLEAN DEFAULT FALSE
)
RETURNS UUID AS $$
DECLARE
    alert_id UUID;
BEGIN
    INSERT INTO realtime_alerts (
        alert_type, priority, title, message, target_users, target_roles,
        related_train_id, related_disruption_id, expires_at, auto_generated
    ) VALUES (
        p_alert_type, p_priority, p_title, p_message, p_target_users, p_target_roles,
        p_related_train_id, p_related_disruption_id, p_expires_at, p_auto_generated
    ) RETURNING realtime_alerts.alert_id INTO alert_id;
    
    RETURN alert_id;
END;
$$ LANGUAGE plpgsql;

-- Function to update train position and trigger notifications
CREATE OR REPLACE FUNCTION update_train_position(
    p_train_id UUID,
    p_latitude DECIMAL,
    p_longitude DECIMAL,
    p_speed_kmh INTEGER DEFAULT 0,
    p_heading_degrees INTEGER DEFAULT 0,
    p_gps_accuracy DECIMAL DEFAULT 5.0
)
RETURNS VOID AS $$
DECLARE
    tracking_id UUID;
    current_delay INTEGER;
BEGIN
    -- Insert new position record
    INSERT INTO realtime_train_positions (
        train_id, latitude, longitude, speed_kmh, heading_degrees, gps_accuracy
    ) VALUES (
        p_train_id, p_latitude, p_longitude, p_speed_kmh, p_heading_degrees, p_gps_accuracy
    );
    
    -- Update train tracking with latest position
    UPDATE train_tracking 
    SET latitude = p_latitude,
        longitude = p_longitude,
        speed_kmh = p_speed_kmh,
        last_updated = NOW()
    WHERE train_id = p_train_id 
      AND schedule_date = CURRENT_DATE
    RETURNING tracking_id, delay_minutes INTO tracking_id, current_delay;
    
    -- Create alert if significant delay detected
    IF current_delay > 30 THEN
        PERFORM create_realtime_alert(
            'delay',
            'high',
            'Significant Delay Detected',
            format('Train is running %s minutes late', current_delay),
            NULL,
            ARRAY['controller', 'supervisor']::user_role[],
            p_train_id,
            NULL,
            NOW() + INTERVAL '1 hour',
            TRUE
        );
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to process disruption event and create notifications
CREATE OR REPLACE FUNCTION process_disruption_event(
    p_disruption_id UUID,
    p_event_type VARCHAR,
    p_description TEXT DEFAULT NULL,
    p_severity_change priority_level DEFAULT NULL,
    p_auto_detected BOOLEAN DEFAULT FALSE
)
RETURNS UUID AS $$
DECLARE
    event_id UUID;
    disruption_title VARCHAR;
    alert_priority priority_level;
BEGIN
    -- Insert disruption event
    INSERT INTO realtime_disruption_events (
        disruption_id, event_type, description, severity_change, auto_detected
    ) VALUES (
        p_disruption_id, p_event_type, p_description, p_severity_change, p_auto_detected
    ) RETURNING realtime_disruption_events.event_id INTO event_id;
    
    -- Get disruption details for alert
    SELECT title INTO disruption_title 
    FROM disruptions 
    WHERE disruption_id = p_disruption_id;
    
    -- Determine alert priority
    alert_priority := COALESCE(p_severity_change, 'medium');
    
    -- Create corresponding alert
    PERFORM create_realtime_alert(
        'disruption',
        alert_priority,
        format('Disruption %s: %s', p_event_type, disruption_title),
        COALESCE(p_description, format('Disruption event: %s', p_event_type)),
        NULL,
        CASE 
            WHEN alert_priority = 'critical' THEN ARRAY['admin', 'controller']::user_role[]
            WHEN alert_priority = 'high' THEN ARRAY['controller', 'supervisor']::user_role[]
            ELSE ARRAY['operator']::user_role[]
        END,
        NULL,
        p_disruption_id,
        NOW() + INTERVAL '4 hours',
        p_auto_detected
    );
    
    RETURN event_id;
END;
$$ LANGUAGE plpgsql;

-- Function to get trains approaching a station
CREATE OR REPLACE FUNCTION get_approaching_trains(
    p_station_id UUID,
    p_radius_km DECIMAL DEFAULT 10.0
)
RETURNS TABLE (
    train_id UUID,
    train_number VARCHAR,
    train_name VARCHAR,
    distance_km DECIMAL,
    estimated_arrival_minutes INTEGER,
    current_delay INTEGER,
    passenger_count INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        rtp.train_id,
        t.train_number,
        t.train_name,
        ST_Distance(
            ST_Point(rtp.longitude, rtp.latitude)::geography,
            ST_Point(s.longitude, s.latitude)::geography
        ) / 1000 as distance_km,
        CASE 
            WHEN rtp.speed_kmh > 0 THEN 
                (ST_Distance(
                    ST_Point(rtp.longitude, rtp.latitude)::geography,
                    ST_Point(s.longitude, s.latitude)::geography
                ) / 1000 / rtp.speed_kmh * 60)::INTEGER
            ELSE NULL 
        END as estimated_arrival_minutes,
        tt.delay_minutes as current_delay,
        tt.passenger_count
    FROM realtime_train_positions rtp
    JOIN trains t ON rtp.train_id = t.train_id
    JOIN train_tracking tt ON rtp.train_id = tt.train_id AND tt.schedule_date = CURRENT_DATE
    JOIN stations s ON s.station_id = p_station_id
    WHERE rtp.timestamp > NOW() - INTERVAL '5 minutes'
      AND ST_DWithin(
          ST_Point(rtp.longitude, rtp.latitude)::geography,
          ST_Point(s.longitude, s.latitude)::geography,
          p_radius_km * 1000
      )
    ORDER BY distance_km ASC;
END;
$$ LANGUAGE plpgsql;

-- Function to get real-time zone performance
CREATE OR REPLACE FUNCTION get_zone_performance_realtime(p_zone VARCHAR)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'zone', p_zone,
        'timestamp', NOW(),
        'trains', json_build_object(
            'total', COUNT(*),
            'on_time', COUNT(*) FILTER (WHERE tt.delay_minutes <= 5),
            'delayed', COUNT(*) FILTER (WHERE tt.delay_minutes > 5),
            'average_delay', ROUND(AVG(tt.delay_minutes), 2)
        ),
        'sections', json_build_object(
            'total', COUNT(DISTINCT ts.section_id),
            'congested', COUNT(DISTINCT ts.section_id) FILTER (WHERE ts.current_occupancy > ts.max_capacity * 0.8),
            'average_utilization', ROUND(AVG(ts.current_occupancy::DECIMAL / NULLIF(ts.max_capacity, 0) * 100), 2)
        ),
        'passengers', json_build_object(
            'total', SUM(tt.passenger_count),
            'affected_by_delays', SUM(tt.passenger_count) FILTER (WHERE tt.delay_minutes > 5)
        )
    ) INTO result
    FROM train_tracking tt
    JOIN trains t ON tt.train_id = t.train_id
    JOIN stations s ON t.origin_station_id = s.station_id
    LEFT JOIN track_sections ts ON tt.current_section_id = ts.section_id
    WHERE tt.schedule_date = CURRENT_DATE
      AND s.zone = p_zone;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to automatically detect delay patterns and create alerts
CREATE OR REPLACE FUNCTION detect_delay_patterns()
RETURNS INTEGER AS $$
DECLARE
    alerts_created INTEGER := 0;
    route_record RECORD;
BEGIN
    -- Detect routes with multiple delayed trains
    FOR route_record IN
        SELECT 
            t.origin_station_id,
            t.destination_station_id,
            s1.station_name as origin_name,
            s2.station_name as destination_name,
            COUNT(*) as delayed_trains,
            AVG(tt.delay_minutes) as avg_delay
        FROM train_tracking tt
        JOIN trains t ON tt.train_id = t.train_id
        JOIN stations s1 ON t.origin_station_id = s1.station_id
        JOIN stations s2 ON t.destination_station_id = s2.station_id
        WHERE tt.schedule_date = CURRENT_DATE
          AND tt.delay_minutes > 15
        GROUP BY t.origin_station_id, t.destination_station_id, s1.station_name, s2.station_name
        HAVING COUNT(*) >= 3
          AND AVG(tt.delay_minutes) > 20
    LOOP
        -- Create pattern alert
        PERFORM create_realtime_alert(
            'pattern',
            'high',
            'Delay Pattern Detected',
            format('Multiple trains delayed on route %s to %s. Average delay: %s minutes.', 
                   route_record.origin_name, route_record.destination_name, 
                   ROUND(route_record.avg_delay, 1)),
            NULL,
            ARRAY['controller', 'supervisor']::user_role[],
            NULL,
            NULL,
            NOW() + INTERVAL '2 hours',
            TRUE
        );
        
        alerts_created := alerts_created + 1;
    END LOOP;
    
    RETURN alerts_created;
END;
$$ LANGUAGE plpgsql;

COMMIT;