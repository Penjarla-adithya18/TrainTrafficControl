import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { 
  ApiResponse, 
  Train, 
  Section, 
  Disruption, 
  AIRecommendation, 
  PerformanceMetrics,
  Schedule,
  AuditLog,
  WhatIfScenario,
  PaginatedResponse,
  PaginationParams,
  User,
  DashboardData,
  Alert
} from '../types';

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: process.env.REACT_APP_API_URL || 'http://localhost:3001/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Authentication
  async login(username: string, password: string): Promise<ApiResponse<{ user: User; token: string }>> {
    const response = await this.api.post('/auth/login', { username, password });
    return response.data;
  }

  async logout(): Promise<ApiResponse<void>> {
    const response = await this.api.post('/auth/logout');
    localStorage.removeItem('auth_token');
    return response.data;
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    const response = await this.api.get('/auth/me');
    return response.data;
  }

  // Dashboard
  async getDashboardData(): Promise<ApiResponse<DashboardData>> {
    const response = await this.api.get('/dashboard');
    return response.data;
  }

  // Trains
  async getTrains(params?: PaginationParams & { status?: string; route?: string }): Promise<ApiResponse<PaginatedResponse<Train>>> {
    const response = await this.api.get('/trains', { params });
    return response.data;
  }

  async getTrain(id: string): Promise<ApiResponse<Train>> {
    const response = await this.api.get(`/trains/${id}`);
    return response.data;
  }

  async updateTrain(id: string, train: Partial<Train>): Promise<ApiResponse<Train>> {
    const response = await this.api.put(`/trains/${id}`, train);
    return response.data;
  }

  async createTrain(train: Omit<Train, 'id'>): Promise<ApiResponse<Train>> {
    const response = await this.api.post('/trains', train);
    return response.data;
  }

  async deleteTrain(id: string): Promise<ApiResponse<void>> {
    const response = await this.api.delete(`/trains/${id}`);
    return response.data;
  }

  // Sections
  async getSections(): Promise<ApiResponse<Section[]>> {
    const response = await this.api.get('/sections');
    return response.data;
  }

  async getSection(id: string): Promise<ApiResponse<Section>> {
    const response = await this.api.get(`/sections/${id}`);
    return response.data;
  }

  async updateSection(id: string, section: Partial<Section>): Promise<ApiResponse<Section>> {
    const response = await this.api.put(`/sections/${id}`, section);
    return response.data;
  }

  // Schedules
  async getSchedules(params?: PaginationParams & { trainId?: string; sectionId?: string; date?: string }): Promise<ApiResponse<PaginatedResponse<Schedule>>> {
    const response = await this.api.get('/schedules', { params });
    return response.data;
  }

  async updateSchedule(id: string, schedule: Partial<Schedule>): Promise<ApiResponse<Schedule>> {
    const response = await this.api.put(`/schedules/${id}`, schedule);
    return response.data;
  }

  async optimizeSchedule(params: { sectionId?: string; timeWindow?: { start: Date; end: Date } }): Promise<ApiResponse<Schedule[]>> {
    const response = await this.api.post('/schedules/optimize', params);
    return response.data;
  }

  // Disruptions
  async getDisruptions(params?: PaginationParams & { status?: string; severity?: string }): Promise<ApiResponse<PaginatedResponse<Disruption>>> {
    const response = await this.api.get('/disruptions', { params });
    return response.data;
  }

  async getDisruption(id: string): Promise<ApiResponse<Disruption>> {
    const response = await this.api.get(`/disruptions/${id}`);
    return response.data;
  }

  async createDisruption(disruption: Omit<Disruption, 'id'>): Promise<ApiResponse<Disruption>> {
    const response = await this.api.post('/disruptions', disruption);
    return response.data;
  }

  async updateDisruption(id: string, disruption: Partial<Disruption>): Promise<ApiResponse<Disruption>> {
    const response = await this.api.put(`/disruptions/${id}`, disruption);
    return response.data;
  }

  async resolveDisruption(id: string, resolutionNotes: string): Promise<ApiResponse<Disruption>> {
    const response = await this.api.patch(`/disruptions/${id}/resolve`, { resolutionNotes });
    return response.data;
  }

  // AI Recommendations
  async getRecommendations(params?: PaginationParams & { trainId?: string; type?: string; status?: string }): Promise<ApiResponse<PaginatedResponse<AIRecommendation>>> {
    const response = await this.api.get('/recommendations', { params });
    return response.data;
  }

  async acceptRecommendation(id: string, reason?: string): Promise<ApiResponse<AIRecommendation>> {
    const response = await this.api.patch(`/recommendations/${id}/accept`, { reason });
    return response.data;
  }

  async rejectRecommendation(id: string, reason: string): Promise<ApiResponse<AIRecommendation>> {
    const response = await this.api.patch(`/recommendations/${id}/reject`, { reason });
    return response.data;
  }

  // Performance Metrics
  async getMetrics(params: { 
    startDate: Date; 
    endDate: Date; 
    granularity?: 'hour' | 'day' | 'week' | 'month' 
  }): Promise<ApiResponse<PerformanceMetrics[]>> {
    const response = await this.api.get('/metrics', { params });
    return response.data;
  }

  async getCurrentMetrics(): Promise<ApiResponse<PerformanceMetrics>> {
    const response = await this.api.get('/metrics/current');
    return response.data;
  }

  // What-If Scenarios
  async getScenarios(params?: PaginationParams): Promise<ApiResponse<PaginatedResponse<WhatIfScenario>>> {
    const response = await this.api.get('/scenarios', { params });
    return response.data;
  }

  async createScenario(scenario: Omit<WhatIfScenario, 'id' | 'createdAt' | 'createdBy'>): Promise<ApiResponse<WhatIfScenario>> {
    const response = await this.api.post('/scenarios', scenario);
    return response.data;
  }

  async runScenario(id: string): Promise<ApiResponse<WhatIfScenario>> {
    const response = await this.api.post(`/scenarios/${id}/run`);
    return response.data;
  }

  async deleteScenario(id: string): Promise<ApiResponse<void>> {
    const response = await this.api.delete(`/scenarios/${id}`);
    return response.data;
  }

  // Audit Logs
  async getAuditLogs(params?: PaginationParams & { 
    userId?: string; 
    action?: string; 
    entityType?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<ApiResponse<PaginatedResponse<AuditLog>>> {
    const response = await this.api.get('/audit', { params });
    return response.data;
  }

  // Alerts
  async getAlerts(params?: PaginationParams & { priority?: string; isRead?: boolean }): Promise<ApiResponse<PaginatedResponse<Alert>>> {
    const response = await this.api.get('/alerts', { params });
    return response.data;
  }

  async markAlertRead(id: string): Promise<ApiResponse<Alert>> {
    const response = await this.api.patch(`/alerts/${id}/read`);
    return response.data;
  }

  async markAllAlertsRead(): Promise<ApiResponse<void>> {
    const response = await this.api.patch('/alerts/read-all');
    return response.data;
  }

  // System Health
  async getSystemHealth(): Promise<ApiResponse<{
    status: 'healthy' | 'degraded' | 'down';
    services: {
      database: boolean;
      cache: boolean;
      aiEngine: boolean;
    };
    uptime: number;
    version: string;
  }>> {
    const response = await this.api.get('/health');
    return response.data;
  }

  // Real-time updates trigger
  async triggerReoptimization(params: { 
    sectionIds?: string[]; 
    disruptionId?: string;
    priority?: 'low' | 'medium' | 'high';
  }): Promise<ApiResponse<void>> {
    const response = await this.api.post('/optimize/trigger', params);
    return response.data;
  }
}

export const apiService = new ApiService();
export default apiService;