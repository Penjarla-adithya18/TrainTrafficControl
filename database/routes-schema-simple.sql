-- Routes and Stations Schema Extension (No PostGIS)
-- Simplified version for standard PostgreSQL without PostGIS

-- Stations master table (without PostGIS geometry)
CREATE TABLE IF NOT EXISTS stations (
    station_id SERIAL PRIMARY KEY,
    station_code VARCHAR(10) UNIQUE NOT NULL, -- e.g., 'NDLS', 'CSTM'
    station_name VARCHAR(200) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    zone VARCHAR(10), -- NR, WR, SR, etc.
    division VARCHAR(50),
    state VARCHAR(50),
    is_junction BOOLEAN DEFAULT FALSE,
    is_terminal BOOLEAN DEFAULT FALSE,
    platform_count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_stations_code ON stations (station_code);
CREATE INDEX IF NOT EXISTS idx_stations_zone ON stations (zone);
CREATE INDEX IF NOT EXISTS idx_stations_location ON stations (latitude, longitude);

-- Train routes master
CREATE TABLE IF NOT EXISTS train_routes (
    route_id SERIAL PRIMARY KEY,
    train_number VARCHAR(10) NOT NULL, -- e.g., '12841'
    train_name VARCHAR(200), -- e.g., 'Coromandel Express'
    source_station_code VARCHAR(10) REFERENCES stations(station_code),
    destination_station_code VARCHAR(10) REFERENCES stations(station_code),
    train_type VARCHAR(50), -- Express, Passenger, Freight, etc.
    frequency VARCHAR(50), -- Daily, Weekly, etc.
    distance_km DECIMAL(8, 2),
    duration_minutes INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_train_routes_number ON train_routes (train_number);
CREATE INDEX IF NOT EXISTS idx_train_routes_source ON train_routes (source_station_code);

-- Route stations (intermediate stops)
CREATE TABLE IF NOT EXISTS route_stations (
    id SERIAL PRIMARY KEY,
    route_id INTEGER REFERENCES train_routes(route_id),
    station_code VARCHAR(10) REFERENCES stations(station_code),
    sequence_number INTEGER NOT NULL, -- 1, 2, 3...
    arrival_time TIME, -- scheduled arrival
    departure_time TIME, -- scheduled departure
    halt_duration_minutes INTEGER DEFAULT 0,
    distance_from_source_km DECIMAL(8, 2),
    platform_number VARCHAR(10),
    is_halt BOOLEAN DEFAULT TRUE, -- FALSE for non-stop
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_route_stations_route ON route_stations (route_id);
CREATE INDEX IF NOT EXISTS idx_route_stations_station ON route_stations (station_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_route_stations_unique ON route_stations (route_id, sequence_number);

-- Live train status (real-time API data) - without PostGIS geometry
CREATE TABLE IF NOT EXISTS live_train_status (
    id SERIAL PRIMARY KEY,
    train_number VARCHAR(10) NOT NULL,
    running_date DATE NOT NULL,
    current_station_code VARCHAR(10) REFERENCES stations(station_code),
    last_location_update TIMESTAMP WITH TIME ZONE,
    current_latitude DECIMAL(10, 8),
    current_longitude DECIMAL(11, 8),
    delay_minutes INTEGER DEFAULT 0,
    status VARCHAR(50), -- Running, Arrived, Departed, Cancelled, etc.
    last_update_source VARCHAR(50), -- NTES, API, Manual
    next_station_code VARCHAR(10) REFERENCES stations(station_code),
    estimated_arrival_next TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_live_train_number ON live_train_status (train_number);
CREATE INDEX IF NOT EXISTS idx_live_train_date ON live_train_status (running_date);
CREATE INDEX IF NOT EXISTS idx_live_train_location ON live_train_status (current_latitude, current_longitude);
CREATE UNIQUE INDEX IF NOT EXISTS idx_live_train_unique ON live_train_status (train_number, running_date);

-- Train schedules (planned vs actual)
CREATE TABLE IF NOT EXISTS train_schedules (
    id SERIAL PRIMARY KEY,
    train_number VARCHAR(10) NOT NULL,
    running_date DATE NOT NULL,
    station_code VARCHAR(10) REFERENCES stations(station_code),
    scheduled_arrival TIMESTAMP WITH TIME ZONE,
    scheduled_departure TIMESTAMP WITH TIME ZONE,
    actual_arrival TIMESTAMP WITH TIME ZONE,
    actual_departure TIMESTAMP WITH TIME ZONE,
    platform_number VARCHAR(10),
    delay_arrival_minutes INTEGER DEFAULT 0,
    delay_departure_minutes INTEGER DEFAULT 0,
    is_cancelled BOOLEAN DEFAULT FALSE,
    source VARCHAR(50) DEFAULT 'API', -- API, Manual, System
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_schedules_train_date ON train_schedules (train_number, running_date);
CREATE INDEX IF NOT EXISTS idx_schedules_station ON train_schedules (station_code);
CREATE INDEX IF NOT EXISTS idx_schedules_scheduled_arrival ON train_schedules (scheduled_arrival);

-- Update triggers for timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE OR REPLACE TRIGGER update_stations_updated_at BEFORE UPDATE ON stations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE OR REPLACE TRIGGER update_train_routes_updated_at BEFORE UPDATE ON train_routes FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE OR REPLACE TRIGGER update_live_train_status_updated_at BEFORE UPDATE ON live_train_status FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE OR REPLACE TRIGGER update_train_schedules_updated_at BEFORE UPDATE ON train_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Sample data (major Indian railway stations)
INSERT INTO stations (station_code, station_name, latitude, longitude, zone, division, state, is_junction, is_terminal, platform_count) VALUES
('NDLS', 'New Delhi', 28.6433, 77.2194, 'NR', 'Delhi', 'Delhi', TRUE, TRUE, 16),
('CSTM', 'Mumbai CST', 18.9398, 72.8354, 'CR', 'Mumbai', 'Maharashtra', TRUE, TRUE, 18),
('MAS', 'Chennai Central', 13.0827, 80.2707, 'SR', 'Chennai', 'Tamil Nadu', TRUE, TRUE, 12),
('HWH', 'Howrah Jn', 22.5726, 88.3639, 'ER', 'Howrah', 'West Bengal', TRUE, TRUE, 23),
('SBC', 'Bangalore City', 12.9716, 77.5946, 'SWR', 'Bangalore', 'Karnataka', TRUE, FALSE, 10),
('PUNE', 'Pune Jn', 18.5204, 73.8567, 'CR', 'Pune', 'Maharashtra', TRUE, FALSE, 6),
('HYB', 'Hyderabad Decan', 17.3850, 78.4867, 'SCR', 'Hyderabad', 'Telangana', TRUE, FALSE, 8),
('JAT', 'Jammu Tawi', 32.7083, 74.8570, 'NR', 'Firozpur', 'Jammu & Kashmir', FALSE, TRUE, 5),
('CAPE', 'Kanyakumari', 8.0883, 77.5385, 'SR', 'Trivandrum', 'Tamil Nadu', FALSE, TRUE, 3),
('LTT', 'Lokmanya Tilak T', 19.0688, 72.9089, 'CR', 'Mumbai', 'Maharashtra', TRUE, TRUE, 5);

-- Sample route: Rajdhani Express (12951/12952)
INSERT INTO train_routes (train_number, train_name, source_station_code, destination_station_code, train_type, frequency, distance_km, duration_minutes) VALUES
('12951', 'Mumbai Rajdhani Express', 'NDLS', 'CSTM', 'Rajdhani', 'Daily', 1384, 960),
('12952', 'Mumbai Rajdhani Express', 'CSTM', 'NDLS', 'Rajdhani', 'Daily', 1384, 940);

-- Sample route stations for 12951 (NDLS -> CSTM)
INSERT INTO route_stations (route_id, station_code, sequence_number, arrival_time, departure_time, halt_duration_minutes, distance_from_source_km) VALUES
((SELECT route_id FROM train_routes WHERE train_number = '12951'), 'NDLS', 1, NULL, '16:55:00', 0, 0),
((SELECT route_id FROM train_routes WHERE train_number = '12951'), 'CSTM', 2, '08:55:00', NULL, 0, 1384);

-- Add comments
COMMENT ON TABLE stations IS 'Master table of railway stations with coordinates';
COMMENT ON TABLE train_routes IS 'Train route definitions with source/destination';
COMMENT ON TABLE route_stations IS 'Intermediate stations for each route with timing';
COMMENT ON TABLE live_train_status IS 'Real-time train positions and status from APIs';
COMMENT ON TABLE train_schedules IS 'Planned vs actual arrival/departure times';

-- Sample live train data for demo
INSERT INTO live_train_status (train_number, running_date, current_station_code, current_latitude, current_longitude, delay_minutes, status, last_update_source, last_location_update) VALUES
('12951', CURRENT_DATE, 'NDLS', 28.6433, 77.2194, 0, 'Departed', 'API', CURRENT_TIMESTAMP - INTERVAL '5 minutes'),
('12952', CURRENT_DATE, 'PUNE', 18.5204, 73.8567, 15, 'Running', 'API', CURRENT_TIMESTAMP - INTERVAL '2 minutes');

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Railways schema created successfully! Tables: stations (%), train_routes (%), route_stations (%), live_train_status (%), train_schedules (%)',
        (SELECT COUNT(*) FROM stations),
        (SELECT COUNT(*) FROM train_routes),
        (SELECT COUNT(*) FROM route_stations),
        (SELECT COUNT(*) FROM live_train_status),
        (SELECT COUNT(*) FROM train_schedules);
END $$;