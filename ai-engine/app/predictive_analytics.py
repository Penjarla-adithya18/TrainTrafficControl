import asyncio
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import json
import statistics
from app.models import TrainModel, PredictionModel, PerformanceMetrics

class PredictiveAnalytics:
    """
    AI-powered predictive analytics for train performance and delays
    """
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.historical_data = {}
        self.prediction_models = {}
        
    async def predict_train_delays(self, trains: List[TrainModel]) -> List[PredictionModel]:
        """
        Predict future delays for trains using AI algorithms
        """
        predictions = []
        
        for train in trains:
            prediction = await self._predict_single_train_delay(train)
            predictions.append(prediction)
        
        return predictions
    
    async def _predict_single_train_delay(self, train: TrainModel) -> PredictionModel:
        """Predict delay for a single train"""
        
        # Feature extraction
        features = self._extract_features(train)
        
        # Simple prediction algorithm (in real implementation, would use ML models)
        predicted_delay = await self._calculate_predicted_delay(train, features)
        probability = self._calculate_prediction_probability(features)
        factors = self._identify_contributing_factors(features)
        
        return PredictionModel(
            train_id=train.train_id,
            predicted_delay=predicted_delay,
            probability=probability,
            factors=factors,
            prediction_horizon=240  # 4 hours
        )
    
    def _extract_features(self, train: TrainModel) -> Dict[str, float]:
        """Extract features for prediction model"""
        current_time = datetime.now()
        
        features = {
            "current_delay": float(train.delay_minutes),
            "scheduled_hour": float(train.scheduled_departure.hour),
            "day_of_week": float(train.scheduled_departure.weekday()),
            "priority_score": self._priority_to_score(train.priority),
            "route_complexity": self._calculate_route_complexity(train),
            "time_to_departure": float((train.scheduled_departure - current_time).total_seconds() / 3600),
            "passenger_load": float(train.passenger_count or 100) / 500.0,  # Normalized
            "historical_performance": self._get_historical_performance(train)
        }
        
        return features
    
    def _priority_to_score(self, priority) -> float:
        """Convert priority to numerical score"""
        priority_scores = {
            "low": 0.25,
            "medium": 0.5,
            "high": 0.75,
            "critical": 1.0
        }
        return priority_scores.get(priority.value, 0.5)
    
    def _calculate_route_complexity(self, train: TrainModel) -> float:
        """Calculate route complexity score"""
        # Simplified calculation based on route characteristics
        origin_complexity = len(train.origin) / 20.0  # Longer names = busier stations
        destination_complexity = len(train.destination) / 20.0
        return min((origin_complexity + destination_complexity) / 2.0, 1.0)
    
    def _get_historical_performance(self, train: TrainModel) -> float:
        """Get historical performance score for this train/route"""
        # Simplified - would query actual historical data
        route_key = f"{train.origin}-{train.destination}"
        if route_key in self.historical_data:
            return self.historical_data[route_key].get("avg_punctuality", 0.8)
        return 0.8  # Default score
    
    async def _calculate_predicted_delay(self, train: TrainModel, features: Dict[str, float]) -> int:
        """Calculate predicted delay using feature weights"""
        
        # Simple weighted model (in practice, would use trained ML model)
        weights = {
            "current_delay": 0.4,
            "scheduled_hour": 0.15,
            "day_of_week": 0.1,
            "priority_score": -0.1,  # Higher priority = less delay
            "route_complexity": 0.2,
            "time_to_departure": -0.05,
            "passenger_load": 0.05,
            "historical_performance": -0.15
        }
        
        base_prediction = sum(features[key] * weight for key, weight in weights.items())
        
        # Apply scaling and bounds
        predicted_delay = max(0, int(base_prediction * 30))  # Scale to minutes
        
        # Add current delay as baseline
        predicted_delay += train.delay_minutes
        
        return min(predicted_delay, 180)  # Cap at 3 hours
    
    def _calculate_prediction_probability(self, features: Dict[str, float]) -> float:
        """Calculate confidence probability for prediction"""
        
        # Higher confidence for:
        # - Trains with consistent historical performance
        # - Non-peak hours
        # - Lower route complexity
        
        confidence = 0.7  # Base confidence
        
        confidence += features["historical_performance"] * 0.2
        confidence -= features["route_complexity"] * 0.1
        
        # Peak hours reduce confidence
        if 7 <= features["scheduled_hour"] <= 9 or 17 <= features["scheduled_hour"] <= 19:
            confidence -= 0.1
        
        return max(0.3, min(0.95, confidence))
    
    def _identify_contributing_factors(self, features: Dict[str, float]) -> Dict[str, float]:
        """Identify and rank contributing factors"""
        factors = {}
        
        if features["current_delay"] > 0:
            factors["Current Delay"] = features["current_delay"] / 60.0  # Normalize
        
        if features["route_complexity"] > 0.6:
            factors["Route Complexity"] = features["route_complexity"]
        
        if 7 <= features["scheduled_hour"] <= 9 or 17 <= features["scheduled_hour"] <= 19:
            factors["Peak Hours"] = 0.8
        
        if features["passenger_load"] > 0.8:
            factors["High Passenger Load"] = features["passenger_load"]
        
        if features["historical_performance"] < 0.7:
            factors["Poor Historical Performance"] = 1.0 - features["historical_performance"]
        
        # Normalize factors
        total_weight = sum(factors.values())
        if total_weight > 0:
            factors = {k: v / total_weight for k, v in factors.items()}
        
        return factors
    
    async def analyze_performance_trends(self, time_period_days: int = 30) -> PerformanceMetrics:
        """Analyze performance trends over specified period"""
        
        end_time = datetime.now()
        start_time = end_time - timedelta(days=time_period_days)
        
        # In real implementation, would query database for historical data
        # For now, generate simulated metrics
        
        metrics = PerformanceMetrics(
            period_start=start_time,
            period_end=end_time,
            total_trains=1500,  # Simulated data
            on_time_percentage=82.5,
            average_delay_minutes=12.3,
            disruptions_handled=45,
            optimization_success_rate=87.2,
            passenger_satisfaction_score=4.1,  # Out of 5
            fuel_savings_percentage=8.5
        )
        
        return metrics
    
    async def generate_performance_insights(self, metrics: PerformanceMetrics) -> List[str]:
        """Generate AI-powered insights from performance metrics"""
        insights = []
        
        # On-time performance insights
        if metrics.on_time_percentage < 80:
            insights.append(
                f"On-time performance at {metrics.on_time_percentage:.1f}% is below target. "
                "Consider reviewing schedule buffers and maintenance windows."
            )
        elif metrics.on_time_percentage > 90:
            insights.append(
                f"Excellent on-time performance at {metrics.on_time_percentage:.1f}%. "
                "Current optimization strategies are working well."
            )
        
        # Delay insights
        if metrics.average_delay_minutes > 15:
            insights.append(
                f"Average delay of {metrics.average_delay_minutes:.1f} minutes is concerning. "
                "Focus on bottleneck identification and capacity optimization."
            )
        
        # Optimization success insights
        if metrics.optimization_success_rate < 85:
            insights.append(
                f"Optimization success rate at {metrics.optimization_success_rate:.1f}% could be improved. "
                "Review AI model parameters and constraint settings."
            )
        
        # Disruption insights
        disruption_rate = metrics.disruptions_handled / metrics.total_trains * 100
        if disruption_rate > 5:
            insights.append(
                f"High disruption rate at {disruption_rate:.1f}% of trains affected. "
                "Investigate infrastructure issues and preventive maintenance."
            )
        
        # Passenger satisfaction insights
        if metrics.passenger_satisfaction_score < 3.5:
            insights.append(
                f"Passenger satisfaction at {metrics.passenger_satisfaction_score:.1f}/5 needs attention. "
                "Focus on communication and delay reduction strategies."
            )
        
        # Fuel efficiency insights
        if metrics.fuel_savings_percentage > 5:
            insights.append(
                f"Good fuel efficiency gains of {metrics.fuel_savings_percentage:.1f}%. "
                "Optimization algorithms are effectively reducing energy consumption."
            )
        
        return insights
    
    async def predict_system_bottlenecks(self, trains: List[TrainModel]) -> List[Dict[str, Any]]:
        """Predict future system bottlenecks"""
        bottlenecks = []
        
        # Analyze train density by time and location
        time_location_density = {}
        
        for train in trains:
            hour = train.scheduled_departure.hour
            location = train.current_location or train.origin
            
            key = f"{hour}:{location}"
            if key not in time_location_density:
                time_location_density[key] = 0
            time_location_density[key] += 1
        
        # Identify high-density periods/locations
        for key, count in time_location_density.items():
            if count >= 5:  # 5 or more trains
                hour, location = key.split(":", 1)
                bottleneck = {
                    "location": location,
                    "time_hour": int(hour),
                    "train_count": count,
                    "severity": "high" if count >= 8 else "medium",
                    "predicted_delay": count * 3,  # Estimate 3 min delay per additional train
                    "recommendation": f"Consider capacity expansion or schedule adjustment for {location} around {hour}:00"
                }
                bottlenecks.append(bottleneck)
        
        return sorted(bottlenecks, key=lambda x: x["train_count"], reverse=True)
    
    def update_historical_data(self, train_id: str, actual_delay: int, predicted_delay: int):
        """Update historical data for model learning"""
        if train_id not in self.historical_data:
            self.historical_data[train_id] = []
        
        self.historical_data[train_id].append({
            "timestamp": datetime.now(),
            "actual_delay": actual_delay,
            "predicted_delay": predicted_delay,
            "accuracy": 1.0 - abs(actual_delay - predicted_delay) / max(actual_delay, 1)
        })
        
        # Keep only recent data (last 100 records)
        if len(self.historical_data[train_id]) > 100:
            self.historical_data[train_id] = self.historical_data[train_id][-100:]