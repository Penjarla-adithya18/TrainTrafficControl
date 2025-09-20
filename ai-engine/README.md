# Railways AI Engine

## Overview
AI-powered optimization engine for Indian Railways train traffic management system. Provides intelligent train precedence optimization, real-time disruption handling, and predictive analytics.

## Features

### 🚄 Train Precedence Optimization
- AI-driven schedule optimization using constraint programming
- Multi-objective optimization (minimize delays, maximize throughput)
- Real-time route optimization and conflict resolution
- Priority-based train scheduling

### 🚨 Real-time Disruption Handling
- Automatic disruption detection using pattern analysis
- AI-powered disruption response and mitigation
- Impact assessment and alternative route generation
- Predictive disruption forecasting

### 📊 Predictive Analytics
- Delay prediction using machine learning algorithms
- Performance trend analysis and insights
- Bottleneck identification and capacity planning
- Historical performance tracking

### 🎯 Performance Monitoring
- Real-time system health monitoring
- KPI tracking and reporting
- Passenger impact assessment
- Economic impact analysis

## Quick Start

### Prerequisites
- Python 3.8 or higher
- pip package manager

### Installation & Setup

1. **Navigate to AI Engine directory:**
   ```bash
   cd ai-engine
   ```

2. **Run the startup script:**
   ```bash
   python start.py
   ```
   
   The script will:
   - Check Python version
   - Install dependencies
   - Create necessary directories
   - Start the FastAPI server

3. **Access the API:**
   - **API Server:** http://localhost:8000
   - **Interactive Docs:** http://localhost:8000/docs
   - **ReDoc Documentation:** http://localhost:8000/redoc

### Manual Installation

If you prefer manual setup:

```bash
# Install dependencies
pip install -r requirements.txt

# Create environment file
cp .env.example .env

# Create logs directory
mkdir logs

# Start server
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

## API Endpoints

### Core Optimization
- `POST /api/optimize` - Optimize train schedules
- `POST /api/detect-disruptions` - Detect potential disruptions
- `POST /api/handle-disruption` - Handle specific disruption
- `POST /api/predict-delays` - Predict future delays

### Analytics & Monitoring
- `GET /api/performance-metrics` - Get performance metrics
- `GET /api/performance-insights` - Get AI insights
- `POST /api/predict-bottlenecks` - Predict system bottlenecks
- `GET /api/system-status` - Get system health status

### Disruption Management
- `GET /api/active-disruptions` - Get active disruptions
- `POST /api/resolve-disruption/{id}` - Resolve disruption

### Health & Status
- `GET /` - Basic health check
- `GET /health` - Detailed health check

## Configuration

Configure the system by editing `.env` file:

```env
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/railways_ai_db
REDIS_URL=redis://localhost:6379

# AI Engine Settings
MAX_TRAINS_PER_SECTION=10
OPTIMIZATION_INTERVAL_SECONDS=30
DISRUPTION_THRESHOLD_MINUTES=5

# Security
SECRET_KEY=your-secret-key-here
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Logging
LOG_LEVEL=INFO
LOG_FILE=logs/ai-engine.log
```

## Architecture

### Core Components

1. **TrainPrecedenceEngine** (`optimization_engine.py`)
   - Main optimization algorithms
   - Constraint programming for scheduling
   - Conflict resolution and route optimization

2. **DisruptionHandler** (`disruption_handler.py`)
   - Real-time disruption detection
   - Pattern analysis and anomaly detection
   - Response generation and impact assessment

3. **PredictiveAnalytics** (`predictive_analytics.py`)
   - Delay prediction models
   - Performance trend analysis
   - Bottleneck identification

4. **FastAPI Application** (`main.py`)
   - REST API endpoints
   - Background monitoring tasks
   - Request/response handling

### Data Models

All data models are defined in `app/models.py`:
- `TrainModel` - Train information and status
- `DisruptionModel` - Disruption details and impact
- `OptimizationRequest/Result` - Optimization input/output
- `PredictionModel` - Delay predictions
- `PerformanceMetrics` - System performance data

## AI Algorithms

### Optimization Engine
- **Constraint Programming:** Multi-objective optimization with configurable constraints
- **Priority Weighting:** Dynamic priority assignment based on train type and passenger load
- **Route Optimization:** Real-time pathfinding with capacity considerations
- **Conflict Resolution:** Automated resolution of scheduling conflicts

### Disruption Detection
- **Pattern Analysis:** Statistical analysis of delay patterns and anomalies
- **Location Clustering:** Detection of geographically clustered disruptions
- **Predictive Modeling:** Forecasting future disruptions based on trends
- **Risk Assessment:** Calculating disruption probability and impact

### Predictive Analytics
- **Delay Prediction:** Multi-factor delay prediction using historical data
- **Performance Forecasting:** Trend analysis and future performance projection
- **Bottleneck Identification:** Capacity analysis and congestion prediction
- **Impact Assessment:** Economic and passenger impact calculation

## Integration

The AI Engine integrates with other system components:

### Backend API (Node.js/Express)
- Authentication and user management
- Data persistence and caching
- Real-time notifications

### Frontend Dashboard (React)
- Visualization of optimization results
- Real-time disruption alerts
- Performance analytics display

### Database Systems
- PostgreSQL for persistent data storage
- Redis for caching and real-time data
- Historical data for ML model training

## Monitoring & Logging

### Logging
- Structured logging with configurable levels
- File and console output
- Request/response tracking
- Error reporting and debugging

### Health Monitoring
- System health endpoints
- Component status tracking
- Performance metrics collection
- Background task monitoring

## Development

### Adding New Features

1. **New AI Algorithm:**
   - Add algorithm implementation to appropriate engine file
   - Update data models if needed
   - Add API endpoint in `main.py`
   - Update documentation

2. **New API Endpoint:**
   - Add endpoint function in `main.py`
   - Define request/response models
   - Add error handling
   - Update API documentation

3. **New Data Model:**
   - Add model to `app/models.py`
   - Update related algorithms
   - Test serialization/deserialization

### Testing

Run tests (when available):
```bash
pytest tests/
```

### Code Quality

Ensure code quality:
```bash
# Format code
black app/ main.py

# Check types
mypy app/ main.py

# Lint code
flake8 app/ main.py
```

## Performance Optimization

### Caching Strategy
- Redis caching for frequent requests
- In-memory caching for optimization results
- Background cache warming

### Background Processing
- Asynchronous optimization processing
- Background monitoring tasks
- Queue-based processing for heavy workloads

### Scalability
- Horizontal scaling with multiple instances
- Load balancing for high availability
- Database connection pooling

## Troubleshooting

### Common Issues

1. **Port 8000 already in use:**
   ```bash
   # Change port in start.py or use environment variable
   export PORT=8001
   python start.py
   ```

2. **Import errors:**
   ```bash
   # Ensure all dependencies are installed
   pip install -r requirements.txt
   ```

3. **Database connection errors:**
   ```bash
   # Check database configuration in .env
   # Ensure PostgreSQL/Redis are running
   ```

### Debug Mode

Enable debug logging:
```env
LOG_LEVEL=DEBUG
```

### Support

For issues and support:
- Check logs in `logs/ai-engine.log`
- Review API documentation at `/docs`
- Verify configuration in `.env`

## License

This AI Engine is part of the Railways AI System project.