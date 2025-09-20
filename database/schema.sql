-- Railways AI System Database Schema
-- PostgreSQL Database Design for Indian Railways Train Traffic Optimization

-- Create database and extensions
CREATE DATABASE railways_ai_db;
\c railways_ai_db;

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- For geospatial data if needed

-- Create enums for better data integrity
CREATE TYPE train_status AS ENUM ('on_time', 'delayed', 'cancelled', 'diverted');
CREATE TYPE disruption_type AS ENUM ('weather', 'technical', 'accident', 'maintenance', 'signal_failure', 'track_obstruction');
CREATE TYPE priority_level AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE user_role AS ENUM ('admin', 'controller', 'supervisor', 'operator', 'viewer', 'ai_specialist', 'maintenance');
CREATE TYPE optimization_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE audit_category AS ENUM ('authentication', 'authorization', 'data_modification', 'system_configuration', 'ai_decision', 'route_optimization', 'emergency_action', 'maintenance', 'reporting', 'security');
CREATE TYPE decision_status AS ENUM ('pending', 'implemented', 'rejected', 'under_review');
CREATE TYPE maintenance_type AS ENUM ('preventive', 'corrective', 'emergency', 'scheduled');
CREATE TYPE metric_category AS ENUM ('operational', 'financial', 'environmental', 'safety', 'passenger_satisfaction');

-- ================================
-- CORE RAILWAY INFRASTRUCTURE
-- ================================

