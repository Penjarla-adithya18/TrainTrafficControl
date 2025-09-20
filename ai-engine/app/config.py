import os
from typing import Optional

class Settings:
    # Database
    database_url: str = os.getenv("DATABASE_URL", "postgresql://railway_user:railway_pass@localhost:5432/railways_ai_db")
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379")
    
    # Security
    secret_key: str = os.getenv("SECRET_KEY", "your-secret-key-here")
    algorithm: str = os.getenv("ALGORITHM", "HS256")
    access_token_expire_minutes: int = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
    
    # Optimization Engine
    max_trains_per_section: int = int(os.getenv("MAX_TRAINS_PER_SECTION", "10"))
    optimization_interval_seconds: int = int(os.getenv("OPTIMIZATION_INTERVAL_SECONDS", "30"))
    disruption_threshold_minutes: int = int(os.getenv("DISRUPTION_THRESHOLD_MINUTES", "5"))
    precedence_buffer_minutes: int = int(os.getenv("PRECEDENCE_BUFFER_MINUTES", "2"))
    
    # AI Model Settings
    model_update_interval_hours: int = int(os.getenv("MODEL_UPDATE_INTERVAL_HOURS", "24"))
    training_data_window_days: int = int(os.getenv("TRAINING_DATA_WINDOW_DAYS", "30"))
    prediction_horizon_hours: int = int(os.getenv("PREDICTION_HORIZON_HOURS", "4"))
    
    # External APIs
    weather_api_key: Optional[str] = os.getenv("WEATHER_API_KEY")
    notification_service_url: str = os.getenv("NOTIFICATION_SERVICE_URL", "http://localhost:3001/api/notifications")
    
    # Logging
    log_level: str = os.getenv("LOG_LEVEL", "INFO")
    log_file: str = os.getenv("LOG_FILE", "logs/ai-engine.log")
    
    # Performance
    max_workers: int = int(os.getenv("MAX_WORKERS", "4"))
    cache_ttl_seconds: int = int(os.getenv("CACHE_TTL_SECONDS", "300"))

settings = Settings()