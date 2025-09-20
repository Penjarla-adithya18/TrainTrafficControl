# Indian Railways AI-Powered Intelligent Assistant

## 📌 Problem Statement

Indian Railways faces rising congestion and delays due to limited track infrastructure and increasing train traffic. This AI-powered intelligent assistant helps controllers optimize train precedence, crossings, and allocations in real time while respecting safety and operational rules.

## 🎯 Objectives

- Maximize throughput and minimize delays
- Provide disruption-resilient, real-time rescheduling
- Assist controllers with explainable AI recommendations
- Offer dashboards for monitoring, learning, and improvement

## 🏗️ System Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   AI Engine     │
│   (React.js)    │◄──►│   (Node.js)     │◄──►│   (FastAPI)     │
│   TypeScript    │    │   Express.js    │    │   Python        │
│   Material-UI   │    │   Socket.io     │    │   OR-Tools      │
│   Chart.js      │    │   TypeScript    │    │   TensorFlow    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                       ┌─────────────────┐
                       │   Database      │
                       │   PostgreSQL    │
                       │   Redis Cache   │
                       └─────────────────┘
```

## 🔑 Core Features

- **Smart Train Precedence Engine** – Optimize order of trains using AI/OR-Tools
- **Real-Time Disruption Handling** – Auto re-optimization when delays occur
- **Controller's Assistant Dashboard** – Gantt/timeline view, alerts, override actions
- **Throughput & Delay Dashboard** – KPIs: average delay, throughput, utilization

## ✨ Advanced Features

- **What-If Simulator** – Test disruption scenarios
- **Explainable AI** – Recommendations with reasons
- **Bottleneck Heatmap** – Visualize congested sections
- **Integration Hooks** – APIs for signalling/TMS
- **Audit Logs** – Track AI decisions with timestamps
- **Performance Analytics** – Compare before vs. after optimization

## 👥 User Roles

### 👨‍✈️ Section Controller
- **Pages**: Train Timeline, AI Recommendations, Disruption Alerts, What-If Simulator
- **Functions**: View optimized schedules, receive AI suggestions, override actions

### 📊 Admin / Operations Manager
- **Pages**: Train Data Management, Performance Dashboard, Audit Log Viewer, Bottleneck Heatmap
- **Functions**: Manage schedules, priorities, view analytics & KPIs

### 👨‍💻 System Operator
- **Pages**: System Health Dashboard, API Integration Panel, Config Management
- **Functions**: Maintain system configs, monitor uptime/logs, manage integrations

### 👀 Viewer / Observer
- **Pages**: Read-Only Dashboard, Before vs. After Comparison
- **Functions**: Monitor performance without control access

## 🛠️ Technology Stack

### Frontend
- **React.js** with TypeScript
- **Material-UI** for components
- **Chart.js** for visualizations
- **Socket.io** for real-time updates

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **Socket.io** for real-time communication

### AI Engine
- **Python** with FastAPI
- **OR-Tools** for optimization
- **TensorFlow/scikit-learn** for ML models

### Database
- **PostgreSQL** for operational data
- **Redis** for caching and real-time data

### Deployment
- **Netlify** for frontend hosting
- **Railway.app** for backend deployment
- **GitHub** for version control

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- PostgreSQL 13+
- Redis 6+

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd railways-ai-system
   ```

2. **Frontend Setup**
   ```bash
   cd frontend
   npm install
   npm start
   ```

3. **Backend Setup**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

4. **AI Engine Setup**
   ```bash
   cd ai-engine
   pip install -r requirements.txt
   uvicorn main:app --reload
   ```

5. **Database Setup**
   ```bash
   cd database
   # Run PostgreSQL and Redis
   # Execute schema.sql
   ```

## 📁 Project Structure

```
railways-ai-system/
├── frontend/           # React.js application
├── backend/           # Node.js API server
├── ai-engine/         # Python FastAPI optimization service
├── database/          # Database schemas and migrations
├── docs/             # Documentation and specifications
├── docker-compose.yml # Development environment
├── README.md         # This file
└── package.json      # Root project configuration
```

## 🔧 Development

### Running in Development Mode
```bash
# Start all services
npm run dev

# Start individual services
npm run dev:frontend
npm run dev:backend
npm run dev:ai-engine
```

### Testing
```bash
# Run all tests
npm test

# Run specific test suites
npm run test:frontend
npm run test:backend
npm run test:ai-engine
```

## 📊 Performance Metrics

The system tracks various KPIs:
- Average train delay reduction
- Track utilization efficiency
- Throughput improvement
- Controller decision time
- System response time

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions, please contact the development team or create an issue in the repository.