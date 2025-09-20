# Redis Configuration for Railways AI System
# This file contains Redis configuration for caching and real-time data

# ================================
# REDIS CACHE STRUCTURE
# ================================

# Cache Key Patterns:
# train:tracking:{train_id}:{date} - Real-time train tracking data
# train:position:{train_id} - Latest GPS position
# train:schedule:{train_id} - Train schedule information
# station:{station_code} - Station information
# section:{section_id} - Track section data
# section:occupancy:{section_id} - Live section occupancy
# disruption:active - List of active disruptions
# disruption:events:{disruption_id} - Live disruption events
# optimization:request:{request_id} - Optimization request status
# user:session:{user_id} - User session data
# user:alerts:{user_id} - Personal alert queue
# metrics:realtime:{zone} - Real-time performance metrics by zone
# metrics:live - System-wide live metrics
# predictions:{train_id} - AI predictions for trains
# alerts:active - Active system alerts
# performance:snapshot - Latest performance snapshot

# ================================
# CACHE EXPIRATION TIMES (TTL)
# ================================

# Real-time data (short TTL)
CACHE_TTL_TRAIN_TRACKING = 30  # 30 seconds
CACHE_TTL_REALTIME_POSITIONS = 15  # 15 seconds - Live GPS data
CACHE_TTL_SECTION_OCCUPANCY = 20  # 20 seconds - Track occupancy
CACHE_TTL_REALTIME_METRICS = 60  # 1 minute
CACHE_TTL_ACTIVE_DISRUPTIONS = 120  # 2 minutes
CACHE_TTL_LIVE_ALERTS = 30  # 30 seconds - Critical alerts

# Semi-static data (medium TTL)
CACHE_TTL_TRAIN_SCHEDULES = 3600  # 1 hour
CACHE_TTL_STATION_INFO = 86400  # 24 hours
CACHE_TTL_SECTION_INFO = 86400  # 24 hours

# User session data
CACHE_TTL_USER_SESSION = 28800  # 8 hours
CACHE_TTL_AUTH_TOKEN = 3600  # 1 hour

# AI predictions and optimization
CACHE_TTL_PREDICTIONS = 900  # 15 minutes
CACHE_TTL_OPTIMIZATION_RESULT = 1800  # 30 minutes

# ================================
# REDIS DATABASES
# ================================

# Database 0: Real-time tracking data
# Database 1: User sessions and authentication
# Database 2: AI predictions and optimization cache
# Database 3: Static/reference data cache
# Database 4: Analytics and metrics cache

# ================================
# PUB/SUB CHANNELS
# ================================

# Real-time event channels for Socket.io integration
CHANNEL_TRAIN_UPDATES = "train:updates"
CHANNEL_TRAIN_POSITIONS = "train:positions"  # Live GPS updates
CHANNEL_SECTION_OCCUPANCY = "section:occupancy"  # Track usage changes
CHANNEL_DISRUPTION_ALERTS = "disruption:alerts"
CHANNEL_DISRUPTION_EVENTS = "disruption:events"  # Live incident updates
CHANNEL_OPTIMIZATION_RESULTS = "optimization:results"
CHANNEL_SYSTEM_NOTIFICATIONS = "system:notifications"
CHANNEL_PERFORMANCE_UPDATES = "performance:updates"  # Live KPI updates
CHANNEL_USER_ALERTS = "user:alerts"  # Personal notifications

# ================================
# SAMPLE REDIS DATA STRUCTURES
# ================================

# Example real-time train position data (JSON)
REALTIME_POSITION_EXAMPLE = {
    "train_id": "uuid-here",
    "train_number": "12951",
    "latitude": 28.6433,
    "longitude": 77.2194,
    "speed_kmh": 95,
    "heading_degrees": 180,
    "timestamp": "2025-09-19T22:15:30Z",
    "gps_accuracy": 3.5,
    "signal_strength": 98
}

# Example live section occupancy data
SECTION_OCCUPANCY_EXAMPLE = {
    "section_id": "uuid-here",
    "section_code": "NDLS-BCT-001",
    "current_occupancy": 6,
    "max_capacity": 8,
    "utilization_percentage": 75.0,
    "trains_in_section": ["12951", "12615", "19019"],
    "average_speed": 85,
    "signal_aspect": "yellow"
}

# Example live performance metrics
LIVE_METRICS_EXAMPLE = {
    "timestamp": "2025-09-19T22:15:00Z",
    "trains_running": 1247,
    "trains_on_time": 1089,
    "trains_delayed": 158,
    "average_delay_minutes": 8.5,
    "active_disruptions": 3,
    "sections_congested": 12,
    "optimization_active": True,
    "system_health": "good"
}

# Example real-time alert
REALTIME_ALERT_EXAMPLE = {
    "alert_id": "uuid-here",
    "type": "delay",
    "priority": "high",
    "title": "Significant Delay Detected",
    "message": "Train 12951 delayed by 25 minutes",
    "train_id": "uuid-here",
    "created_at": "2025-09-19T22:15:00Z",
    "auto_generated": True
}

# Example active disruption list
ACTIVE_DISRUPTIONS_EXAMPLE = [
    {
        "disruption_id": "uuid-here",
        "type": "signal_failure",
        "severity": "high",
        "affected_sections": ["section-1", "section-2"],
        "start_time": "2025-09-19T21:30:00Z"
    }
]

# Example optimization request status
OPTIMIZATION_REQUEST_EXAMPLE = {
    "request_id": "uuid-here",
    "status": "processing",
    "progress_percentage": 65,
    "estimated_completion": "2025-09-19T22:18:00Z",
    "trains_processed": 85,
    "total_trains": 130
}