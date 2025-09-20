from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime
from enum import Enum

class TrainStatus(str, Enum):
    ON_TIME = "on_time"
    DELAYED = "delayed"
    CANCELLED = "cancelled"
    DIVERTED = "diverted"

class DisruptionType(str, Enum):
    WEATHER = "weather"
    TECHNICAL = "technical"
    ACCIDENT = "accident"
    MAINTENANCE = "maintenance"
    SIGNAL_FAILURE = "signal_failure"
    TRACK_OBSTRUCTION = "track_obstruction"

class Priority(str, Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"
    CRITICAL = "critical"

class TrainModel(BaseModel):
    train_id: str = Field(..., description="Unique train identifier")
    train_number: str = Field(..., description="Official train number")
    train_name: str = Field(..., description="Train name")
    origin: str = Field(..., description="Origin station")
    destination: str = Field(..., description="Destination station")
    scheduled_departure: datetime = Field(..., description="Scheduled departure time")
    scheduled_arrival: datetime = Field(..., description="Scheduled arrival time")
    current_status: TrainStatus = Field(default=TrainStatus.ON_TIME)
    current_location: Optional[str] = Field(None, description="Current location/station")
    delay_minutes: int = Field(default=0, description="Current delay in minutes")
    priority: Priority = Field(default=Priority.MEDIUM)
    passenger_count: Optional[int] = Field(None, description="Number of passengers")
    
class SectionModel(BaseModel):
    section_id: str = Field(..., description="Unique section identifier")
    start_station: str = Field(..., description="Section start station")
    end_station: str = Field(..., description="Section end station")
    distance_km: float = Field(..., description="Distance in kilometers")
    max_speed_kmh: int = Field(..., description="Maximum allowed speed")
    current_occupancy: int = Field(default=0, description="Current trains in section")
    max_capacity: int = Field(..., description="Maximum trains allowed")
    is_single_line: bool = Field(default=False, description="Single or double line")
    maintenance_window: Optional[Dict[str, Any]] = Field(None)

class DisruptionModel(BaseModel):
    disruption_id: str = Field(..., description="Unique disruption identifier")
    disruption_type: DisruptionType = Field(..., description="Type of disruption")
    affected_sections: List[str] = Field(..., description="List of affected section IDs")
    affected_trains: List[str] = Field(default_factory=list, description="List of affected train IDs")
    severity: Priority = Field(..., description="Disruption severity")
    start_time: datetime = Field(..., description="Disruption start time")
    estimated_end_time: Optional[datetime] = Field(None, description="Estimated resolution time")
    description: str = Field(..., description="Disruption description")
    impact_radius_km: float = Field(default=10.0, description="Impact radius in kilometers")

class OptimizationRequest(BaseModel):
    trains: List[TrainModel] = Field(..., description="List of trains to optimize")
    sections: List[SectionModel] = Field(..., description="List of track sections")
    disruptions: List[DisruptionModel] = Field(default_factory=list, description="Active disruptions")
    optimization_horizon_hours: int = Field(default=4, description="Optimization time window")
    constraints: Optional[Dict[str, Any]] = Field(None, description="Additional constraints")

class OptimizedSchedule(BaseModel):
    train_id: str = Field(..., description="Train identifier")
    optimized_departure: datetime = Field(..., description="Optimized departure time")
    optimized_arrival: datetime = Field(..., description="Optimized arrival time")
    route_sections: List[str] = Field(..., description="Optimized route sections")
    estimated_delay: int = Field(..., description="Estimated delay after optimization")
    confidence_score: float = Field(..., description="Optimization confidence (0-1)")
    reasoning: str = Field(..., description="AI reasoning for the optimization")

class OptimizationResult(BaseModel):
    request_id: str = Field(..., description="Unique request identifier")
    optimized_schedules: List[OptimizedSchedule] = Field(..., description="Optimized train schedules")
    total_delay_reduction_minutes: int = Field(..., description="Total delay reduction achieved")
    affected_passengers: int = Field(..., description="Number of affected passengers")
    optimization_timestamp: datetime = Field(default_factory=datetime.now)
    success_rate: float = Field(..., description="Optimization success rate (0-1)")
    recommendations: List[str] = Field(default_factory=list, description="Additional recommendations")

class PredictionModel(BaseModel):
    train_id: str = Field(..., description="Train identifier")
    predicted_delay: int = Field(..., description="Predicted delay in minutes")
    probability: float = Field(..., description="Prediction probability (0-1)")
    factors: Dict[str, float] = Field(..., description="Contributing factors with weights")
    prediction_horizon: int = Field(..., description="Prediction horizon in minutes")

class PerformanceMetrics(BaseModel):
    period_start: datetime = Field(..., description="Metrics period start")
    period_end: datetime = Field(..., description="Metrics period end")
    total_trains: int = Field(..., description="Total trains in period")
    on_time_percentage: float = Field(..., description="On-time performance percentage")
    average_delay_minutes: float = Field(..., description="Average delay in minutes")
    disruptions_handled: int = Field(..., description="Number of disruptions handled")
    optimization_success_rate: float = Field(..., description="Optimization success rate")
    passenger_satisfaction_score: float = Field(..., description="Estimated passenger satisfaction")
    fuel_savings_percentage: float = Field(default=0.0, description="Fuel savings achieved")

class RealtimeUpdate(BaseModel):
    update_id: str = Field(..., description="Unique update identifier")
    timestamp: datetime = Field(default_factory=datetime.now)
    update_type: str = Field(..., description="Type of update")
    train_id: Optional[str] = Field(None, description="Related train ID")
    section_id: Optional[str] = Field(None, description="Related section ID")
    data: Dict[str, Any] = Field(..., description="Update data")
    priority: Priority = Field(default=Priority.MEDIUM)