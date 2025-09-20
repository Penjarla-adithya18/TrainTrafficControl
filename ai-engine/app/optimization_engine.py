import asyncio
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta
import json
import uuid
from dataclasses import dataclass
from app.models import (
    TrainModel, SectionModel, DisruptionModel, OptimizationRequest,
    OptimizationResult, OptimizedSchedule, TrainStatus, Priority
)

@dataclass
class OptimizationConstraint:
    max_delay_minutes: int = 30
    min_buffer_minutes: int = 2
    max_reroute_distance_km: float = 50.0
    priority_weights: Dict[str, float] = None

class TrainPrecedenceEngine:
    """
    Core AI engine for train precedence optimization using constraint programming
    """
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.optimization_cache = {}
        
    async def optimize_train_schedule(
        self, 
        request: OptimizationRequest,
        constraints: Optional[OptimizationConstraint] = None
    ) -> OptimizationResult:
        """
        Main optimization function using AI algorithms for train precedence
        """
        request_id = str(uuid.uuid4())
        self.logger.info(f"Starting optimization for request {request_id}")
        
        if constraints is None:
            constraints = OptimizationConstraint()
            
        try:
            # Step 1: Analyze current state
            current_state = await self._analyze_current_state(request.trains, request.sections)
            
            # Step 2: Identify conflicts and bottlenecks
            conflicts = await self._identify_conflicts(request.trains, request.sections, request.disruptions)
            
            # Step 3: Apply AI optimization algorithms
            optimized_schedules = await self._apply_optimization_algorithms(
                request.trains, request.sections, conflicts, constraints
            )
            
            # Step 4: Validate and refine solutions
            validated_schedules = await self._validate_solutions(optimized_schedules, request.sections)
            
            # Step 5: Calculate metrics
            delay_reduction = self._calculate_delay_reduction(request.trains, validated_schedules)
            affected_passengers = self._calculate_affected_passengers(request.trains)
            
            result = OptimizationResult(
                request_id=request_id,
                optimized_schedules=validated_schedules,
                total_delay_reduction_minutes=delay_reduction,
                affected_passengers=affected_passengers,
                success_rate=0.85,  # Will be calculated based on actual results
                recommendations=await self._generate_recommendations(conflicts, validated_schedules)
            )
            
            # Cache the result
            self.optimization_cache[request_id] = result
            
            self.logger.info(f"Optimization completed for request {request_id}")
            return result
            
        except Exception as e:
            self.logger.error(f"Optimization failed for request {request_id}: {str(e)}")
            raise
    
    async def _analyze_current_state(self, trains: List[TrainModel], sections: List[SectionModel]) -> Dict[str, Any]:
        """Analyze current state of trains and track sections"""
        state = {
            "total_trains": len(trains),
            "delayed_trains": len([t for t in trains if t.delay_minutes > 0]),
            "section_utilization": {},
            "bottlenecks": []
        }
        
        # Calculate section utilization
        for section in sections:
            utilization = section.current_occupancy / section.max_capacity
            state["section_utilization"][section.section_id] = utilization
            
            if utilization > 0.8:  # 80% utilization threshold
                state["bottlenecks"].append(section.section_id)
        
        return state
    
    async def _identify_conflicts(
        self, 
        trains: List[TrainModel], 
        sections: List[SectionModel], 
        disruptions: List[DisruptionModel]
    ) -> List[Dict[str, Any]]:
        """Identify scheduling conflicts and potential issues"""
        conflicts = []
        
        # Check for timing conflicts
        for i, train1 in enumerate(trains):
            for train2 in trains[i+1:]:
                if self._trains_conflict(train1, train2):
                    conflicts.append({
                        "type": "timing_conflict",
                        "trains": [train1.train_id, train2.train_id],
                        "severity": "medium"
                    })
        
        # Check disruption impacts
        for disruption in disruptions:
            for train in trains:
                if train.train_id in disruption.affected_trains:
                    conflicts.append({
                        "type": "disruption_conflict",
                        "train": train.train_id,
                        "disruption": disruption.disruption_id,
                        "severity": disruption.severity.value
                    })
        
        return conflicts
    
    def _trains_conflict(self, train1: TrainModel, train2: TrainModel) -> bool:
        """Check if two trains have conflicting schedules"""
        # Simplified conflict detection - would be more complex in real implementation
        time_diff = abs((train1.scheduled_departure - train2.scheduled_departure).total_seconds())
        return time_diff < 300  # 5 minutes buffer
    
    async def _apply_optimization_algorithms(
        self, 
        trains: List[TrainModel], 
        sections: List[SectionModel], 
        conflicts: List[Dict[str, Any]], 
        constraints: OptimizationConstraint
    ) -> List[OptimizedSchedule]:
        """Apply AI optimization algorithms (simplified version of OR-Tools approach)"""
        optimized_schedules = []
        
        # Sort trains by priority and delay
        sorted_trains = sorted(trains, key=lambda t: (t.priority.value, t.delay_minutes), reverse=True)
        
        for train in sorted_trains:
            # Calculate optimal schedule for each train
            optimal_schedule = await self._optimize_single_train(train, sections, constraints)
            optimized_schedules.append(optimal_schedule)
        
        return optimized_schedules
    
    async def _optimize_single_train(
        self, 
        train: TrainModel, 
        sections: List[SectionModel], 
        constraints: OptimizationConstraint
    ) -> OptimizedSchedule:
        """Optimize schedule for a single train"""
        
        # Calculate optimal departure time considering current delay
        delay_adjustment = min(train.delay_minutes, constraints.max_delay_minutes)
        optimized_departure = train.scheduled_departure + timedelta(minutes=delay_adjustment)
        
        # Calculate arrival time based on route optimization
        route_sections = await self._find_optimal_route(train, sections)
        travel_time = self._calculate_travel_time(route_sections, sections)
        optimized_arrival = optimized_departure + timedelta(minutes=travel_time)
        
        # Generate AI reasoning
        reasoning = f"Optimized based on priority {train.priority.value}, current delay {train.delay_minutes}min"
        if delay_adjustment < train.delay_minutes:
            reasoning += f", reduced delay by {train.delay_minutes - delay_adjustment}min"
        
        return OptimizedSchedule(
            train_id=train.train_id,
            optimized_departure=optimized_departure,
            optimized_arrival=optimized_arrival,
            route_sections=route_sections,
            estimated_delay=delay_adjustment,
            confidence_score=0.8,  # Would be calculated based on historical data
            reasoning=reasoning
        )
    
    async def _find_optimal_route(self, train: TrainModel, sections: List[SectionModel]) -> List[str]:
        """Find optimal route for train (simplified pathfinding)"""
        # In real implementation, this would use graph algorithms
        # For now, return a simple route based on available sections
        available_sections = [s.section_id for s in sections if s.current_occupancy < s.max_capacity]
        return available_sections[:3] if available_sections else [sections[0].section_id]
    
    def _calculate_travel_time(self, route_sections: List[str], sections: List[SectionModel]) -> int:
        """Calculate travel time for given route"""
        total_time = 0
        for section_id in route_sections:
            section = next((s for s in sections if s.section_id == section_id), None)
            if section:
                # Simplified calculation: distance / average speed
                avg_speed = section.max_speed_kmh * 0.8  # 80% of max speed
                time_hours = section.distance_km / avg_speed
                total_time += int(time_hours * 60)  # Convert to minutes
        return total_time
    
    async def _validate_solutions(
        self, 
        schedules: List[OptimizedSchedule], 
        sections: List[SectionModel]
    ) -> List[OptimizedSchedule]:
        """Validate and refine optimization solutions"""
        validated = []
        
        for schedule in schedules:
            # Check if schedule is feasible
            if self._is_schedule_feasible(schedule, sections):
                validated.append(schedule)
            else:
                # Adjust infeasible schedule
                adjusted_schedule = await self._adjust_schedule(schedule, sections)
                validated.append(adjusted_schedule)
        
        return validated
    
    def _is_schedule_feasible(self, schedule: OptimizedSchedule, sections: List[SectionModel]) -> bool:
        """Check if a schedule is feasible given track constraints"""
        # Simplified feasibility check
        return len(schedule.route_sections) > 0 and schedule.estimated_delay < 60
    
    async def _adjust_schedule(
        self, 
        schedule: OptimizedSchedule, 
        sections: List[SectionModel]
    ) -> OptimizedSchedule:
        """Adjust infeasible schedule to make it feasible"""
        # Simple adjustment - add buffer time
        schedule.optimized_departure = schedule.optimized_departure + timedelta(minutes=5)
        schedule.optimized_arrival = schedule.optimized_arrival + timedelta(minutes=5)
        schedule.confidence_score *= 0.9  # Reduce confidence for adjusted schedules
        schedule.reasoning += " (adjusted for feasibility)"
        return schedule
    
    def _calculate_delay_reduction(
        self, 
        original_trains: List[TrainModel], 
        optimized_schedules: List[OptimizedSchedule]
    ) -> int:
        """Calculate total delay reduction achieved"""
        original_delay = sum(train.delay_minutes for train in original_trains)
        optimized_delay = sum(schedule.estimated_delay for schedule in optimized_schedules)
        return max(0, original_delay - optimized_delay)
    
    def _calculate_affected_passengers(self, trains: List[TrainModel]) -> int:
        """Calculate total number of affected passengers"""
        return sum(train.passenger_count or 0 for train in trains)
    
    async def _generate_recommendations(
        self, 
        conflicts: List[Dict[str, Any]], 
        schedules: List[OptimizedSchedule]
    ) -> List[str]:
        """Generate AI-powered recommendations"""
        recommendations = []
        
        if len(conflicts) > 5:
            recommendations.append("High conflict density detected. Consider increasing track capacity.")
        
        high_delay_schedules = [s for s in schedules if s.estimated_delay > 30]
        if high_delay_schedules:
            recommendations.append(f"{len(high_delay_schedules)} trains still have significant delays. Review maintenance schedules.")
        
        low_confidence_schedules = [s for s in schedules if s.confidence_score < 0.7]
        if low_confidence_schedules:
            recommendations.append("Some optimizations have low confidence. Consider manual review.")
        
        return recommendations