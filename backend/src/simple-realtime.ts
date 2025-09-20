// Simplified Real-time WebSocket handler for Railways AI System
// Works without Redis for demo purposes

import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';

export interface RealtimeData {
  timestamp: string;
  type: string;
  data: any;
}

export interface TrainPosition {
  trainId: string;
  trainNumber: string;
  latitude: number;
  longitude: number;
  speed: number;
  heading: number;
  status: string;
  delay: number;
  lastUpdate: number;
}

export interface SectionOccupancy {
  sectionId: string;
  sectionCode: string;
  currentOccupancy: number;
  maxCapacity: number;
  utilizationPercentage: number;
  status: string;
  trainsInSection: string[];
}

export interface DisruptionEvent {
  disruptionId: string;
  eventType: string;
  severity: string;
  title: string;
  description: string;
  affectedTrains: string[];
  timestamp: string;
}

export interface PerformanceUpdate {
  zone?: string;
  totalTrains: number;
  onTimeTrains: number;
  delayedTrains: number;
  averageDelay: number;
  utilizationPercentage: number;
  passengersAffected: number;
  timestamp: string;
}

export class SimpleRealtimeHandler {
  private io: SocketIOServer;
  private connectedClients: Map<string, { socket: Socket; userRole: string; zones: string[] }>;
  private updateIntervals: Map<string, NodeJS.Timeout>;
  private mockDataIntervals: NodeJS.Timeout[] = [];

