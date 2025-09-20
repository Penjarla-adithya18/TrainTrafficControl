import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createServer } from 'http';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import SimpleRealtimeHandler from './simple-realtime';
import prisma from './lib/prisma';
import { AIDecisionRepo, AIModelRepo } from './repositories/ai';
import { PerformanceRepo } from './repositories/performance';
import { AuditRepo } from './repositories/audit';
import { SimulationRepo } from './repositories/simulation';
import railwayAPI from './services/railway-api';
import trainTrackingService from './services/train-tracking';

// Load environment variables
dotenv.config();

class App {
  public app: express.Application;
  public server: any;
  public realtimeHandler: SimpleRealtimeHandler;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3001', 10);
    this.server = createServer(this.app);

    // Initialize real-time WebSocket handler (this creates its own Socket.IO server)
    this.realtimeHandler = new SimpleRealtimeHandler(this.server);

    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security
    this.app.use(helmet());
    
    // CORS
    this.app.use(cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    }));

    // Rate limiting
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100, // limit each IP to 100 requests per windowMs
      message: 'Too many requests from this IP, please try again later',
    });
    this.app.use('/api/', limiter);

    // Logging
    this.app.use(morgan('combined'));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Trust proxy
    this.app.set('trust proxy', 1);
  }

  private initializeRoutes(): void {
    // Basic health check
    this.app.get('/api/health', async (req, res) => {
      let dbHealthy = false;
      let dbTime: Date | null = null;
      try {
        const result = await prisma.$queryRawUnsafe(`SELECT NOW() as now`);
        const rows = result as Array<{ now: Date }> | undefined;
        if (Array.isArray(rows) && rows.length > 0 && rows[0]?.now) {
          dbHealthy = true;
          dbTime = rows[0].now;
        }
      } catch (e: any) {
        dbHealthy = false;
      }

      res.json({
        success: true,
        message: 'Railways AI Backend is running',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        services: {
          database: dbHealthy,
          cache: false,
          aiEngine: false,
        },
        dbTime
      });
    });

    const aiDecisions = new AIDecisionRepo();
    const aiModels = new AIModelRepo();
    const performance = new PerformanceRepo();
    const audit = new AuditRepo();
    const simulations = new SimulationRepo();

    // Prisma-backed endpoints
    this.app.get('/api/ai/models', async (req, res) => {
      try {
        const { page, pageSize, sort } = req.query as any;
        const data = await aiModels.list({ page, pageSize, sort });
        res.json({ success: true, ...data });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/ai/decisions', async (req, res) => {
      try {
        const { decision_type, implementation_status, start_date, end_date, page, pageSize } = req.query as any;
        const data = await aiDecisions.list({ decision_type, implementation_status, start_date, end_date, page, pageSize });
        res.json({ success: true, ...data });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/metrics/daily', async (req, res) => {
      try {
        const { zone, division, start_date, end_date, page, pageSize } = req.query as any;
        const data = await performance.daily({ zone, division, start_date, end_date, page, pageSize });
        res.json({ success: true, ...data });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    // GET with filters
    this.app.get('/api/audit/logs', async (req, res) => {
      try {
        const data = await audit.list(req.query as any);
        res.json({ success: true, ...data });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/simulations', async (req, res) => {
      try {
        const data = await simulations.list(req.query as any);
        res.json({ success: true, ...data });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    // Basic auth endpoint
    this.app.post('/api/auth/login', (req, res) => {
      const { username, password } = req.body;
      
      // Mock authentication - replace with real authentication
      if (username === 'admin' && password === 'admin123') {
        res.json({
          success: true,
          data: {
            user: {
              id: '1',
              username: 'admin',
              email: 'admin@railways.com',
              name: 'System Administrator',
              role: 'admin',
              isActive: true
            },
            token: 'mock_jwt_token_' + Date.now()
          }
        });
      } else if (username === 'controller' && password === 'password123') {
        res.json({
          success: true,
          data: {
            user: {
              id: '2',
              username: 'controller',
              email: 'controller@railways.com',
              name: 'Section Controller',
              role: 'section_controller',
              isActive: true
            },
            token: 'mock_jwt_token_' + Date.now()
          }
        });
      } else {
        res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      }
    });

    // Basic dashboard endpoint
    this.app.get('/api/dashboard', (req, res) => {
      res.json({
        success: true,
        data: {
          metrics: {
            date: new Date(),
            totalTrains: 156,
            onTimePerformance: 87.5,
            averageDelay: 8.2,
            throughput: 24.6,
            sectionUtilization: 76.3,
            disruptionCount: 3,
            aiRecommendationsAccepted: 12,
          },
          activeTrains: [],
          recentDisruptions: [],
          pendingRecommendations: [],
          sectionStatus: [],
          alerts: [],
        }
      });
    });

    // POST endpoints
    this.app.post('/api/ai/decisions', async (req, res) => {
      try {
        const created = await aiDecisions.create(req.body);
        res.status(201).json({ success: true, data: created });
      } catch (e: any) {
        res.status(400).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/metrics/performance', async (req, res) => {
      try {
        const created = await prisma.performance_metrics.create({ data: req.body });
        res.status(201).json({ success: true, data: created });
      } catch (e: any) {
        res.status(400).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/audit/logs', async (req, res) => {
      try {
        const created = await audit.create(req.body);
        res.status(201).json({ success: true, data: created });
      } catch (e: any) {
        res.status(400).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/simulations', async (req, res) => {
      try {
        const created = await simulations.createScenario(req.body);
        res.status(201).json({ success: true, data: created });
      } catch (e: any) {
        res.status(400).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/simulations/:id/run', async (req, res) => {
      try {
        const created = await simulations.runScenario(req.params.id, req.body);
        res.status(201).json({ success: true, data: created });
      } catch (e: any) {
        res.status(400).json({ success: false, error: e.message });
      }
    });

    // Railway API endpoints for live train tracking
    this.app.get('/api/trains/:trainNumber/route', async (req, res) => {
      try {
        const routeData = await railwayAPI.getTrainRoute(req.params.trainNumber);
        if (!routeData) {
          return res.status(404).json({ success: false, error: 'Train route not found' });
        }
        return res.json({ success: true, data: routeData });
      } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/trains/:trainNumber/live', async (req, res) => {
      try {
        const { date } = req.query;
        const liveStatus = await railwayAPI.getLiveTrainStatus(req.params.trainNumber, date as string);
        if (!liveStatus) {
          return res.status(404).json({ success: false, error: 'Live status not found' });
        }
        return res.json({ success: true, data: liveStatus });
      } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/stations/search', async (req, res) => {
      try {
        const { q } = req.query;
        if (!q || typeof q !== 'string') {
          return res.status(400).json({ success: false, error: 'Query parameter "q" is required' });
        }
        const stations = await railwayAPI.searchStations(q);
        return res.json({ success: true, data: stations });
      } catch (e: any) {
        return res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/trains/:trainNumber/sync', async (req, res) => {
      try {
        const synced = await railwayAPI.syncTrainRouteToDatabase(req.params.trainNumber);
        if (synced) {
          res.json({ success: true, message: 'Train route synced to database' });
        } else {
          res.status(400).json({ success: false, error: 'Failed to sync train route' });
        }
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/live-trains', async (req, res) => {
      try {
        const { zone, limit } = req.query;
        const whereClause: any = {};
        if (zone) whereClause.current_station = { in: await this.getStationsByZone(zone as string) };
        
        const liveTrains = await prisma.train_tracking.findMany({
          where: whereClause,
          take: limit ? parseInt(limit as string) : 50,
          orderBy: { last_updated: 'desc' },
          include: {
            trains: {
              include: {
                stations_trains_origin_station_idTostations: true,
                stations_trains_destination_station_idTostations: true
              }
            },
            stations: {
              select: { station_name: true, latitude: true, longitude: true, zone: true }
            }
          }
        });
        
        res.json({ success: true, data: liveTrains });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/tracking/stats', async (req, res) => {
      try {
        const stats = await trainTrackingService.getTrackingStats();
        res.json({ success: true, data: stats });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/tracking/sync', async (req, res) => {
      try {
        const { trainNumber } = req.body;
        const result = await trainTrackingService.manualSync(trainNumber);
        res.json(result);
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.post('/api/tracking/trains', async (req, res) => {
      try {
        const { trainNumber, action } = req.body; // action: 'add' | 'remove'
        
        if (action === 'add') {
          trainTrackingService.addTrain(trainNumber);
          res.json({ success: true, message: `Train ${trainNumber} added to tracking` });
        } else if (action === 'remove') {
          trainTrackingService.removeTrain(trainNumber);
          res.json({ success: true, message: `Train ${trainNumber} removed from tracking` });
        } else {
          res.status(400).json({ success: false, error: 'Invalid action. Use "add" or "remove"' });
        }
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    this.app.get('/api/tracking/trains', async (req, res) => {
      try {
        const trackedTrains = trainTrackingService.getTrackedTrains();
        res.json({ success: true, data: trackedTrains });
      } catch (e: any) {
        res.status(500).json({ success: false, error: e.message });
      }
    });

    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({
        success: false,
        error: 'Route not found',
        message: `Cannot ${req.method} ${req.originalUrl}`,
      });
    });
  }

  private initializeErrorHandling(): void {
    // Basic error handler
    this.app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
      console.error('Error:', err);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: err.message || 'Something went wrong'
      });
    });
  }

  private async getStationsByZone(zone: string): Promise<string[]> {
    try {
      const stations = await prisma.stations.findMany({
        where: { zone: zone.toUpperCase() },
        select: { station_code: true }
      });
      return stations.map(s => s.station_code);
    } catch (error) {
      console.error('Error fetching stations by zone:', error);
      return [];
    }
  }

  public listen(): void {
    this.server.listen(this.port, () => {
      console.log(`🚂 Railways AI Backend server running on port ${this.port}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🔗 Health Check: http://localhost:${this.port}/api/health`);
      
      // Start train tracking service
      trainTrackingService.start();
    });
  }

  public getServer() {
    return this.server;
  }
}

// Create and start the application
const app = new App();
app.listen();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  app.getServer().close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  app.getServer().close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

export default app;