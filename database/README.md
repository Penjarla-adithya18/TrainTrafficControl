# Railways AI System - Database Documentation

## Overview
The Railways AI System uses a robust PostgreSQL database design optimized for real-time train traffic management, AI-powered optimization, and comprehensive analytics. The schema supports high-frequency data ingestion, complex queries, and scalable performance.

## Database Architecture

### Core Components
- **PostgreSQL 15**: Primary database for persistent data storage
- **Redis 7**: High-performance caching and real-time data
- **pgAdmin**: Web-based database administration
- **Redis Commander**: Redis data visualization and management

### Schema Design Principles
1. **Normalized Structure**: Eliminates data redundancy while maintaining query performance
2. **UUID Primary Keys**: Ensures global uniqueness and distributed system compatibility
3. **Audit Trail**: Comprehensive logging of all data changes
4. **Performance Optimization**: Strategic indexing and query optimization
5. **Real-time Support**: Triggers and views for live data updates

## Database Schema

### 🚉 Infrastructure Tables

#### `stations`
Master table for railway stations across India.
```sql
- station_id (UUID, Primary Key)
- station_code (VARCHAR, Unique) -- NDLS, BCT, etc.
- station_name (VARCHAR) -- "New Delhi", "Mumbai Central"
- state, zone, division (VARCHAR) -- Administrative hierarchy
- latitude, longitude (DECIMAL) -- GPS coordinates
- is_junction, is_terminal (BOOLEAN) -- Station characteristics
```

#### `track_sections`
Track segments between stations with capacity management.
```sql
- section_id (UUID, Primary Key)
- start_station_id, end_station_id (UUID, Foreign Keys)
- distance_km, max_speed_kmh (DECIMAL/INTEGER)
- is_single_line, is_electrified (BOOLEAN)
- max_capacity, current_occupancy (INTEGER) -- Real-time capacity
```

### 🚄 Train Management

#### `train_types`
Classification of different train categories.
```sql
- type_id (UUID, Primary Key)
- type_code (VARCHAR) -- EXP, SF, MAIL, PASS
- category (VARCHAR) -- Express, Mail, Passenger, Freight
- priority_level (ENUM) -- high, medium, low, critical
```

#### `trains`
Master train information.
```sql
- train_id (UUID, Primary Key)
- train_number (VARCHAR, Unique) -- 12951, 12301
- train_name (VARCHAR) -- "Mumbai Rajdhani Express"
- origin_station_id, destination_station_id (UUID)
```

#### `train_schedules`
Planned timetables for trains.
```sql
- schedule_id (UUID, Primary Key)
- train_id, station_id (UUID, Foreign Keys)
- arrival_time, departure_time (TIME)
- day_of_operation (INTEGER[]) -- Array of weekdays
- effective_from, effective_to (DATE) -- Schedule validity
```

#### `train_tracking`
Real-time train position and status.
```sql
- tracking_id (UUID, Primary Key)
- train_id (UUID, Foreign Key)
- current_station_id, current_section_id (UUID)
- current_status (ENUM) -- on_time, delayed, cancelled
- delay_minutes, speed_kmh (INTEGER)
- passenger_count (INTEGER)
- latitude, longitude (DECIMAL) -- GPS coordinates
- last_updated (TIMESTAMP) -- Real-time timestamp
```

### 🚨 Disruption Management

#### `disruptions`
System-wide disruptions and incidents.
```sql
- disruption_id (UUID, Primary Key)
- disruption_type (ENUM) -- weather, technical, accident
- severity (ENUM) -- low, medium, high, critical
- start_time, estimated_end_time (TIMESTAMP)
- impact_radius_km (DECIMAL)
- status (VARCHAR) -- active, resolved
```

#### `disruption_affected_sections` & `disruption_affected_trains`
Many-to-many relationships tracking disruption impacts.

### 🤖 AI Optimization

#### `optimization_requests`
AI optimization job tracking.
```sql
- request_id (UUID, Primary Key)
- status (ENUM) -- pending, processing, completed, failed
- optimization_horizon_hours (INTEGER)
- constraints (JSONB) -- Flexible constraint storage
- success_rate, total_delay_reduction_minutes (DECIMAL/INTEGER)
- processing_start_time, processing_end_time (TIMESTAMP)
```

#### `optimized_schedules`
AI-generated optimal schedules.
```sql
- optimization_id (UUID, Primary Key)
- train_id (UUID, Foreign Key)
- original_departure, optimized_departure (TIMESTAMP)
- route_sections (UUID[]) -- Array of section IDs
- confidence_score (DECIMAL) -- AI confidence (0-1)
- reasoning (TEXT) -- Explainable AI output
```

#### `ai_predictions`
Machine learning predictions for delays and performance.
```sql
- prediction_id (UUID, Primary Key)
- train_id (UUID, Foreign Key)
- prediction_type (VARCHAR) -- delay, bottleneck, disruption
- predicted_value (INTEGER) -- Delay in minutes, etc.
- confidence_probability (DECIMAL) -- Prediction confidence
- contributing_factors (JSONB) -- Factor weights
```

### 👥 User Management

#### `users`
System users with role-based access.
```sql
- user_id (UUID, Primary Key)
- username, email (VARCHAR, Unique)
- role (ENUM) -- admin, controller, supervisor, operator, viewer
- division, zone (VARCHAR) -- Work assignment
- is_active (BOOLEAN)
```

#### `user_sessions`
Active user sessions for authentication.

