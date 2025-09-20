from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Any, Optional
import asyncio
import logging
from datetime import datetime, timedelta
import uvicorn

from app.models import (
    TrainModel, SectionModel, DisruptionModel, OptimizationRequest,
    OptimizationResult, PredictionModel, PerformanceMetrics, RealtimeUpdate
)
from app.optimization_engine import TrainPrecedenceEngine
from app.disruption_handler import DisruptionHandler
from app.predictive_analytics import PredictiveAnalytics
from app.config import settings

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.log_level),
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler(settings.log_file),
        logging.StreamHandler()
    ]
)

app = FastAPI(
    title="Railways AI Optimization Engine",
    description="AI-powered train traffic optimization and disruption handling system",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize AI engines
optimization_engine = TrainPrecedenceEngine()
disruption_handler = DisruptionHandler()
predictive_analytics = PredictiveAnalytics()

logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    """Initialize the AI engine on startup"""
    logger.info("Railways AI Engine starting up...")
    
    # Initialize background tasks
    asyncio.create_task(background_optimization_loop())
    asyncio.create_task(background_disruption_monitoring())
    
    logger.info("Railways AI Engine startup complete")

@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    logger.info("Railways AI Engine shutting down...")

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "Railways AI Optimization Engine",
        "status": "operational",
        "timestamp": datetime.now(),
        "version": "1.0.0"
    }

@app.get("/health")
async def health_check():
    """Detailed health check"""
    return {
        "status": "healthy",
        "timestamp": datetime.now(),
        "components": {
            "optimization_engine": "operational",
            "disruption_handler": "operational",
            "predictive_analytics": "operational"
        },
        "uptime_seconds": 0  # Would track actual uptime
    }

@app.post("/api/optimize", response_model=OptimizationResult)
async def optimize_trains(request: OptimizationRequest):
    """
    Optimize train schedules using AI algorithms
    """
    try:
        logger.info(f"Received optimization request for {len(request.trains)} trains")
        
        result = await optimization_engine.optimize_train_schedule(request)
        
        logger.info(f"Optimization completed. Delay reduction: {result.total_delay_reduction_minutes} minutes")
        return result
        
    except Exception as e:
        logger.error(f"Optimization failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Optimization failed: {str(e)}")

@app.post("/api/detect-disruptions", response_model=List[DisruptionModel])
async def detect_disruptions(trains: List[TrainModel]):
    """
    Detect potential disruptions using AI analysis
    """
    try:
        logger.info(f"Analyzing {len(trains)} trains for disruptions")
        
        disruptions = await disruption_handler.detect_disruptions(trains)
        
        logger.info(f"Detected {len(disruptions)} potential disruptions")
        return disruptions
        
    except Exception as e:
        logger.error(f"Disruption detection failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Disruption detection failed: {str(e)}")

@app.post("/api/handle-disruption")
async def handle_disruption(disruption: DisruptionModel):
    """
    Handle a specific disruption with AI-powered response
    """
    try:
        logger.info(f"Handling disruption: {disruption.disruption_id}")
        
        response = await disruption_handler.handle_disruption(disruption)
        
        logger.info(f"Disruption handling complete for: {disruption.disruption_id}")
        return response
        
    except Exception as e:
        logger.error(f"Disruption handling failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Disruption handling failed: {str(e)}")

@app.get("/api/active-disruptions")
async def get_active_disruptions():
    """
    Get all currently active disruptions
    """
    try:
        active_disruptions = await disruption_handler.get_active_disruptions()
        return active_disruptions
        
    except Exception as e:
        logger.error(f"Failed to get active disruptions: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get active disruptions: {str(e)}")

@app.post("/api/predict-delays", response_model=List[PredictionModel])
async def predict_delays(trains: List[TrainModel]):
    """
    Predict future delays for trains using AI
    """
    try:
        logger.info(f"Predicting delays for {len(trains)} trains")
        
        predictions = await predictive_analytics.predict_train_delays(trains)
        
        logger.info(f"Generated {len(predictions)} delay predictions")
        return predictions
        
    except Exception as e:
        logger.error(f"Delay prediction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Delay prediction failed: {str(e)}")