-- Stations table
CREATE TABLE stations (
    station_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    station_code VARCHAR(10) UNIQUE NOT NULL,
    station_name VARCHAR(255) NOT NULL,
    state VARCHAR(100) NOT NULL,
    zone VARCHAR(50) NOT NULL,
    division VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    elevation_meters INTEGER,
    is_junction BOOLEAN DEFAULT FALSE,
    is_terminal BOOLEAN DEFAULT FALSE,
    platform_count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Track sections between stations
CREATE TABLE track_sections (
    section_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    section_code VARCHAR(20) UNIQUE NOT NULL,
    start_station_id UUID NOT NULL REFERENCES stations(station_id),
    end_station_id UUID NOT NULL REFERENCES stations(station_id),
    distance_km DECIMAL(8, 3) NOT NULL,
    max_speed_kmh INTEGER NOT NULL DEFAULT 100,
    is_single_line BOOLEAN DEFAULT FALSE,
    is_electrified BOOLEAN DEFAULT TRUE,
    gauge_type VARCHAR(20) DEFAULT 'broad_gauge',
    max_capacity INTEGER DEFAULT 10,
    current_occupancy INTEGER DEFAULT 0,
    maintenance_window_start TIME,
    maintenance_window_end TIME,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT valid_capacity CHECK (current_occupancy <= max_capacity)
);

-- ================================
-- TRAIN INFORMATION
-- ================================

-- Train types and categories
CREATE TABLE train_types (
    type_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type_code VARCHAR(10) UNIQUE NOT NULL,
    type_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL, -- Express, Mail, Passenger, Goods, etc.
    priority_level priority_level DEFAULT 'medium',
    max_speed_kmh INTEGER DEFAULT 120,
    typical_coaches INTEGER DEFAULT 12,
    typical_capacity INTEGER DEFAULT 1000
);

-- Master train information
CREATE TABLE trains (
    train_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_number VARCHAR(10) UNIQUE NOT NULL,
    train_name VARCHAR(255) NOT NULL,
    train_type_id UUID NOT NULL REFERENCES train_types(type_id),
    origin_station_id UUID NOT NULL REFERENCES stations(station_id),
    destination_station_id UUID NOT NULL REFERENCES stations(station_id),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- SCHEDULING SYSTEM
-- ================================

-- Train schedules (planned timetable)
CREATE TABLE train_schedules (
    schedule_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID NOT NULL REFERENCES trains(train_id),
    station_id UUID NOT NULL REFERENCES stations(station_id),
    arrival_time TIME,
    departure_time TIME NOT NULL,
    platform_number VARCHAR(5),
    stop_duration_minutes INTEGER DEFAULT 2,
    distance_from_origin_km DECIMAL(8, 3) DEFAULT 0,
    day_of_operation INTEGER[], -- Array of weekdays (1-7)
    effective_from DATE NOT NULL,
    effective_to DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time train tracking
CREATE TABLE train_tracking (
    tracking_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID NOT NULL REFERENCES trains(train_id),
    schedule_date DATE NOT NULL,
    current_station_id UUID REFERENCES stations(station_id),
    current_section_id UUID REFERENCES track_sections(section_id),
    current_status train_status DEFAULT 'on_time',
    scheduled_departure TIMESTAMP WITH TIME ZONE NOT NULL,
    actual_departure TIMESTAMP WITH TIME ZONE,
    scheduled_arrival TIMESTAMP WITH TIME ZONE,
    actual_arrival TIMESTAMP WITH TIME ZONE,
    delay_minutes INTEGER DEFAULT 0,
    speed_kmh INTEGER DEFAULT 0,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    passenger_count INTEGER,
    crew_count INTEGER DEFAULT 2,
    last_updated TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- DISRUPTION MANAGEMENT
-- ================================

-- Disruptions and incidents
CREATE TABLE disruptions (
    disruption_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    disruption_code VARCHAR(20) UNIQUE NOT NULL,
    disruption_type disruption_type NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    severity priority_level NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    estimated_end_time TIMESTAMP WITH TIME ZONE,
    actual_end_time TIMESTAMP WITH TIME ZONE,
    impact_radius_km DECIMAL(6, 2) DEFAULT 10.0,
    weather_condition VARCHAR(100),
    reported_by_user_id UUID,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Affected sections due to disruptions
CREATE TABLE disruption_affected_sections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    disruption_id UUID NOT NULL REFERENCES disruptions(disruption_id) ON DELETE CASCADE,
    section_id UUID NOT NULL REFERENCES track_sections(section_id),
    impact_level priority_level DEFAULT 'medium',
    speed_restriction_kmh INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Affected trains due to disruptions
CREATE TABLE disruption_affected_trains (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    disruption_id UUID NOT NULL REFERENCES disruptions(disruption_id) ON DELETE CASCADE,
    train_id UUID NOT NULL REFERENCES trains(train_id),
    tracking_id UUID REFERENCES train_tracking(tracking_id),
    estimated_delay_minutes INTEGER DEFAULT 0,
    alternate_route_suggested BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- AI OPTIMIZATION SYSTEM
-- ================================

-- Optimization requests and results
CREATE TABLE optimization_requests (
    request_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_type VARCHAR(50) NOT NULL DEFAULT 'schedule_optimization',
    status optimization_status DEFAULT 'pending',
    priority priority_level DEFAULT 'medium',
    requested_by_user_id UUID,
    optimization_horizon_hours INTEGER DEFAULT 4,
    constraints JSONB, -- Flexible constraint storage
    train_count INTEGER DEFAULT 0,
    section_count INTEGER DEFAULT 0,
    processing_start_time TIMESTAMP WITH TIME ZONE,
    processing_end_time TIMESTAMP WITH TIME ZONE,
    processing_duration_seconds INTEGER,
    success_rate DECIMAL(5, 2),
    total_delay_reduction_minutes INTEGER DEFAULT 0,
    affected_passengers INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Optimized schedules generated by AI
CREATE TABLE optimized_schedules (
    optimization_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_id UUID NOT NULL REFERENCES optimization_requests(request_id) ON DELETE CASCADE,
    train_id UUID NOT NULL REFERENCES trains(train_id),
    original_departure TIMESTAMP WITH TIME ZONE NOT NULL,
    optimized_departure TIMESTAMP WITH TIME ZONE NOT NULL,
    original_arrival TIMESTAMP WITH TIME ZONE NOT NULL,
    optimized_arrival TIMESTAMP WITH TIME ZONE NOT NULL,
    route_sections UUID[], -- Array of section IDs
    estimated_delay INTEGER DEFAULT 0,
    confidence_score DECIMAL(3, 2) DEFAULT 0.80,
    reasoning TEXT,
    is_applied BOOLEAN DEFAULT FALSE,
    applied_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- AI predictions for delays and performance
CREATE TABLE ai_predictions (
    prediction_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID NOT NULL REFERENCES trains(train_id),
    tracking_id UUID REFERENCES train_tracking(tracking_id),
    prediction_type VARCHAR(50) NOT NULL, -- delay, bottleneck, disruption
    predicted_value INTEGER, -- delay in minutes, bottleneck score, etc.
    confidence_probability DECIMAL(3, 2) NOT NULL,
    contributing_factors JSONB, -- JSON object with factor weights
    prediction_horizon_minutes INTEGER DEFAULT 240,
    actual_value INTEGER, -- For validation after the fact
    prediction_accuracy DECIMAL(3, 2), -- Calculated after validation
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    validated_at TIMESTAMP WITH TIME ZONE
);

-- ================================
-- USER MANAGEMENT & AUDIT
-- ================================

-- System users (controllers, operators, etc.)
CREATE TABLE users (
    user_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'viewer',
    division VARCHAR(100),
    zone VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP WITH TIME ZONE,
    password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User sessions for tracking active logins
CREATE TABLE user_sessions (
    session_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE
);

-- Comprehensive audit log
CREATE TABLE audit_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(user_id),
    action_type VARCHAR(100) NOT NULL,
    table_name VARCHAR(100),
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- PERFORMANCE METRICS & ANALYTICS
-- ================================

-- Daily performance metrics
CREATE TABLE daily_performance_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    metric_date DATE NOT NULL,
    zone VARCHAR(50),
    division VARCHAR(100),
    total_trains INTEGER DEFAULT 0,
    on_time_trains INTEGER DEFAULT 0,
    delayed_trains INTEGER DEFAULT 0,
    cancelled_trains INTEGER DEFAULT 0,
    average_delay_minutes DECIMAL(6, 2) DEFAULT 0,
    passenger_satisfaction_score DECIMAL(3, 2),
    fuel_efficiency_score DECIMAL(5, 2),
    optimization_requests INTEGER DEFAULT 0,
    successful_optimizations INTEGER DEFAULT 0,
    disruptions_count INTEGER DEFAULT 0,
    disruptions_resolved INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(metric_date, zone, division)
);

-- Real-time system status
CREATE TABLE system_status (
    status_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    component_name VARCHAR(100) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'operational',
    last_heartbeat TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    response_time_ms INTEGER,
    error_count INTEGER DEFAULT 0,
    uptime_percentage DECIMAL(5, 2) DEFAULT 100.00,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- INDEXES FOR PERFORMANCE
-- ================================

-- Primary performance indexes
CREATE INDEX idx_train_tracking_train_date ON train_tracking(train_id, schedule_date);
CREATE INDEX idx_train_tracking_status ON train_tracking(current_status);
CREATE INDEX idx_train_tracking_delay ON train_tracking(delay_minutes) WHERE delay_minutes > 0;
CREATE INDEX idx_train_tracking_location ON train_tracking(current_station_id, current_section_id);
CREATE INDEX idx_train_tracking_timestamp ON train_tracking(last_updated);

-- Schedule and timing indexes
CREATE INDEX idx_train_schedules_train_station ON train_schedules(train_id, station_id);
CREATE INDEX idx_train_schedules_departure ON train_schedules(departure_time);
CREATE INDEX idx_train_schedules_effective ON train_schedules(effective_from, effective_to);

-- Disruption indexes
CREATE INDEX idx_disruptions_active ON disruptions(status, start_time) WHERE status = 'active';
CREATE INDEX idx_disruptions_type_severity ON disruptions(disruption_type, severity);
CREATE INDEX idx_disruptions_timerange ON disruptions(start_time, estimated_end_time);

-- Optimization indexes
CREATE INDEX idx_optimization_requests_status ON optimization_requests(status, created_at);
CREATE INDEX idx_optimized_schedules_request ON optimized_schedules(request_id);
CREATE INDEX idx_optimized_schedules_train ON optimized_schedules(train_id);

-- Audit and analytics indexes
CREATE INDEX idx_audit_logs_user_action ON audit_logs(user_id, action_type, timestamp);
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_daily_metrics_date_zone ON daily_performance_metrics(metric_date, zone);

-- Geospatial indexes (if using PostGIS)
-- CREATE INDEX idx_stations_location ON stations USING GIST (ST_Point(longitude, latitude));
-- CREATE INDEX idx_train_tracking_location ON train_tracking USING GIST (ST_Point(longitude, latitude));

-- ================================
-- TRIGGERS FOR AUTOMATED UPDATES
-- ================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers to relevant tables
CREATE TRIGGER update_stations_updated_at BEFORE UPDATE ON stations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_track_sections_updated_at BEFORE UPDATE ON track_sections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_trains_updated_at BEFORE UPDATE ON trains FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_train_schedules_updated_at BEFORE UPDATE ON train_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_disruptions_updated_at BEFORE UPDATE ON disruptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_optimization_requests_updated_at BEFORE UPDATE ON optimization_requests FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_system_status_updated_at BEFORE UPDATE ON system_status FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically update track section occupancy
CREATE OR REPLACE FUNCTION update_section_occupancy()
RETURNS TRIGGER AS $$
BEGIN
    -- When a train enters a section
    IF NEW.current_section_id IS NOT NULL AND (OLD.current_section_id IS NULL OR OLD.current_section_id != NEW.current_section_id) THEN
        UPDATE track_sections 
        SET current_occupancy = current_occupancy + 1,
            updated_at = NOW()
        WHERE section_id = NEW.current_section_id;
    END IF;
    
    -- When a train leaves a section
    IF OLD.current_section_id IS NOT NULL AND (NEW.current_section_id IS NULL OR NEW.current_section_id != OLD.current_section_id) THEN
        UPDATE track_sections 
        SET current_occupancy = GREATEST(current_occupancy - 1, 0),
            updated_at = NOW()
        WHERE section_id = OLD.current_section_id;
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_section_occupancy_trigger 
    AFTER UPDATE ON train_tracking 
    FOR EACH ROW 
    EXECUTE FUNCTION update_section_occupancy();

-- ================================
-- VIEWS FOR COMMON QUERIES
-- ================================

-- Real-time dashboard view
CREATE VIEW v_realtime_dashboard AS
SELECT 
    t.train_number,
    t.train_name,
    tt.current_status,
    tt.delay_minutes,
    s1.station_name as current_station,
    s2.station_name as origin_station,
    s3.station_name as destination_station,
    tt.scheduled_departure,
    tt.actual_departure,
    tt.passenger_count,
    tt.last_updated
FROM train_tracking tt
JOIN trains t ON tt.train_id = t.train_id
LEFT JOIN stations s1 ON tt.current_station_id = s1.station_id
JOIN stations s2 ON t.origin_station_id = s2.station_id
JOIN stations s3 ON t.destination_station_id = s3.station_id
WHERE tt.schedule_date = CURRENT_DATE
ORDER BY tt.delay_minutes DESC, t.train_number;

-- Active disruptions view
CREATE VIEW v_active_disruptions AS
SELECT 
    d.disruption_code,
    d.title,
    d.disruption_type,
    d.severity,
    d.start_time,
    d.estimated_end_time,
    COUNT(DISTINCT dat.train_id) as affected_trains,
    COUNT(DISTINCT das.section_id) as affected_sections,
    d.description
FROM disruptions d
LEFT JOIN disruption_affected_trains dat ON d.disruption_id = dat.disruption_id
LEFT JOIN disruption_affected_sections das ON d.disruption_id = das.disruption_id
WHERE d.status = 'active'
GROUP BY d.disruption_id, d.disruption_code, d.title, d.disruption_type, 
         d.severity, d.start_time, d.estimated_end_time, d.description
ORDER BY d.severity DESC, d.start_time DESC;

-- Performance summary view
CREATE VIEW v_performance_summary AS
SELECT 
    metric_date,
    SUM(total_trains) as total_trains,
    ROUND(AVG(average_delay_minutes), 2) as avg_delay_minutes,
    ROUND(SUM(on_time_trains)::decimal / NULLIF(SUM(total_trains), 0) * 100, 2) as on_time_percentage,
    SUM(disruptions_count) as total_disruptions,
    ROUND(AVG(passenger_satisfaction_score), 2) as avg_satisfaction
FROM daily_performance_metrics
WHERE metric_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY metric_date
ORDER BY metric_date DESC;

-- ================================
-- LOAD REAL-TIME EXTENSIONS
-- ================================

-- Load real-time data structures and functions
\i realtime-extensions.sql

-- Performance metrics table
CREATE TABLE performance_metrics (
    metric_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID REFERENCES trains(train_id),
    route_id UUID,
    metric_type VARCHAR(50) NOT NULL, -- on_time_performance, fuel_efficiency, passenger_satisfaction
    metric_value DECIMAL(10,4) NOT NULL,
    measurement_unit VARCHAR(20), -- percentage, minutes, liters
    measurement_date DATE NOT NULL,
    measurement_time TIME,
    baseline_value DECIMAL(10,4),
    target_value DECIMAL(10,4),
    category metric_category DEFAULT 'operational',
    source VARCHAR(100) DEFAULT 'system', -- manual, sensor, calculated, ai_predicted
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- AI SYSTEM TABLES
-- ================================

-- AI Models configuration
CREATE TABLE ai_models (
    model_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    version VARCHAR(20) NOT NULL,
    model_type VARCHAR(50) NOT NULL, -- route_optimization, delay_prediction, maintenance_prediction
    algorithm_type VARCHAR(50), -- random_forest, neural_network, gradient_boosting
    accuracy DECIMAL(5,4), -- 0.9523 format
    precision_score DECIMAL(5,4),
    recall_score DECIMAL(5,4),
    f1_score DECIMAL(5,4),
    training_date TIMESTAMP WITH TIME ZONE,
    model_parameters JSONB,
    feature_importance JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(name, version)
);

-- AI Decisions log for Explainable AI
CREATE TABLE ai_decisions (
    decision_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    model_id UUID REFERENCES ai_models(model_id),
    decision_type VARCHAR(50) NOT NULL, -- route_optimization, delay_prediction, maintenance_alert
    input_data JSONB NOT NULL,
    output_data JSONB NOT NULL,
    confidence_score DECIMAL(5,4) NOT NULL,
    reasoning JSONB, -- explanation of the decision
    factors JSONB, -- contributing factors with weights
    alternatives JSONB, -- alternative options considered
    implementation_status decision_status DEFAULT 'pending',
    human_override BOOLEAN DEFAULT false,
    override_reason TEXT,
    override_by UUID REFERENCES users(user_id),
    impact_assessment JSONB,
    train_id UUID REFERENCES trains(train_id),
    route_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- What-If simulation scenarios
CREATE TABLE simulation_scenarios (
    scenario_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scenario_name VARCHAR(255) NOT NULL,
    scenario_type VARCHAR(50) NOT NULL, -- route_change, schedule_adjustment, capacity_increase
    description TEXT,
    created_by UUID REFERENCES users(user_id),
    parameters JSONB NOT NULL, -- scenario parameters
    baseline_metrics JSONB,
    predicted_metrics JSONB,
    improvement_percentage DECIMAL(5,2),
    risk_assessment JSONB,
    cost_analysis JSONB,
    timeline_impact JSONB,
    status VARCHAR(20) DEFAULT 'draft', -- draft, running, completed, archived
    run_count INTEGER DEFAULT 0,
    last_run_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Simulation results
CREATE TABLE simulation_results (
    result_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    scenario_id UUID REFERENCES simulation_scenarios(scenario_id) ON DELETE CASCADE,
    run_number INTEGER NOT NULL,
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'running', -- running, completed, failed
    results_data JSONB,
    performance_comparison JSONB,
    insights JSONB,
    recommendations JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- AUDIT AND LOGGING SYSTEM
-- ================================

-- Comprehensive audit logs
CREATE TABLE audit_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(user_id),
    user_role user_role,
    user_name VARCHAR(255),
    action VARCHAR(100) NOT NULL,
    category audit_category NOT NULL,
    resource_type VARCHAR(50) NOT NULL, -- train, route, schedule, user, ai_decision
    resource_id UUID,
    details JSONB,
    old_values JSONB,
    new_values JSONB,
    outcome VARCHAR(20) NOT NULL CHECK (outcome IN ('success', 'failure', 'warning')),
    severity priority_level DEFAULT 'medium',
    ip_address INET,
    user_agent TEXT,
    session_id UUID,
    correlation_id UUID, -- for tracking related actions
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- System events log
CREATE TABLE system_events (
    event_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_type VARCHAR(50) NOT NULL, -- train_arrival, route_change, system_error, maintenance
    severity priority_level NOT NULL,
    source VARCHAR(100) NOT NULL, -- train_sensor, ai_system, manual_input, api_call
    message TEXT NOT NULL,
    details JSONB,
    entity_type VARCHAR(50),
    entity_id UUID,
    resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID REFERENCES users(user_id),
    resolution_notes TEXT,
    tags VARCHAR(255)[], -- for categorization and filtering
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- OPTIMIZATION AND ANALYTICS
-- ================================

-- Route optimizations with before/after tracking
CREATE TABLE route_optimizations (
    optimization_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_id UUID,
    optimization_type VARCHAR(50) NOT NULL, -- time, fuel, capacity, cost
    original_metrics JSONB,
    optimized_metrics JSONB,
    improvement_percentage DECIMAL(5,2),
    ai_model_id UUID REFERENCES ai_models(model_id),
    implementation_date DATE,
    status VARCHAR(50) DEFAULT 'suggested', -- suggested, approved, implemented, rejected
    cost_benefit_analysis JSONB,
    environmental_impact JSONB,
    passenger_impact JSONB,
    confidence_level DECIMAL(3,2),
    created_by UUID REFERENCES users(user_id),
    approved_by UUID REFERENCES users(user_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Maintenance schedules and tracking
CREATE TABLE maintenance_schedules (
    maintenance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID REFERENCES trains(train_id),
    maintenance_type maintenance_type NOT NULL,
    scheduled_date DATE NOT NULL,
    estimated_duration INTEGER, -- in hours
    priority priority_level DEFAULT 'medium',
    status VARCHAR(50) DEFAULT 'scheduled', -- scheduled, in_progress, completed, cancelled
    cost_estimate DECIMAL(10,2),
    actual_cost DECIMAL(10,2),
    maintenance_details JSONB,
    parts_required JSONB,
    safety_checks JSONB,
    created_by UUID REFERENCES users(user_id),
    assigned_to UUID REFERENCES users(user_id),
    completed_at TIMESTAMP WITH TIME ZONE,
    completion_notes TEXT,
    next_maintenance_due DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Passenger feedback and satisfaction tracking
CREATE TABLE passenger_feedback (
    feedback_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    train_id UUID REFERENCES trains(train_id),
    route_id UUID,
    passenger_id VARCHAR(100), -- booking reference or customer ID
    rating INTEGER CHECK (rating >= 1 AND rating <= 10),
    feedback_type VARCHAR(50), -- cleanliness, punctuality, service, comfort, food
    comments TEXT,
    travel_date DATE,
    travel_class VARCHAR(20), -- AC1, AC2, AC3, Sleeper, General
    sentiment VARCHAR(20), -- positive, neutral, negative
    is_verified BOOLEAN DEFAULT false,
    response_provided BOOLEAN DEFAULT false,
    response_text TEXT,
    responded_by UUID REFERENCES users(user_id),
    responded_at TIMESTAMP WITH TIME ZONE,
    helpful_votes INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================
-- ENHANCED INDEXES FOR PERFORMANCE
-- ================================

-- Core entity indexes
CREATE INDEX idx_trains_number ON trains(train_number);
CREATE INDEX idx_trains_active ON trains(is_active);
CREATE INDEX idx_stations_code ON stations(station_code);

-- Performance and analytics indexes
CREATE INDEX idx_performance_metrics_type_date ON performance_metrics(metric_type, measurement_date);
CREATE INDEX idx_performance_metrics_train ON performance_metrics(train_id);

-- AI system indexes
CREATE INDEX idx_ai_decisions_type_created ON ai_decisions(decision_type, created_at);
CREATE INDEX idx_ai_decisions_train ON ai_decisions(train_id);
CREATE INDEX idx_ai_decisions_status ON ai_decisions(implementation_status);
CREATE INDEX idx_ai_models_active ON ai_models(is_active);
CREATE INDEX idx_ai_models_type ON ai_models(model_type);

-- Simulation indexes
CREATE INDEX idx_simulation_scenarios_type ON simulation_scenarios(scenario_type);
CREATE INDEX idx_simulation_scenarios_user ON simulation_scenarios(created_by);
CREATE INDEX idx_simulation_results_scenario ON simulation_results(scenario_id);

-- Audit and logging indexes
CREATE INDEX idx_audit_logs_user_action ON audit_logs(user_id, action);
CREATE INDEX idx_audit_logs_category_created ON audit_logs(category, created_at);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_system_events_type_created ON system_events(event_type, created_at);
CREATE INDEX idx_system_events_severity ON system_events(severity);

-- Optimization indexes
CREATE INDEX idx_route_optimizations_route ON route_optimizations(route_id);
CREATE INDEX idx_route_optimizations_status ON route_optimizations(status);
CREATE INDEX idx_maintenance_schedules_train ON maintenance_schedules(train_id);
CREATE INDEX idx_maintenance_schedules_date ON maintenance_schedules(scheduled_date);
CREATE INDEX idx_passenger_feedback_train ON passenger_feedback(train_id);
CREATE INDEX idx_passenger_feedback_date ON passenger_feedback(travel_date);

-- ================================
-- FUNCTIONS AND TRIGGERS
-- ================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at columns
CREATE TRIGGER update_ai_models_updated_at BEFORE UPDATE ON ai_models FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_decisions_updated_at BEFORE UPDATE ON ai_decisions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_simulation_scenarios_updated_at BEFORE UPDATE ON simulation_scenarios FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_route_optimizations_updated_at BEFORE UPDATE ON route_optimizations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_maintenance_schedules_updated_at BEFORE UPDATE ON maintenance_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to automatically log significant changes
CREATE OR REPLACE FUNCTION log_significant_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        INSERT INTO audit_logs (
            user_id, action, category, resource_type, resource_id, 
            old_values, new_values, outcome
        ) VALUES (
            COALESCE(current_setting('app.current_user_id', true)::UUID, '00000000-0000-0000-0000-000000000000'),
            'UPDATE',
            'data_modification',
            TG_TABLE_NAME,
            NEW.train_id,
            row_to_json(OLD),
            row_to_json(NEW),
            'success'
        );
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO audit_logs (
            user_id, action, category, resource_type, resource_id, 
            old_values, outcome
        ) VALUES (
            COALESCE(current_setting('app.current_user_id', true)::UUID, '00000000-0000-0000-0000-000000000000'),
            'DELETE',
            'data_modification',
            TG_TABLE_NAME,
            OLD.train_id,
            row_to_json(OLD),
            'success'
        );
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ language 'plpgsql';

-- Apply audit triggers to critical tables
CREATE TRIGGER audit_trains_changes AFTER UPDATE OR DELETE ON trains FOR EACH ROW EXECUTE FUNCTION log_significant_changes();
CREATE TRIGGER audit_train_schedules_changes AFTER UPDATE OR DELETE ON train_schedules FOR EACH ROW EXECUTE FUNCTION log_significant_changes();

-- ================================
-- VIEWS FOR ANALYTICS AND REPORTING
-- ================================

-- Current train positions with enhanced data
CREATE VIEW current_train_positions AS
SELECT 
    t.train_number,
    t.train_name,
    ts.current_station_id,
    s.station_name as current_station,
    s.state,
    ts.status,
    ts.delay_minutes,
    ts.last_reported FILTER (WHERE ts.last_reported > NOW() - INTERVAL '2 hours'),
    ts.speed_kmh,
    ts.passenger_load,
    ts.next_station_id,
    next_s.station_name as next_station,
    ts.estimated_arrival
FROM train_status ts
JOIN trains t ON ts.train_id = t.train_id
JOIN stations s ON ts.current_station_id = s.station_id
LEFT JOIN stations next_s ON ts.next_station_id = next_s.station_id
WHERE ts.last_reported > NOW() - INTERVAL '2 hours'
AND t.is_active = true;

-- AI Decision effectiveness summary
CREATE VIEW ai_decision_effectiveness AS
SELECT 
    ad.decision_type,
    am.name as model_name,
    am.version as model_version,
    COUNT(*) as total_decisions,
    AVG(ad.confidence_score) as avg_confidence,
    COUNT(*) FILTER (WHERE ad.implementation_status = 'implemented') as implemented_count,
    COUNT(*) FILTER (WHERE ad.human_override = true) as override_count,
    AVG(ad.confidence_score) FILTER (WHERE ad.implementation_status = 'implemented') as avg_implemented_confidence,
    DATE_TRUNC('day', ad.created_at) as decision_date
FROM ai_decisions ad
JOIN ai_models am ON ad.model_id = am.model_id
WHERE ad.created_at > NOW() - INTERVAL '30 days'
GROUP BY ad.decision_type, am.name, am.version, DATE_TRUNC('day', ad.created_at)
ORDER BY decision_date DESC;

-- Performance metrics dashboard
CREATE VIEW performance_dashboard AS
SELECT 
    metric_type,
    AVG(metric_value) as avg_value,
    MIN(metric_value) as min_value,
    MAX(metric_value) as max_value,
    STDDEV(metric_value) as std_deviation,
    COUNT(*) as measurement_count,
    measurement_date
FROM performance_metrics
WHERE measurement_date > CURRENT_DATE - INTERVAL '30 days'
GROUP BY metric_type, measurement_date
ORDER BY measurement_date DESC;

-- Route optimization impact summary
CREATE VIEW optimization_impact_summary AS
SELECT 
    ro.optimization_type,
    COUNT(*) as total_optimizations,
    COUNT(*) FILTER (WHERE ro.status = 'implemented') as implemented_count,
    AVG(ro.improvement_percentage) as avg_improvement,
    SUM((ro.cost_benefit_analysis->>'cost_savings')::DECIMAL) as total_savings,
    AVG(ro.confidence_level) as avg_confidence
FROM route_optimizations ro
WHERE ro.created_at > NOW() - INTERVAL '90 days'
GROUP BY ro.optimization_type;

-- ================================
-- SAMPLE DATA INSERTS
-- ================================

-- Insert sample train types
INSERT INTO train_types (type_code, type_name, category, priority_level, max_speed_kmh) VALUES
('EXP', 'Express', 'Express', 'high', 130),
('SF', 'Superfast', 'Express', 'high', 140),
('MAIL', 'Mail Express', 'Mail', 'medium', 120),
('PASS', 'Passenger', 'Passenger', 'low', 80),
('GOODS', 'Goods Train', 'Freight', 'low', 75);

-- Insert sample stations
INSERT INTO stations (station_code, station_name, state, zone, division, latitude, longitude, is_junction) VALUES
('NDLS', 'New Delhi', 'Delhi', 'Northern', 'Delhi', 28.6433, 77.2194, true),
('BCT', 'Mumbai Central', 'Maharashtra', 'Western', 'Mumbai', 19.0169, 72.8199, true),
('HWH', 'Howrah Junction', 'West Bengal', 'Eastern', 'Howrah', 22.5804, 88.3299, true),
('MAS', 'Chennai Central', 'Tamil Nadu', 'Southern', 'Chennai', 13.0827, 80.2707, true),
('SBC', 'Bangalore City', 'Karnataka', 'South Western', 'Bangalore', 12.9716, 77.5946, true);

-- Insert sample users
INSERT INTO users (username, email, password_hash, full_name, role, division, zone) VALUES
('admin', 'admin@railways.gov.in', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKJE3eK5.7rG8K6', 'System Administrator', 'admin', 'Headquarters', 'All'),
('ai_specialist', 'ai@railways.gov.in', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKJE3eK5.7rG8K6', 'AI Specialist', 'ai_specialist', 'AI Division', 'Central'),
('operator1', 'operator1@railways.gov.in', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKJE3eK5.7rG8K6', 'Control Room Operator', 'operator', 'Operations', 'Northern');

-- Insert sample AI models
INSERT INTO ai_models (name, version, model_type, algorithm_type, accuracy, precision_score, recall_score, f1_score, training_date, model_parameters, feature_importance, is_active) VALUES
('RouteOptimizer', 'v1.2', 'route_optimization', 'random_forest', 0.9234, 0.9156, 0.9312, 0.9233, NOW() - INTERVAL '30 days', 
 '{"n_estimators": 100, "max_depth": 15, "min_samples_split": 5}',
 '{"distance": 0.35, "traffic": 0.28, "weather": 0.15, "historical_delays": 0.22}', true),
('DelayPredictor', 'v2.0', 'delay_prediction', 'neural_network', 0.8876, 0.8654, 0.9023, 0.8832, NOW() - INTERVAL '15 days',
 '{"layers": [128, 64, 32], "dropout": 0.2, "learning_rate": 0.001}',
 '{"current_delay": 0.42, "weather": 0.23, "route_congestion": 0.18, "time_of_day": 0.17}', true),
('MaintenancePredictor', 'v1.0', 'maintenance_prediction', 'gradient_boosting', 0.9156, 0.9234, 0.8987, 0.9109, NOW() - INTERVAL '45 days',
 '{"n_estimators": 200, "learning_rate": 0.1, "max_depth": 12}',
 '{"mileage": 0.38, "age": 0.25, "last_maintenance": 0.20, "usage_pattern": 0.17}', true);

-- Insert sample AI decisions
INSERT INTO ai_decisions (model_id, decision_type, input_data, output_data, confidence_score, reasoning, factors, alternatives, implementation_status, train_id) VALUES
((SELECT model_id FROM ai_models WHERE name = 'RouteOptimizer' LIMIT 1), 'route_optimization', 
 '{"train_id": "12345", "current_route": "Route_A", "destination": "MAS", "current_delay": 15}',
 '{"recommended_route": "Route_B", "estimated_time_saving": 25, "fuel_saving": 12}',
 0.8765,
 '{"primary_reason": "Route B has lower congestion", "secondary_factors": ["better track condition", "fewer intermediate stops"]}',
 '{"congestion_level": {"weight": 0.4, "value": 0.7}, "track_condition": {"weight": 0.3, "value": 0.9}, "distance": {"weight": 0.3, "value": 0.6}}',
 '{"route_c": {"time_saving": 15, "fuel_saving": 8, "confidence": 0.75}, "route_d": {"time_saving": 10, "fuel_saving": 5, "confidence": 0.65}}',
 'implemented',
 (SELECT train_id FROM trains LIMIT 1));

-- Insert sample performance metrics
INSERT INTO performance_metrics (train_id, metric_type, metric_value, measurement_unit, measurement_date, baseline_value, target_value, category, source) VALUES
((SELECT train_id FROM trains LIMIT 1), 'on_time_performance', 87.5, 'percentage', CURRENT_DATE, 82.0, 90.0, 'operational', 'calculated'),
((SELECT train_id FROM trains LIMIT 1), 'fuel_efficiency', 3.2, 'km_per_liter', CURRENT_DATE, 2.8, 3.5, 'environmental', 'sensor'),
((SELECT train_id FROM trains LIMIT 1), 'passenger_satisfaction', 8.1, 'rating_out_of_10', CURRENT_DATE, 7.5, 8.5, 'passenger_satisfaction', 'survey'),
((SELECT train_id FROM trains LIMIT 1), 'average_delay', 12.3, 'minutes', CURRENT_DATE, 18.5, 8.0, 'operational', 'calculated');

-- Insert sample simulation scenarios
INSERT INTO simulation_scenarios (scenario_name, scenario_type, description, created_by, parameters, baseline_metrics, predicted_metrics, improvement_percentage, status) VALUES
('Rush Hour Optimization', 'schedule_adjustment', 'Optimize train schedules during peak hours to reduce congestion', 
 (SELECT user_id FROM users WHERE role = 'ai_specialist' LIMIT 1),
 '{"peak_hours": ["07:00-10:00", "17:00-20:00"], "frequency_increase": 20, "route_adjustments": ["bypass_slow_sections"]}',
 '{"avg_delay": 18.5, "passenger_satisfaction": 7.2, "capacity_utilization": 85}',
 '{"avg_delay": 12.3, "passenger_satisfaction": 8.1, "capacity_utilization": 92}',
 15.2, 'completed'),
('Emergency Route Diversion', 'route_change', 'Test alternative routes during track maintenance scenarios',
 (SELECT user_id FROM users WHERE role = 'operator' LIMIT 1),
 '{"affected_section": "NDLS-BCT", "alternative_routes": ["via_AGC", "via_JHS"], "duration": "7_days"}',
 '{"travel_time": 720, "fuel_consumption": 450, "passenger_impact": "high"}',
 '{"travel_time": 780, "fuel_consumption": 485, "passenger_impact": "medium"}',
 -8.3, 'draft');

-- Insert sample audit logs
INSERT INTO audit_logs (user_id, user_role, user_name, action, category, resource_type, resource_id, details, outcome, severity) VALUES
((SELECT user_id FROM users WHERE username = 'admin' LIMIT 1), 'admin', 'System Administrator', 'CREATE_AI_MODEL', 'ai_decision', 'ai_model', 
 (SELECT model_id FROM ai_models LIMIT 1), '{"model_name": "RouteOptimizer", "version": "v1.2"}', 'success', 'medium'),
((SELECT user_id FROM users WHERE username = 'operator1' LIMIT 1), 'operator', 'Control Room Operator', 'ROUTE_OPTIMIZATION', 'route_optimization', 'train',
 (SELECT train_id FROM trains LIMIT 1), '{"optimization_type": "emergency", "reason": "track_blockage"}', 'success', 'high'),
((SELECT user_id FROM users WHERE username = 'ai_specialist' LIMIT 1), 'ai_specialist', 'AI Specialist', 'RUN_SIMULATION', 'ai_decision', 'simulation',
 (SELECT scenario_id FROM simulation_scenarios LIMIT 1), '{"scenario_type": "schedule_adjustment", "duration": "1_week"}', 'success', 'medium');

-- Insert sample route optimizations
INSERT INTO route_optimizations (route_id, optimization_type, original_metrics, optimized_metrics, improvement_percentage, ai_model_id, status, cost_benefit_analysis, created_by) VALUES
(NULL, 'time', 
 '{"travel_time": 480, "fuel_consumption": 320, "passenger_satisfaction": 7.2}',
 '{"travel_time": 420, "fuel_consumption": 285, "passenger_satisfaction": 8.1}',
 12.5,
 (SELECT model_id FROM ai_models WHERE model_type = 'route_optimization' LIMIT 1),
 'implemented',
 '{"implementation_cost": 50000, "monthly_savings": 125000, "payback_period": "2_weeks"}',
 (SELECT user_id FROM users WHERE role = 'ai_specialist' LIMIT 1));

-- Insert sample maintenance schedules
INSERT INTO maintenance_schedules (train_id, maintenance_type, scheduled_date, estimated_duration, priority, status, cost_estimate, maintenance_details, created_by) VALUES
((SELECT train_id FROM trains LIMIT 1), 'preventive', CURRENT_DATE + INTERVAL '7 days', 6, 'medium', 'scheduled', 75000,
 '{"tasks": ["brake_inspection", "engine_check", "safety_systems"], "parts_required": ["brake_pads", "filters"]}',
 (SELECT user_id FROM users WHERE role = 'operator' LIMIT 1)),
((SELECT train_id FROM trains LIMIT 1 OFFSET 1), 'corrective', CURRENT_DATE + INTERVAL '2 days', 12, 'high', 'scheduled', 150000,
 '{"issue": "engine_overheating", "urgency": "high", "safety_impact": "medium"}',
 (SELECT user_id FROM users WHERE role = 'admin' LIMIT 1));

-- Insert sample passenger feedback
INSERT INTO passenger_feedback (train_id, passenger_id, rating, feedback_type, comments, travel_date, travel_class, sentiment, is_verified) VALUES
((SELECT train_id FROM trains LIMIT 1), 'PNR123456789', 8, 'punctuality', 'Train arrived on time. Good service overall.', CURRENT_DATE - INTERVAL '1 day', 'AC2', 'positive', true),
((SELECT train_id FROM trains LIMIT 1), 'PNR987654321', 6, 'cleanliness', 'Compartments need better cleaning. Food quality was okay.', CURRENT_DATE - INTERVAL '2 days', 'Sleeper', 'neutral', true),
((SELECT train_id FROM trains LIMIT 1), 'PNR456789123', 9, 'service', 'Excellent staff behavior. Very comfortable journey.', CURRENT_DATE - INTERVAL '3 days', 'AC1', 'positive', true);
('controller1', 'controller1@railways.gov.in', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKJE3eK5.7rG8K6', 'Traffic Controller Delhi', 'controller', 'Delhi', 'Northern'),
('operator1', 'operator1@railways.gov.in', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewKJE3eK5.7rG8K6', 'System Operator Mumbai', 'operator', 'Mumbai', 'Western');

COMMIT;