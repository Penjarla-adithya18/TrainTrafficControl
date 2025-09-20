import { io, Socket } from 'socket.io-client';
import { WebSocketMessage, Train, Disruption, AIRecommendation, Alert } from '../types';

class WebSocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  connect(): void {
    if (this.socket?.connected) {
      return;
    }

    const token = localStorage.getItem('auth_token');
    const wsUrl = process.env.REACT_APP_WS_URL || 'http://localhost:3001';

    this.socket = io(wsUrl, {
      auth: {
        token
      },
      transports: ['websocket', 'polling'],
      timeout: 20000,
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: this.reconnectDelay,
    });

    this.setupEventListeners();
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  private setupEventListeners(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      if (reason === 'io server disconnect') {
        // Server forced disconnect, manually reconnect
        this.reconnect();
      }
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this.handleReconnect();
    });

    this.socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  private reconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      setTimeout(() => {
        this.reconnectAttempts++;
        this.connect();
      }, this.reconnectDelay * Math.pow(2, this.reconnectAttempts));
    }
  }

  private handleReconnect(): void {
    this.reconnectAttempts++;
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
    }
  }

  // Subscribe to train updates
  onTrainUpdate(callback: (train: Train) => void): void {
    this.socket?.on('train_update', callback);
  }

  offTrainUpdate(callback?: (train: Train) => void): void {
    this.socket?.off('train_update', callback);
  }

  // Subscribe to disruption updates
  onDisruptionUpdate(callback: (disruption: Disruption) => void): void {
    this.socket?.on('disruption_update', callback);
  }

  offDisruptionUpdate(callback?: (disruption: Disruption) => void): void {
    this.socket?.off('disruption_update', callback);
  }

  // Subscribe to new disruptions
  onNewDisruption(callback: (disruption: Disruption) => void): void {
    this.socket?.on('new_disruption', callback);
  }

  offNewDisruption(callback?: (disruption: Disruption) => void): void {
    this.socket?.off('new_disruption', callback);
  }

  // Subscribe to AI recommendations
  onNewRecommendation(callback: (recommendation: AIRecommendation) => void): void {
    this.socket?.on('new_recommendation', callback);
  }

  offNewRecommendation(callback?: (recommendation: AIRecommendation) => void): void {
    this.socket?.off('new_recommendation', callback);
  }

  // Subscribe to recommendation status updates
  onRecommendationUpdate(callback: (recommendation: AIRecommendation) => void): void {
    this.socket?.on('recommendation_update', callback);
  }

  offRecommendationUpdate(callback?: (recommendation: AIRecommendation) => void): void {
    this.socket?.off('recommendation_update', callback);
  }

  // Subscribe to alerts
  onNewAlert(callback: (alert: Alert) => void): void {
    this.socket?.on('new_alert', callback);
  }

  offNewAlert(callback?: (alert: Alert) => void): void {
    this.socket?.off('new_alert', callback);
  }

  // Subscribe to schedule changes
  onScheduleChange(callback: (data: { trainId: string; sectionId: string; changes: any }) => void): void {
    this.socket?.on('schedule_change', callback);
  }

  offScheduleChange(callback?: (data: { trainId: string; sectionId: string; changes: any }) => void): void {
    this.socket?.off('schedule_change', callback);
  }

  // Subscribe to system status updates
  onSystemStatus(callback: (status: { service: string; status: 'up' | 'down' | 'degraded' }) => void): void {
    this.socket?.on('system_status', callback);
  }

  offSystemStatus(callback?: (status: { service: string; status: 'up' | 'down' | 'degraded' }) => void): void {
    this.socket?.off('system_status', callback);
  }

  // Subscribe to re-optimization notifications
  onReoptimization(callback: (data: { 
    sectionIds: string[]; 
    affectedTrains: string[]; 
    reason: string;
    status: 'started' | 'completed' | 'failed';
  }) => void): void {
    this.socket?.on('reoptimization', callback);
  }

  offReoptimization(callback?: (data: { 
    sectionIds: string[]; 
    affectedTrains: string[]; 
    reason: string;
    status: 'started' | 'completed' | 'failed';
  }) => void): void {
    this.socket?.off('reoptimization', callback);
  }

  // Join specific rooms for targeted updates
  joinTrainRoom(trainId: string): void {
    this.socket?.emit('join_train_room', trainId);
  }

  leaveTrainRoom(trainId: string): void {
    this.socket?.emit('leave_train_room', trainId);
  }

  joinSectionRoom(sectionId: string): void {
    this.socket?.emit('join_section_room', sectionId);
  }

  leaveSectionRoom(sectionId: string): void {
    this.socket?.emit('leave_section_room', sectionId);
  }

  // Send messages
  sendMessage(type: string, data: any): void {
    this.socket?.emit(type, data);
  }

  // Utility methods
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  getConnectionState(): 'connected' | 'connecting' | 'disconnected' {
    if (!this.socket) return 'disconnected';
    if (this.socket.connected) return 'connected';
    if (this.socket.disconnected) return 'disconnected';
    return 'connecting';
  }

  // Generic event subscription
  on(event: string, callback: (...args: any[]) => void): void {
    this.socket?.on(event, callback);
  }

  off(event: string, callback?: (...args: any[]) => void): void {
    this.socket?.off(event, callback);
  }

  // Emit generic events
  emit(event: string, data?: any): void {
    this.socket?.emit(event, data);
  }
}

export const webSocketService = new WebSocketService();
export default webSocketService;