@app.get("/api/performance-metrics", response_model=PerformanceMetrics)
async def get_performance_metrics(days: int = 30):
    """
    Get performance metrics and analytics
    """
    try:
        logger.info(f"Calculating performance metrics for {days} days")
        
        metrics = await predictive_analytics.analyze_performance_trends(days)
        
        return metrics
        
    except Exception as e:
        logger.error(f"Performance metrics calculation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Performance metrics failed: {str(e)}")

@app.get("/api/performance-insights")
async def get_performance_insights(days: int = 30):
    """
    Get AI-generated performance insights
    """
    try:
        metrics = await predictive_analytics.analyze_performance_trends(days)
        insights = await predictive_analytics.generate_performance_insights(metrics)
        
        return {
            "insights": insights,
            "metrics": metrics,
            "generated_at": datetime.now()
        }
        
    except Exception as e:
        logger.error(f"Performance insights generation failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Performance insights failed: {str(e)}")

@app.post("/api/predict-bottlenecks")
async def predict_bottlenecks(trains: List[TrainModel]):
    """
    Predict future system bottlenecks
    """
    try:
        bottlenecks = await predictive_analytics.predict_system_bottlenecks(trains)
        
        return {
            "bottlenecks": bottlenecks,
            "prediction_time": datetime.now(),
            "total_bottlenecks": len(bottlenecks)
        }
        
    except Exception as e:
        logger.error(f"Bottleneck prediction failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Bottleneck prediction failed: {str(e)}")

@app.post("/api/resolve-disruption/{disruption_id}")
async def resolve_disruption(disruption_id: str):
    """
    Mark a disruption as resolved
    """
    try:
        success = await disruption_handler.resolve_disruption(disruption_id)
        
        if success:
            return {"message": f"Disruption {disruption_id} resolved successfully"}
        else:
            raise HTTPException(status_code=404, detail="Disruption not found")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to resolve disruption: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to resolve disruption: {str(e)}")

@app.get("/api/system-status")
async def get_system_status():
    """
    Get overall system status and statistics
    """
    try:
        active_disruptions = await disruption_handler.get_active_disruptions()
        
        status = {
            "timestamp": datetime.now(),
            "system_health": "operational",
            "active_disruptions_count": len(active_disruptions),
            "ai_engines": {
                "optimization_engine": "online",
                "disruption_handler": "online",
                "predictive_analytics": "online"
            },
            "performance": {
                "optimization_requests_processed": 0,  # Would track actual metrics
                "disruptions_detected": len(active_disruptions),
                "predictions_generated": 0
            }
        }
        
        return status
        
    except Exception as e:
        logger.error(f"Failed to get system status: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get system status: {str(e)}")

# Background Tasks

async def background_optimization_loop():
    """
    Background task for continuous optimization monitoring
    """
    logger.info("Starting background optimization loop")
    
    while True:
        try:
            await asyncio.sleep(settings.optimization_interval_seconds)
            
            # In real implementation, would fetch current train data and run optimization
            logger.debug("Background optimization cycle completed")
            
        except Exception as e:
            logger.error(f"Background optimization error: {str(e)}")
            await asyncio.sleep(60)  # Wait before retrying

async def background_disruption_monitoring():
    """
    Background task for continuous disruption monitoring
    """
    logger.info("Starting background disruption monitoring")
    
    while True:
        try:
            await asyncio.sleep(30)  # Check every 30 seconds
            
            # In real implementation, would fetch real-time train data
            logger.debug("Background disruption monitoring cycle completed")
            
        except Exception as e:
            logger.error(f"Background disruption monitoring error: {str(e)}")
            await asyncio.sleep(60)  # Wait before retrying

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level=settings.log_level.lower()
    )