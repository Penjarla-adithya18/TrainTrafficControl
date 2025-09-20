import asyncio
import logging
from typing import List, Dict, Any
from datetime import datetime, timedelta
import json
import statistics
from app.models import TrainModel, DisruptionModel, PredictionModel, Priority

class DisruptionHandler:
    """
    AI-powered real-time disruption detection and handling system
    """
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.active_disruptions = {}
        self.prediction_models = {}
        
    async def detect_disruptions(self, trains: List[TrainModel]) -> List[DisruptionModel]:
        """
        Detect potential disruptions using AI algorithms
        """
        disruptions = []
        
        # Analyze delay patterns
        delay_disruptions = await self._detect_delay_patterns(trains)
        disruptions.extend(delay_disruptions)
        
        # Analyze location clustering
        location_disruptions = await self._detect_location_clusters(trains)
        disruptions.extend(location_disruptions)
        
        # Predict future disruptions
        predicted_disruptions = await self._predict_future_disruptions(trains)
        disruptions.extend(predicted_disruptions)
        
        return disruptions
    
    async def _detect_delay_patterns(self, trains: List[TrainModel]) -> List[DisruptionModel]:
        """Detect disruptions based on delay patterns"""
        disruptions = []
        
        # Group trains by route/section
        route_delays = {}
        for train in trains:
            route_key = f"{train.origin}-{train.destination}"
            if route_key not in route_delays:
                route_delays[route_key] = []
            route_delays[route_key].append(train.delay_minutes)
        
        # Detect abnormal delay patterns
        for route, delays in route_delays.items():
            if len(delays) >= 3:  # Need at least 3 trains for pattern detection
                avg_delay = statistics.mean(delays)
                if avg_delay > 15:  # Average delay > 15 minutes indicates disruption
                    disruption = DisruptionModel(
                        disruption_id=f"delay-pattern-{route}-{datetime.now().strftime('%Y%m%d%H%M')}",
                        disruption_type="technical",  # Default type
                        affected_sections=[route],
                        severity=self._calculate_severity(avg_delay),
                        start_time=datetime.now() - timedelta(minutes=int(avg_delay)),
                        description=f"High delay pattern detected on route {route}. Average delay: {avg_delay:.1f} minutes",
                        impact_radius_km=25.0
                    )
                    disruptions.append(disruption)
        
        return disruptions
    
    async def _detect_location_clusters(self, trains: List[TrainModel]) -> List[DisruptionModel]:
        """Detect disruptions based on train location clustering"""
        disruptions = []
        
        # Group trains by current location
        location_groups = {}
        for train in trains:
            if train.current_location and train.delay_minutes > 5:
                if train.current_location not in location_groups:
                    location_groups[train.current_location] = []
                location_groups[train.current_location].append(train)
        
        # Detect clusters of delayed trains
        for location, delayed_trains in location_groups.items():
            if len(delayed_trains) >= 2:  # 2 or more delayed trains at same location
                avg_delay = statistics.mean([t.delay_minutes for t in delayed_trains])
                
                disruption = DisruptionModel(
                    disruption_id=f"location-cluster-{location}-{datetime.now().strftime('%Y%m%d%H%M')}",
                    disruption_type="signal_failure",  # Likely cause for location clustering
                    affected_sections=[location],
                    affected_trains=[t.train_id for t in delayed_trains],
                    severity=self._calculate_severity(avg_delay),
                    start_time=datetime.now() - timedelta(minutes=int(avg_delay)),
                    description=f"Multiple delayed trains detected at {location}. {len(delayed_trains)} trains affected",
                    impact_radius_km=15.0
                )
                disruptions.append(disruption)
        
        return disruptions
    
    async def _predict_future_disruptions(self, trains: List[TrainModel]) -> List[DisruptionModel]:
        """Predict future disruptions using ML algorithms"""
        disruptions = []
        
        # Simple prediction based on current trends
        high_risk_trains = [t for t in trains if t.delay_minutes > 20 and t.priority == Priority.HIGH]
        
        for train in high_risk_trains:
            # Predict if delay will worsen
            risk_score = self._calculate_risk_score(train)
            
            if risk_score > 0.7:  # High risk threshold
                disruption = DisruptionModel(
                    disruption_id=f"predicted-{train.train_id}-{datetime.now().strftime('%Y%m%d%H%M')}",
                    disruption_type="technical",
                    affected_sections=[train.current_location or "unknown"],
                    affected_trains=[train.train_id],
                    severity=Priority.HIGH if risk_score > 0.9 else Priority.MEDIUM,
                    start_time=datetime.now(),
                    estimated_end_time=datetime.now() + timedelta(hours=2),
                    description=f"Predicted disruption for {train.train_name}. Risk score: {risk_score:.2f}",
                    impact_radius_km=20.0
                )
                disruptions.append(disruption)
        
        return disruptions
    
    def _calculate_severity(self, avg_delay: float) -> Priority:
        """Calculate disruption severity based on average delay"""
        if avg_delay > 60:
            return Priority.CRITICAL
        elif avg_delay > 30:
            return Priority.HIGH
        elif avg_delay > 15:
            return Priority.MEDIUM
        else:
            return Priority.LOW
    
    def _calculate_risk_score(self, train: TrainModel) -> float:
        """Calculate risk score for future disruption prediction"""
        risk_score = 0.0
        
        # Delay factor (higher delay = higher risk)
        risk_score += min(train.delay_minutes / 60.0, 0.5)  # Max 0.5 from delay
        
        # Priority factor (high priority trains are monitored more closely)
        if train.priority == Priority.HIGH:
            risk_score += 0.2
        elif train.priority == Priority.CRITICAL:
            risk_score += 0.3
        
        # Time of day factor (peak hours have higher risk)
        current_hour = datetime.now().hour
        if 7 <= current_hour <= 9 or 17 <= current_hour <= 19:  # Peak hours
            risk_score += 0.2
        
        return min(risk_score, 1.0)
    
    async def handle_disruption(self, disruption: DisruptionModel) -> Dict[str, Any]:
        """
        Handle a detected disruption with AI-powered response
        """
        self.logger.info(f"Handling disruption: {disruption.disruption_id}")
        
        response = {
            "disruption_id": disruption.disruption_id,
            "response_actions": [],
            "estimated_impact": {},
            "recommended_alternatives": []
        }
        
        # Determine response actions based on disruption type and severity
        actions = await self._determine_response_actions(disruption)
        response["response_actions"] = actions
        
        # Calculate estimated impact
        impact = await self._calculate_disruption_impact(disruption)
        response["estimated_impact"] = impact
        
        # Generate alternative solutions
        alternatives = await self._generate_alternatives(disruption)
        response["recommended_alternatives"] = alternatives
        
        # Store active disruption
        self.active_disruptions[disruption.disruption_id] = {
            "disruption": disruption,
            "response": response,
            "timestamp": datetime.now()
        }
        
        return response
    
    async def _determine_response_actions(self, disruption: DisruptionModel) -> List[str]:
        """Determine appropriate response actions for disruption"""
        actions = []
        
        if disruption.severity == Priority.CRITICAL:
            actions.extend([
                "Immediately notify control center",
                "Activate emergency protocols",
                "Reroute all affected trains",
                "Deploy maintenance teams"
            ])
        elif disruption.severity == Priority.HIGH:
            actions.extend([
                "Notify relevant authorities",
                "Implement speed restrictions",
                "Consider train rerouting",
                "Monitor situation closely"
            ])
        else:
            actions.extend([
                "Monitor train progress",
                "Adjust schedules if needed",
                "Inform passengers of delays"
            ])
        
        # Type-specific actions
        if disruption.disruption_type == "signal_failure":
            actions.append("Dispatch signal maintenance team")
        elif disruption.disruption_type == "weather":
            actions.append("Implement weather-appropriate speed limits")
        elif disruption.disruption_type == "track_obstruction":
            actions.append("Deploy track clearing equipment")
        
        return actions
    
    async def _calculate_disruption_impact(self, disruption: DisruptionModel) -> Dict[str, Any]:
        """Calculate estimated impact of disruption"""
        impact = {
            "affected_trains_count": len(disruption.affected_trains),
            "estimated_delay_minutes": 0,
            "affected_passengers": 0,
            "economic_impact_usd": 0
        }
        
        # Estimate delay based on severity
        severity_delays = {
            Priority.LOW: 10,
            Priority.MEDIUM: 25,
            Priority.HIGH: 45,
            Priority.CRITICAL: 90
        }
        impact["estimated_delay_minutes"] = severity_delays.get(disruption.severity, 15)
        
        # Estimate affected passengers (simplified calculation)
        impact["affected_passengers"] = len(disruption.affected_trains) * 200  # Avg 200 passengers per train
        
        # Estimate economic impact
        cost_per_delay_minute = 50  # USD per minute of delay per train
        impact["economic_impact_usd"] = (
            impact["estimated_delay_minutes"] * 
            len(disruption.affected_trains) * 
            cost_per_delay_minute
        )
        
        return impact
    
    async def _generate_alternatives(self, disruption: DisruptionModel) -> List[str]:
        """Generate alternative solutions for disruption"""
        alternatives = []
        
        if len(disruption.affected_sections) > 0:
            alternatives.append(f"Reroute trains via alternative sections")
            alternatives.append(f"Implement single-line working on parallel tracks")
        
        if disruption.severity in [Priority.HIGH, Priority.CRITICAL]:
            alternatives.append("Consider bus substitution for affected routes")
            alternatives.append("Implement temporary timetable adjustments")
        
        alternatives.append("Coordinate with nearby stations for passenger assistance")
        alternatives.append("Activate real-time passenger information systems")
        
        return alternatives
    
    async def get_active_disruptions(self) -> List[Dict[str, Any]]:
        """Get all currently active disruptions"""
        active = []
        current_time = datetime.now()
        
        for disruption_id, data in self.active_disruptions.items():
            # Remove old disruptions (older than 4 hours)
            if (current_time - data["timestamp"]).total_seconds() > 14400:
                continue
            
            active.append({
                "disruption": data["disruption"],
                "response": data["response"],
                "age_minutes": int((current_time - data["timestamp"]).total_seconds() / 60)
            })
        
        return active
    
    async def resolve_disruption(self, disruption_id: str) -> bool:
        """Mark a disruption as resolved"""
        if disruption_id in self.active_disruptions:
            del self.active_disruptions[disruption_id]
            self.logger.info(f"Disruption {disruption_id} marked as resolved")
            return True
        return False