#### `audit_logs`
Comprehensive audit trail of all system changes.
```sql
- log_id (UUID, Primary Key)
- user_id (UUID, Foreign Key)
- action_type (VARCHAR) -- CREATE, UPDATE, DELETE
- table_name, record_id (VARCHAR, UUID)
- old_values, new_values (JSONB) -- Before/after data
```

### 📊 Analytics & Metrics

#### `daily_performance_metrics`
Daily performance KPIs by zone/division.
```sql
- metric_date (DATE)
- zone, division (VARCHAR)
- total_trains, on_time_trains, delayed_trains (INTEGER)
- average_delay_minutes (DECIMAL)
- passenger_satisfaction_score (DECIMAL)
- optimization_requests, successful_optimizations (INTEGER)
```

#### `system_status`
Real-time system health monitoring.
```sql
- component_name (VARCHAR) -- AI_Engine, Database, Frontend
- status (VARCHAR) -- operational, warning, error
- response_time_ms, error_count (INTEGER)
- uptime_percentage (DECIMAL)
- metadata (JSONB) -- Component-specific data
```

## Performance Features

### Indexing Strategy
```sql
-- Real-time queries
CREATE INDEX idx_train_tracking_train_date ON train_tracking(train_id, schedule_date);
CREATE INDEX idx_train_tracking_delay ON train_tracking(delay_minutes) WHERE delay_minutes > 0;

-- Analytics queries
CREATE INDEX idx_optimization_requests_status ON optimization_requests(status, created_at);
CREATE INDEX idx_daily_metrics_date_zone ON daily_performance_metrics(metric_date, zone);
```

### Automated Triggers
- **updated_at timestamps**: Automatic timestamp updates on record changes
- **Section occupancy**: Real-time track section capacity updates
- **Audit logging**: Automatic change tracking for sensitive tables

### Performance Views
```sql
-- Real-time dashboard
CREATE VIEW v_realtime_dashboard AS ...

-- Active disruptions summary  
CREATE VIEW v_active_disruptions AS ...

-- Performance trends
CREATE VIEW v_performance_summary AS ...
```

## Redis Cache Architecture

### Cache Structure
```
train:tracking:{train_id}:{date} - Real-time train positions (TTL: 30s)
train:schedule:{train_id} - Schedule data (TTL: 1h)
station:{station_code} - Station information (TTL: 24h)
disruption:active - Active disruptions list (TTL: 2m)
optimization:request:{request_id} - Optimization status (TTL: 30m)
user:session:{user_id} - User session data (TTL: 8h)
metrics:realtime - Live performance metrics (TTL: 1m)
```

### Pub/Sub Channels
```
train:updates - Real-time train position updates
disruption:alerts - Disruption notifications
optimization:results - AI optimization completions
system:notifications - General system alerts
```

## Data Flow Architecture

### Real-time Data Pipeline
1. **Train GPS/Sensors** → **API Ingestion** → **PostgreSQL + Redis**
2. **AI Engine** → **Optimization Results** → **Cache + Database**
3. **Frontend** → **Socket.io** → **Real-time Updates**

### Analytics Pipeline
1. **Operational Data** → **Daily Aggregation** → **Performance Metrics**
2. **Historical Data** → **ML Training** → **Prediction Models**
3. **Audit Logs** → **Compliance Reports** → **Management Dashboards**

## Deployment

### Docker Compose Services
- **postgres**: PostgreSQL 15 with init scripts
- **redis**: Redis 7 with custom configuration
- **pgadmin**: Database management interface
- **redis-commander**: Redis visualization tool
- **backup**: Automated backup service

### Quick Start
```bash
cd database/
docker-compose up -d
```

### Access Points
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379  
- **pgAdmin**: http://localhost:5050
- **Redis Commander**: http://localhost:8081

## Backup & Recovery

### Automated Backups
- **Schedule**: Daily automated backups
- **Retention**: 7 days of backup history
- **Compression**: gzip compression for storage efficiency
- **Monitoring**: Backup success/failure logging

### Manual Backup
```bash
pg_dump -h localhost -U railway_user railways_ai_db > backup.sql
```

### Restore
```bash
psql -h localhost -U railway_user railways_ai_db < backup.sql
```

## Security Features

### Access Control
- **Role-based permissions**: Database roles matching application user types
- **Password policies**: Strong password requirements
- **Connection security**: SSL/TLS encryption for connections

### Data Protection
- **Audit logging**: Complete change tracking
- **Data masking**: Sensitive data protection in non-production
- **Backup encryption**: Encrypted backup storage

## Monitoring & Maintenance

### Performance Monitoring
- **Query performance**: Slow query logging and analysis
- **Connection pooling**: Optimized database connections
- **Cache hit ratios**: Redis performance monitoring
- **Index usage**: Regular index analysis and optimization

### Maintenance Tasks
- **VACUUM and ANALYZE**: Regular PostgreSQL maintenance
- **Index rebuilding**: Periodic index optimization
- **Statistics updates**: Query planner optimization
- **Log rotation**: Automated log cleanup

## Integration Points

### AI Engine Integration
- **Bulk data access**: Optimized queries for ML training
- **Real-time updates**: Streaming data for live predictions
- **Result storage**: Efficient storage of AI outputs

### Frontend Integration
- **API queries**: Optimized endpoints for dashboard data
- **Real-time subscriptions**: WebSocket data streaming
- **Caching strategy**: Intelligent cache utilization

### External Systems
- **GPS tracking**: Train location data ingestion
- **Weather services**: Weather data for AI models
- **Notification systems**: Alert and messaging integration

This database architecture provides a solid foundation for the Railways AI System, supporting both real-time operations and analytical workloads while maintaining data integrity and performance.