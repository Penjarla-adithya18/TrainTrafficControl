-- Real-time Data Extensions for Railways AI System
-- Enhanced schema for live data streaming and real-time operations

-- ================================
-- REAL-TIME DATA TABLES
-- ================================

-- Real-time train positions (GPS tracking)
CREATE TABLE realtime_train_positions (
    position_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID NOT NULL REFERENCES trains(train_id),
    tracking_id UUID REFERENCES train_tracking(tracking_id),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    speed_kmh INTEGER DEFAULT 0,
    heading_degrees INTEGER DEFAULT 0, -- 0-359 degrees
    altitude_meters INTEGER DEFAULT 0,
    gps_accuracy_meters DECIMAL(6, 2) DEFAULT 5.0,
    signal_strength INTEGER DEFAULT 100, -- 0-100%
    data_source VARCHAR(50) DEFAULT 'gps', -- gps, manual, estimated
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time section occupancy tracking
CREATE TABLE realtime_section_occupancy (
    occupancy_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section_id UUID NOT NULL REFERENCES track_sections(section_id),
    train_id UUID NOT NULL REFERENCES trains(train_id),
    entry_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    exit_time TIMESTAMP WITH TIME ZONE,
    estimated_exit_time TIMESTAMP WITH TIME ZONE,
    speed_entering_kmh INTEGER DEFAULT 0,
    speed_exiting_kmh INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    signal_aspect VARCHAR(20) DEFAULT 'green', -- green, yellow, red
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time disruption events (live incident feed)
CREATE TABLE realtime_disruption_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    disruption_id UUID REFERENCES disruptions(disruption_id),
    event_type VARCHAR(100) NOT NULL, -- detected, escalated, resolved, updated
    event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    severity_change priority_level,
    description TEXT,
    location_latitude DECIMAL(10, 8),
    location_longitude DECIMAL(11, 8),
    affected_area_radius_km DECIMAL(6, 2) DEFAULT 5.0,
    reporter_user_id UUID REFERENCES users(user_id),
    auto_detected BOOLEAN DEFAULT FALSE,
    confidence_score DECIMAL(3, 2) DEFAULT 1.0,
    metadata JSONB, -- Additional event-specific data
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time performance metrics (live KPIs)
CREATE TABLE realtime_performance_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    zone VARCHAR(50),
    division VARCHAR(100),
    
    -- Train metrics
    trains_running INTEGER DEFAULT 0,
    trains_on_time INTEGER DEFAULT 0,
    trains_delayed INTEGER DEFAULT 0,
    average_delay_minutes DECIMAL(6, 2) DEFAULT 0,
    
    -- Section metrics
    sections_congested INTEGER DEFAULT 0,
    average_section_utilization DECIMAL(5, 2) DEFAULT 0,
    bottleneck_sections INTEGER DEFAULT 0,
    
    -- System metrics
    active_disruptions INTEGER DEFAULT 0,
    optimization_requests_pending INTEGER DEFAULT 0,
    prediction_accuracy DECIMAL(5, 2) DEFAULT 0,
    
    -- Passenger metrics
    estimated_passenger_impact INTEGER DEFAULT 0,
    satisfaction_score DECIMAL(3, 2) DEFAULT 4.0,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time alerts and notifications
CREATE TABLE realtime_alerts (
    alert_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    alert_type VARCHAR(100) NOT NULL, -- delay, disruption, optimization, system
    priority priority_level NOT NULL DEFAULT 'medium',
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    target_users UUID[], -- Array of user IDs (NULL for broadcast)
    target_roles user_role[], -- Array of roles
    related_train_id UUID REFERENCES trains(train_id),
    related_disruption_id UUID REFERENCES disruptions(disruption_id),
    expires_at TIMESTAMP WITH TIME ZONE,
    is_acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by UUID REFERENCES users(user_id),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    auto_generated BOOLEAN DEFAULT FALSE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time user activity tracking
CREATE TABLE realtime_user_activity (
    activity_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id),
    session_id UUID REFERENCES user_sessions(session_id),
    activity_type VARCHAR(100) NOT NULL, -- login, view, action, logout
    screen_name VARCHAR(100),
    action_details JSONB,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time system events (operational log)
CREATE TABLE realtime_system_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    component_name VARCHAR(100) NOT NULL, -- frontend, backend, ai-engine, database
    event_type VARCHAR(100) NOT NULL, -- startup, shutdown, error, warning, info
    event_level VARCHAR(20) DEFAULT 'info', -- debug, info, warning, error, critical
    message TEXT NOT NULL,
    error_code VARCHAR(50),
    stack_trace TEXT,
    metadata JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- REAL-TIME INDEXES FOR PERFORMANCE
-- ================================

-- Position tracking indexes
CREATE INDEX idx_realtime_positions_train_time ON realtime_train_positions(train_id, timestamp DESC);
CREATE INDEX idx_realtime_positions_location ON realtime_train_positions USING GIST (ST_Point(longitude, latitude));
CREATE INDEX idx_realtime_positions_timestamp ON realtime_train_positions(timestamp DESC) WHERE timestamp > NOW() - INTERVAL '1 hour';

-- Section occupancy indexes
CREATE INDEX idx_realtime_occupancy_section_active ON realtime_section_occupancy(section_id, is_active, entry_time);
CREATE INDEX idx_realtime_occupancy_train ON realtime_section_occupancy(train_id, is_active);
CREATE INDEX idx_realtime_occupancy_time ON realtime_section_occupancy(entry_time DESC) WHERE is_active = TRUE;

-- Performance metrics indexes
CREATE INDEX idx_realtime_metrics_timestamp ON realtime_performance_metrics(metric_timestamp DESC);
CREATE INDEX idx_realtime_metrics_zone_time ON realtime_performance_metrics(zone, metric_timestamp DESC);

-- Alert indexes
CREATE INDEX idx_realtime_alerts_priority_time ON realtime_alerts(priority, created_at DESC) WHERE expires_at IS NULL OR expires_at > NOW();
CREATE INDEX idx_realtime_alerts_type_acknowledged ON realtime_alerts(alert_type, is_acknowledged);
CREATE INDEX idx_realtime_alerts_users ON realtime_alerts USING GIN (target_users);

-- Activity tracking indexes
CREATE INDEX idx_realtime_activity_user_time ON realtime_user_activity(user_id, timestamp DESC);
CREATE INDEX idx_realtime_activity_session ON realtime_user_activity(session_id, timestamp DESC);

-- System events indexes
CREATE INDEX idx_realtime_events_component_time ON realtime_system_events(component_name, timestamp DESC);
CREATE INDEX idx_realtime_events_level_time ON realtime_system_events(event_level, timestamp DESC) WHERE event_level IN ('error', 'critical');

-- ================================
-- REAL-TIME TRIGGERS AND FUNCTIONS
-- ================================

-- Function to notify real-time position updates
CREATE OR REPLACE FUNCTION notify_position_update()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM pg_notify(
        'train_position_update',
        json_build_object(
            'train_id', NEW.train_id,
            'latitude', NEW.latitude,
            'longitude', NEW.longitude,
            'speed_kmh', NEW.speed_kmh,
            'timestamp', NEW.timestamp
        )::text
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_position_update
    AFTER INSERT ON realtime_train_positions
    FOR EACH ROW
    EXECUTE FUNCTION notify_position_update();

-- Function to notify disruption events
CREATE OR REPLACE FUNCTION notify_disruption_event()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM pg_notify(
        'disruption_event',
        json_build_object(
            'event_id', NEW.event_id,
            'disruption_id', NEW.disruption_id,
            'event_type', NEW.event_type,
            'severity_change', NEW.severity_change,
            'timestamp', NEW.event_timestamp
        )::text
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_disruption_event
    AFTER INSERT ON realtime_disruption_events
    FOR EACH ROW
    EXECUTE FUNCTION notify_disruption_event();

-- Function to notify new alerts
CREATE OR REPLACE FUNCTION notify_alert_created()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM pg_notify(
        'new_alert',
        json_build_object(
            'alert_id', NEW.alert_id,
            'alert_type', NEW.alert_type,
            'priority', NEW.priority,
            'title', NEW.title,
            'target_users', NEW.target_users,
            'target_roles', NEW.target_roles
        )::text
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_alert_created
    AFTER INSERT ON realtime_alerts
    FOR EACH ROW
    EXECUTE FUNCTION notify_alert_created();

-- Function to update section occupancy automatically
CREATE OR REPLACE FUNCTION update_realtime_section_occupancy()
RETURNS TRIGGER AS $$
BEGIN
    -- When train enters a new section
    IF NEW.current_section_id IS NOT NULL AND (OLD.current_section_id IS NULL OR OLD.current_section_id != NEW.current_section_id) THEN
        -- Mark previous section as exited
        IF OLD.current_section_id IS NOT NULL THEN
            UPDATE realtime_section_occupancy 
            SET exit_time = NOW(),
                speed_exiting_kmh = NEW.speed_kmh,
                is_active = FALSE,
                updated_at = NOW()
            WHERE section_id = OLD.current_section_id 
              AND train_id = NEW.train_id 
              AND is_active = TRUE;
        END IF;
        
        -- Create new section entry
        INSERT INTO realtime_section_occupancy (
            section_id,
            train_id,
            entry_time,
            speed_entering_kmh,
            estimated_exit_time
        ) VALUES (
            NEW.current_section_id,
            NEW.train_id,
            NOW(),
            NEW.speed_kmh,
            NOW() + INTERVAL '30 minutes' -- Estimate based on section length
        );
        
        -- Notify section occupancy change
        PERFORM pg_notify(
            'section_occupancy_change',
            json_build_object(
                'section_id', NEW.current_section_id,
                'train_id', NEW.train_id,
                'action', 'entered',
                'timestamp', NOW()
            )::text
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_realtime_section_occupancy
    AFTER UPDATE ON train_tracking
    FOR EACH ROW
    EXECUTE FUNCTION update_realtime_section_occupancy();

-- Function to automatically create performance snapshots
CREATE OR REPLACE FUNCTION create_performance_snapshot()
RETURNS VOID AS $$
DECLARE
    zone_rec RECORD;
BEGIN
    -- Create snapshots for each zone
    FOR zone_rec IN 
        SELECT DISTINCT zone, division 
        FROM stations 
        WHERE zone IS NOT NULL
    LOOP
        INSERT INTO realtime_performance_metrics (
            zone,
            division,
            trains_running,
            trains_on_time,
            trains_delayed,
            average_delay_minutes,
            sections_congested,
            average_section_utilization,
            active_disruptions,
            estimated_passenger_impact
        )
        SELECT 
            zone_rec.zone,
            zone_rec.division,
            COUNT(*) as trains_running,
            COUNT(*) FILTER (WHERE tt.delay_minutes <= 5) as trains_on_time,
            COUNT(*) FILTER (WHERE tt.delay_minutes > 5) as trains_delayed,
            AVG(tt.delay_minutes) as average_delay_minutes,
            COUNT(DISTINCT ts.section_id) FILTER (WHERE ts.current_occupancy > ts.max_capacity * 0.8) as sections_congested,
            AVG(ts.current_occupancy::decimal / NULLIF(ts.max_capacity, 0) * 100) as average_section_utilization,
            (SELECT COUNT(*) FROM disruptions WHERE status = 'active') as active_disruptions,
            SUM(tt.passenger_count) as estimated_passenger_impact
        FROM train_tracking tt
        JOIN trains t ON tt.train_id = t.train_id
        JOIN stations s ON t.origin_station_id = s.station_id
        LEFT JOIN track_sections ts ON tt.current_section_id = ts.section_id
        WHERE tt.schedule_date = CURRENT_DATE
          AND s.zone = zone_rec.zone
          AND s.division = zone_rec.division;
    END LOOP;
    
    -- Notify performance update
    PERFORM pg_notify('performance_metrics_updated', NOW()::text);
END;
$$ LANGUAGE plpgsql;

-- ================================
-- REAL-TIME DATA VIEWS
-- ================================

-- Live train positions view
CREATE VIEW v_realtime_train_positions AS
SELECT 
    rtp.train_id,
    t.train_number,
    t.train_name,
    rtp.latitude,
    rtp.longitude,
    rtp.speed_kmh,
    rtp.heading_degrees,
    rtp.timestamp,
    tt.current_status,
    tt.delay_minutes,
    tt.passenger_count,
    s.station_name as nearest_station
FROM realtime_train_positions rtp
JOIN trains t ON rtp.train_id = t.train_id
JOIN train_tracking tt ON rtp.train_id = tt.train_id AND tt.schedule_date = CURRENT_DATE
LEFT JOIN stations s ON tt.current_station_id = s.station_id
WHERE rtp.timestamp > NOW() - INTERVAL '5 minutes'
ORDER BY rtp.timestamp DESC;

-- Live section occupancy view
CREATE VIEW v_realtime_section_occupancy AS
SELECT 
    ts.section_code,
    ts.start_station_id,
    ts.end_station_id,
    s1.station_name as start_station,
    s2.station_name as end_station,
    ts.current_occupancy,
    ts.max_capacity,
    ROUND(ts.current_occupancy::decimal / NULLIF(ts.max_capacity, 0) * 100, 2) as utilization_percentage,
    COUNT(rso.train_id) as trains_in_section,
    ARRAY_AGG(t.train_number ORDER BY rso.entry_time) as train_numbers
FROM track_sections ts
LEFT JOIN realtime_section_occupancy rso ON ts.section_id = rso.section_id AND rso.is_active = TRUE
LEFT JOIN trains t ON rso.train_id = t.train_id
JOIN stations s1 ON ts.start_station_id = s1.station_id
JOIN stations s2 ON ts.end_station_id = s2.station_id
GROUP BY ts.section_id, ts.section_code, ts.start_station_id, ts.end_station_id, 
         s1.station_name, s2.station_name, ts.current_occupancy, ts.max_capacity
ORDER BY utilization_percentage DESC;

-- Live disruption events view
CREATE VIEW v_realtime_disruption_events AS
SELECT 
    rde.event_id,
    rde.disruption_id,
    d.disruption_code,
    d.title as disruption_title,
    rde.event_type,
    rde.event_timestamp,
    rde.severity_change,
    rde.description,
    rde.auto_detected,
    rde.confidence_score,
    u.full_name as reporter_name
FROM realtime_disruption_events rde
LEFT JOIN disruptions d ON rde.disruption_id = d.disruption_id
LEFT JOIN users u ON rde.reporter_user_id = u.user_id
WHERE rde.event_timestamp > NOW() - INTERVAL '1 hour'
ORDER BY rde.event_timestamp DESC;

-- Live alerts view
CREATE VIEW v_realtime_active_alerts AS
SELECT 
    ra.alert_id,
    ra.alert_type,
    ra.priority,
    ra.title,
    ra.message,
    ra.target_users,
    ra.target_roles,
    ra.is_acknowledged,
    ra.created_at,
    ra.expires_at,
    t.train_number,
    d.disruption_code,
    u.full_name as acknowledged_by_name
FROM realtime_alerts ra
LEFT JOIN trains t ON ra.related_train_id = t.train_id
LEFT JOIN disruptions d ON ra.related_disruption_id = d.disruption_id
LEFT JOIN users u ON ra.acknowledged_by = u.user_id
WHERE (ra.expires_at IS NULL OR ra.expires_at > NOW())
  AND ra.is_acknowledged = FALSE
ORDER BY ra.priority DESC, ra.created_at DESC;

-- ================================
-- AUTOMATED CLEANUP PROCEDURES
-- ================================

-- Function to clean old real-time data
CREATE OR REPLACE FUNCTION cleanup_realtime_data()
RETURNS VOID AS $$
BEGIN
    -- Clean position data older than 24 hours
    DELETE FROM realtime_train_positions 
    WHERE timestamp < NOW() - INTERVAL '24 hours';
    
    -- Clean performance metrics older than 7 days
    DELETE FROM realtime_performance_metrics 
    WHERE metric_timestamp < NOW() - INTERVAL '7 days';
    
    -- Clean user activity older than 30 days
    DELETE FROM realtime_user_activity 
    WHERE timestamp < NOW() - INTERVAL '30 days';
    
    -- Clean system events older than 7 days (except errors)
    DELETE FROM realtime_system_events 
    WHERE timestamp < NOW() - INTERVAL '7 days'
      AND event_level NOT IN ('error', 'critical');
    
    -- Clean expired alerts
    DELETE FROM realtime_alerts 
    WHERE expires_at IS NOT NULL AND expires_at < NOW();
    
    -- Clean old section occupancy records
    DELETE FROM realtime_section_occupancy 
    WHERE exit_time IS NOT NULL AND exit_time < NOW() - INTERVAL '24 hours';
    
    -- Log cleanup completion
    INSERT INTO realtime_system_events (
        component_name, event_type, message
    ) VALUES (
        'database', 'cleanup', 'Real-time data cleanup completed'
    );
END;
$$ LANGUAGE plpgsql;

-- ================================
-- SAMPLE REAL-TIME DATA
-- ================================

-- Insert sample real-time positions
INSERT INTO realtime_train_positions (train_id, latitude, longitude, speed_kmh, heading_degrees)
SELECT 
    t.train_id,
    28.6433 + (RANDOM() - 0.5) * 0.1, -- Random position near Delhi
    77.2194 + (RANDOM() - 0.5) * 0.1,
    60 + (RANDOM() * 40)::INTEGER, -- Speed 60-100 kmh
    (RANDOM() * 360)::INTEGER -- Random heading
FROM trains t
WHERE t.is_active = TRUE
LIMIT 5;

-- Insert sample real-time alerts
INSERT INTO realtime_alerts (alert_type, priority, title, message, target_roles, auto_generated)
VALUES 
(
    'delay',
    'high',
    'Significant Delay Detected',
    'Train 12951 is running 25 minutes late due to signal issues.',
    ARRAY['controller', 'supervisor']::user_role[],
    TRUE
),
(
    'disruption',
    'critical',
    'Track Obstruction Reported',
    'Track obstruction reported on Section NDLS-BCT-001. Immediate attention required.',
    ARRAY['admin', 'controller']::user_role[],
    FALSE
),
(
    'system',
    'medium',
    'AI Optimization Complete',
    'Optimization request completed successfully. 15 trains rescheduled with 45min delay reduction.',
    ARRAY['controller', 'operator']::user_role[],
    TRUE
);

-- Create performance snapshot
SELECT create_performance_snapshot();

COMMIT;