  constructor(server: HttpServer) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || "http://localhost:3000",
        credentials: true
      },
      transports: ['websocket', 'polling']
    });

    this.connectedClients = new Map();
    this.updateIntervals = new Map();

    this.setupEventHandlers();
    this.startMockDataGeneration();
  }

  private setupEventHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`Client connected: ${socket.id}`);

      // Handle authentication and role-based access
      socket.on('authenticate', (data: { userId: string; userRole: string; zones?: string[] }) => {
        this.connectedClients.set(socket.id, {
          socket,
          userRole: data.userRole,
          zones: data.zones || []
        });

        socket.join(`role:${data.userRole}`);
        if (data.zones) {
          data.zones.forEach(zone => socket.join(`zone:${zone}`));
        }

        console.log(`Client ${socket.id} authenticated as ${data.userRole}`);
        
        // Send initial data
        this.sendInitialData(socket, data.userRole, data.zones);
        
        // Setup periodic updates
        this.setupPeriodicUpdates(socket.id, data.userRole, data.zones);
      });

      // Handle subscription to specific data streams
      socket.on('subscribe', (streams: string[]) => {
        streams.forEach(stream => {
          socket.join(`stream:${stream}`);
        });
        console.log(`Client ${socket.id} subscribed to streams:`, streams);
      });

      socket.on('unsubscribe', (streams: string[]) => {
        streams.forEach(stream => {
          socket.leave(`stream:${stream}`);
        });
      });

      // Handle requests for specific data
      socket.on('requestTrainPositions', (params: { centerLat: number; centerLon: number; radius: number }) => {
        this.sendTrainPositions(socket, params.centerLat, params.centerLon, params.radius);
      });

      socket.on('requestSectionStatus', () => {
        this.sendSectionOccupancy(socket);
      });

      socket.on('requestDashboardSummary', () => {
        this.sendDashboardSummary(socket);
      });

      socket.on('requestZonePerformance', (zone: string) => {
        this.sendZonePerformance(socket, zone);
      });

      socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
        this.connectedClients.delete(socket.id);
        
        // Clear intervals
        const intervalId = this.updateIntervals.get(socket.id);
        if (intervalId) {
          clearInterval(intervalId);
          this.updateIntervals.delete(socket.id);
        }
      });
    });
  }

  private async sendInitialData(socket: Socket, userRole: string, zones?: string[]): Promise<void> {
    try {
      // Send dashboard summary
      await this.sendDashboardSummary(socket);
      
      // Send initial train positions (around major stations)
      await this.sendTrainPositions(socket, 28.6433, 77.2194, 100); // Delhi area
      
      // Send section occupancy
      await this.sendSectionOccupancy(socket);
      
      // Send zone performance if zones are specified
      if (zones) {
        for (const zone of zones) {
          await this.sendZonePerformance(socket, zone);
        }
      }
    } catch (error) {
      console.error('Error sending initial data:', error);
    }
  }

  private setupPeriodicUpdates(socketId: string, userRole: string, zones?: string[]): void {
    const interval = setInterval(async () => {
      const clientInfo = this.connectedClients.get(socketId);
      if (!clientInfo) {
        clearInterval(interval);
        this.updateIntervals.delete(socketId);
        return;
      }

      try {
        // Send periodic updates based on role
        await this.sendDashboardSummary(clientInfo.socket);
        
        if (userRole === 'section_controller' || userRole === 'admin') {
          await this.sendSectionOccupancy(clientInfo.socket);
        }
      } catch (error) {
        console.error('Error in periodic update:', error);
      }
    }, 30000); // Update every 30 seconds

    this.updateIntervals.set(socketId, interval);
  }

  private generateMockTrainPositions(centerLat: number, centerLon: number, count: number = 15): TrainPosition[] {
    const trains: TrainPosition[] = [];
    
    for (let i = 0; i < count; i++) {
      const trainNumber = `${12000 + i}`;
      const latOffset = (Math.random() - 0.5) * 0.2; // ~20km radius
      const lonOffset = (Math.random() - 0.5) * 0.2;
      
      trains.push({
        trainId: `train_${i}`,
        trainNumber,
        latitude: centerLat + latOffset,
        longitude: centerLon + lonOffset,
        speed: Math.floor(Math.random() * 120) + 20, // 20-140 km/h
        heading: Math.floor(Math.random() * 360),
        status: Math.random() > 0.3 ? 'on_time' : 'delayed',
        delay: Math.floor(Math.random() * 45), // 0-45 minutes
        lastUpdate: Math.floor(Math.random() * 300) // 0-300 seconds ago
      });
    }
    
    return trains;
  }

  private generateMockSectionOccupancy(): SectionOccupancy[] {
    const sections = [
      'NDLS-GZB', 'GZB-CNB', 'CNB-ALD', 'ALD-LKO', 'LKO-BE',
      'NDLS-AGC', 'AGC-JHS', 'JHS-BPL', 'BPL-NGP', 'NGP-BSP',
      'CSMT-KYN', 'KYN-IGP', 'IGP-NK', 'NK-BSR', 'BSR-PUNE'
    ];
    
    return sections.map((sectionCode, index) => {
      const maxCapacity = Math.floor(Math.random() * 8) + 5; // 5-12 trains max
      const currentOccupancy = Math.floor(Math.random() * (maxCapacity + 2)); // Can exceed capacity
      const utilizationPercentage = Math.round((currentOccupancy / maxCapacity) * 100);
      
      let status = 'free';
      if (utilizationPercentage >= 100) status = 'full';
      else if (utilizationPercentage >= 80) status = 'congested';
      else if (utilizationPercentage >= 60) status = 'moderate';
      
      const trainsInSection = [];
      for (let i = 0; i < currentOccupancy; i++) {
        trainsInSection.push(`${12000 + Math.floor(Math.random() * 100)}`);
      }
      
      return {
        sectionId: `section_${index}`,
        sectionCode,
        currentOccupancy,
        maxCapacity,
        utilizationPercentage,
        status,
        trainsInSection
      };
    });
  }

  private async sendTrainPositions(socket: Socket, centerLat: number, centerLon: number, radius: number): Promise<void> {
    try {
      const mockPositions = this.generateMockTrainPositions(centerLat, centerLon);
      socket.emit('trainPositions', mockPositions);
    } catch (error) {
      console.error('Error sending train positions:', error);
    }
  }

  private async sendSectionOccupancy(socket: Socket): Promise<void> {
    try {
      const mockOccupancy = this.generateMockSectionOccupancy();
      socket.emit('sectionOccupancy', mockOccupancy);
    } catch (error) {
      console.error('Error sending section occupancy:', error);
    }
  }

  private async sendDashboardSummary(socket: Socket): Promise<void> {
    try {
      const now = new Date();
      const mockSummary = {
        timestamp: now.toISOString(),
        trains: {
          total_running: 1247 + Math.floor(Math.random() * 20),
          on_time: 956 + Math.floor(Math.random() * 50),
          delayed: 291 + Math.floor(Math.random() * 30),
          average_delay: 12.4 + (Math.random() - 0.5) * 8
        },
        sections: {
          total: 856,
          congested: 23 + Math.floor(Math.random() * 10),
          average_utilization: 67.3 + (Math.random() - 0.5) * 20
        },
        disruptions: {
          active: Math.floor(Math.random() * 8) + 2,
          critical: Math.floor(Math.random() * 3),
          high: Math.floor(Math.random() * 4) + 1
        },
        alerts: {
          unacknowledged: Math.floor(Math.random() * 12) + 3,
          critical: Math.floor(Math.random() * 4) + 1
        },
        system: {
          optimization_active: Math.random() > 0.3,
          ai_engine_status: 'operational',
          database_status: 'operational'
        }
      };
      socket.emit('dashboardSummary', mockSummary);
    } catch (error) {
      console.error('Error sending dashboard summary:', error);
    }
  }

  private async sendZonePerformance(socket: Socket, zone: string): Promise<void> {
    try {
      const mockZoneData = {
        zone,
        timestamp: new Date().toISOString(),
        trains: {
          total: Math.floor(Math.random() * 200) + 100,
          on_time: Math.floor(Math.random() * 150) + 80,
          delayed: Math.floor(Math.random() * 50) + 20,
          average_delay: Math.random() * 20 + 5
        },
        utilization: Math.random() * 40 + 50
      };
      socket.emit('zonePerformance', { zone, data: mockZoneData });
    } catch (error) {
      console.error('Error sending zone performance:', error);
    }
  }

  private startMockDataGeneration(): void {
    // Generate periodic train position updates
    const positionInterval = setInterval(() => {
      const mockPosition: TrainPosition = {
        trainId: `train_${Math.floor(Math.random() * 20)}`,
        trainNumber: `${12000 + Math.floor(Math.random() * 100)}`,
        latitude: 28.6433 + (Math.random() - 0.5) * 0.1,
        longitude: 77.2194 + (Math.random() - 0.5) * 0.1,
        speed: Math.floor(Math.random() * 120) + 20,
        heading: Math.floor(Math.random() * 360),
        status: Math.random() > 0.7 ? 'delayed' : 'on_time',
        delay: Math.floor(Math.random() * 30),
        lastUpdate: 0
      };
      
      this.io.to('stream:trainPositions').emit('trainPositionUpdate', mockPosition);
    }, 15000); // Every 15 seconds

    // Generate periodic alerts
    const alertInterval = setInterval(() => {
      const alertTypes = ['delay', 'disruption', 'maintenance', 'weather'];
      const priorities = ['low', 'medium', 'high', 'critical'];
      
      const mockAlert = {
        alertId: `alert_${Date.now()}`,
        alertType: alertTypes[Math.floor(Math.random() * alertTypes.length)],
        priority: priorities[Math.floor(Math.random() * priorities.length)],
        title: 'System Alert',
        message: 'Mock alert for demonstration purposes',
        timestamp: new Date().toISOString(),
        isAcknowledged: false,
        expiresAt: new Date(Date.now() + 3600000).toISOString() // 1 hour
      };
      
      this.io.emit('newAlert', mockAlert);
    }, 45000); // Every 45 seconds

    this.mockDataIntervals.push(positionInterval, alertInterval);
  }

  public getConnectedClientsCount(): number {
    return this.connectedClients.size;
  }

  public getClientsByRole(role: string): number {
    return Array.from(this.connectedClients.values())
      .filter(client => client.userRole === role).length;
  }

  public async shutdown(): Promise<void> {
    // Clear all intervals
    this.updateIntervals.forEach(interval => clearInterval(interval));
    this.updateIntervals.clear();
    
    // Clear mock data intervals
    this.mockDataIntervals.forEach(interval => clearInterval(interval));
    this.mockDataIntervals = [];
    
    // Close Socket.IO server
    this.io.close();
  }
}

export default SimpleRealtimeHandler;