// User Roles
export enum UserRole {
  SECTION_CONTROLLER = 'section_controller',
  ADMIN = 'admin',
  SYSTEM_OPERATOR = 'system_operator',
  VIEWER = 'viewer'
}

// User Interface
export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  name: string;
  department?: string;
  lastLogin?: Date;
  isActive: boolean;
}

// Train Status
export enum TrainStatus {
  ON_TIME = 'on_time',
  DELAYED = 'delayed',
  CANCELLED = 'cancelled',
  DIVERTED = 'diverted',
  TERMINATED = 'terminated'
}

// Train Priority
export enum TrainPriority {
  EXPRESS = 'express',
  PASSENGER = 'passenger',
  FREIGHT = 'freight',
  SPECIAL = 'special',
  EMERGENCY = 'emergency'
}

// Train Interface
export interface Train {
  id: string;
  number: string;
  name: string;
  type: TrainPriority;
  status: TrainStatus;
  currentLocation?: string;
  scheduledDeparture: Date;
  actualDeparture?: Date;
  scheduledArrival: Date;
  actualArrival?: Date;
  delay: number; // in minutes
  route: string[];
  capacity: number;
  occupancy: number;
  driver?: string;
  locomotive?: string;
}

// Section Interface
export interface Section {
  id: string;
  name: string;
  startStation: string;
  endStation: string;
  length: number; // in kilometers
  capacity: number; // maximum trains per hour
  currentOccupancy: number;
  isBlocked: boolean;
  maintenanceWindow?: {
    start: Date;
    end: Date;
    reason: string;
  };
}

// Disruption Types
export enum DisruptionType {
  TECHNICAL_FAILURE = 'technical_failure',
  WEATHER = 'weather',
  ACCIDENT = 'accident',
  MAINTENANCE = 'maintenance',
  SIGNAL_FAILURE = 'signal_failure',
  TRACK_OBSTRUCTION = 'track_obstruction',
  POWER_FAILURE = 'power_failure',
  OTHER = 'other'
}

// Disruption Severity
export enum DisruptionSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

// Disruption Interface
export interface Disruption {
  id: string;
  type: DisruptionType;
  severity: DisruptionSeverity;
  description: string;
  affectedSections: string[];
  affectedTrains: string[];
  startTime: Date;
  estimatedEndTime?: Date;
  actualEndTime?: Date;
  isResolved: boolean;
  reportedBy: string;
  resolutionNotes?: string;
}

// AI Recommendation
export interface AIRecommendation {
  id: string;
  trainId: string;
  type: 'precedence' | 'reroute' | 'delay' | 'cancel';
  description: string;
  explanation: string;
  confidence: number; // 0-1
  estimatedBenefit: {
    delayReduction: number; // minutes
    throughputIncrease: number; // percentage
    affectedTrains: number;
  };
  isAccepted?: boolean;
  acceptedBy?: string;
  acceptedAt?: Date;
  rejectionReason?: string;
}

// Performance Metrics
export interface PerformanceMetrics {
  date: Date;
  totalTrains: number;
  onTimePerformance: number; // percentage
  averageDelay: number; // minutes
  throughput: number; // trains per hour
  sectionUtilization: number; // percentage
  disruptionCount: number;
  aiRecommendationsAccepted: number;
  energyConsumption?: number;
  passengerSatisfaction?: number;
}

// Schedule Interface
export interface Schedule {
  id: string;
  trainId: string;
  sectionId: string;
  scheduledArrival: Date;
  scheduledDeparture: Date;
  actualArrival?: Date;
  actualDeparture?: Date;
  platform?: string;
  isOptimized: boolean;
  optimizedBy?: 'ai' | 'controller';
  lastModified: Date;
  modifiedBy: string;
}

// Audit Log
export interface AuditLog {
  id: string;
  timestamp: Date;
  userId: string;
  action: string;
  entityType: 'train' | 'schedule' | 'disruption' | 'recommendation';
  entityId: string;
  oldValue?: any;
  newValue?: any;
  reason?: string;
  ipAddress?: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

// Pagination
export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Dashboard Types
export interface DashboardData {
  metrics: PerformanceMetrics;
  activeTrains: Train[];
  recentDisruptions: Disruption[];
  pendingRecommendations: AIRecommendation[];
  sectionStatus: Section[];
  alerts: Alert[];
}

export interface Alert {
  id: string;
  type: 'warning' | 'error' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  priority: 'low' | 'medium' | 'high' | 'critical';
  relatedEntity?: {
    type: string;
    id: string;
  };
}

// WebSocket Message Types
export interface WebSocketMessage {
  type: 'train_update' | 'disruption' | 'recommendation' | 'alert' | 'schedule_change';
  data: any;
  timestamp: Date;
  userId?: string;
}

// Chart Data Types
export interface ChartDataPoint {
  x: string | number | Date;
  y: number;
  label?: string;
}

export interface ChartData {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string | string[];
    borderWidth?: number;
  }[];
}

// What-If Scenario
export interface WhatIfScenario {
  id: string;
  name: string;
  description: string;
  parameters: {
    disruptionType?: DisruptionType;
    affectedSections?: string[];
    duration?: number; // minutes
    trainDelays?: { [trainId: string]: number };
  };
  results?: {
    originalMetrics: PerformanceMetrics;
    simulatedMetrics: PerformanceMetrics;
    recommendations: AIRecommendation[];
    affectedTrains: Train[];
  };
  createdBy: string;
  createdAt: Date;
}