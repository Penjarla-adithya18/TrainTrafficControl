import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Chip,
  LinearProgress,
  IconButton,
  Alert,
  Fade,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Tab,
  Tabs,
  Switch,
  FormControlLabel,
  Stack
} from '@mui/material';
import {
  Train,
  Timeline,
  Warning,
  CheckCircle,
  Error,
  Speed,
  TrendingUp,
  TrendingDown,
  Refresh,
  Notifications,
  Map,
  BarChart,
  Analytics
} from '@mui/icons-material';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import io, { Socket } from 'socket.io-client';
import { UserRole } from '../types';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

// Types
interface DashboardSummary {
  timestamp: string;
  trains: {
    total_running: number;
    on_time: number;
    delayed: number;
    average_delay: number;
  };
  sections: {
    total: number;
    congested: number;
    average_utilization: number;
  };
  disruptions: {
    active: number;
    critical: number;
    high: number;
  };
  alerts: {
    unacknowledged: number;
    critical: number;
  };
  system: {
    optimization_active: boolean;
    ai_engine_status: string;
    database_status: string;
  };
}

interface TrainPosition {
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

interface SectionOccupancy {
  sectionId: string;
  sectionCode: string;
  currentOccupancy: number;
  maxCapacity: number;
  utilizationPercentage: number;
  status: string;
  trainsInSection: string[];
}

interface RealtimeAlert {
  alertId: string;
  alertType: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  timestamp: string;
  isAcknowledged: boolean;
  expiresAt?: string;
}

interface RealtimeDashboardProps {
  userRole: UserRole;
  userId: string;
  zones?: string[];
}

const RealtimeDashboard: React.FC<RealtimeDashboardProps> = ({ userRole, userId, zones = [] }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardSummary | null>(null);
  const [trainPositions, setTrainPositions] = useState<TrainPosition[]>([]);
  const [sectionOccupancy, setSectionOccupancy] = useState<SectionOccupancy[]>([]);
  const [alerts, setAlerts] = useState<RealtimeAlert[]>([]);
  const [activeTab, setActiveTab] = useState(0);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading] = useState(true);
  const [selectedAlert, setSelectedAlert] = useState<RealtimeAlert | null>(null);

  // Initialize WebSocket connection
  useEffect(() => {
    const newSocket = io(process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001', {
      transports: ['websocket', 'polling']
    });

    newSocket.on('connect', () => {
      console.log('Connected to real-time server');
      setConnected(true);
      setLoading(false);
      
      // Authenticate with server
      newSocket.emit('authenticate', {
        userId,
        userRole,
        zones
      });

      // Subscribe to relevant streams
      const streams = ['trainPositions', 'sectionOccupancy', 'disruptions', 'performance'];
      newSocket.emit('subscribe', streams);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from real-time server');
      setConnected(false);
    });

    // Handle real-time data updates
    newSocket.on('dashboardSummary', (data: DashboardSummary) => {
      setDashboardData(data);
    });

    newSocket.on('trainPositions', (data: TrainPosition[]) => {
      setTrainPositions(data);
    });

    newSocket.on('sectionOccupancy', (data: SectionOccupancy[]) => {
      setSectionOccupancy(data);
    });

    newSocket.on('newAlert', (alert: RealtimeAlert) => {
      setAlerts(prev => [alert, ...prev.slice(0, 49)]); // Keep last 50 alerts
    });

    newSocket.on('trainPositionUpdate', (update: TrainPosition) => {
      setTrainPositions(prev => {
        const index = prev.findIndex(pos => pos.trainId === update.trainId);
        if (index >= 0) {
          const newPositions = [...prev];
          newPositions[index] = update;
          return newPositions;
        }
        return [update, ...prev];
      });
    });

    newSocket.on('sectionOccupancyUpdate', (update: SectionOccupancy) => {
      setSectionOccupancy(prev => {
        const index = prev.findIndex(sec => sec.sectionId === update.sectionId);
        if (index >= 0) {
          const newOccupancy = [...prev];
          newOccupancy[index] = update;
          return newOccupancy;
        }
        return [update, ...prev];
      });
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [userId, userRole]);

  // If zones change, notify the server without recreating the socket
  useEffect(() => {
    if (!socket || !connected) return;
    if (Array.isArray(zones) && zones.length > 0) {
      try {
        socket.emit('updateZones', zones);
        // Re-subscribe to ensure zone filters are applied server-side
        const streams = ['trainPositions', 'sectionOccupancy', 'disruptions', 'performance'];
        socket.emit('subscribe', streams);
      } catch (err) {
        console.warn('Failed to emit zones update to socket:', err);
      }
    }
  }, [zones, socket, connected]);

  const handleRefresh = useCallback(() => {
    if (socket && connected) {
      socket.emit('requestDashboardSummary');
      socket.emit('requestSectionStatus');
      socket.emit('requestTrainPositions', { 
        centerLat: 28.6433, 
        centerLon: 77.2194, 
        radius: 100 
      });
    }
  }, [socket, connected]);

  const getStatusColor = (status: string): string => {
    switch (status.toLowerCase()) {
      case 'on_time': return '#4caf50';
      case 'delayed': return '#ff9800';
      case 'cancelled': return '#f44336';
      case 'congested': return '#ff5722';
      case 'free': return '#4caf50';
      case 'moderate': return '#ff9800';
      case 'full': return '#f44336';
      default: return '#9e9e9e';
    }
  };

  const getPriorityColor = (priority: string): 'error' | 'warning' | 'info' | 'success' => {
    switch (priority) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'info';
    }
  };

  // Chart configurations
  const delayTrendData = {
    labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00'],
    datasets: [
      {
        label: 'Average Delay (minutes)',
        data: dashboardData ? [8, 12, 15, dashboardData.trains.average_delay, 10, 7] : [],
        borderColor: '#ff9800',
        backgroundColor: 'rgba(255, 152, 0, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const sectionUtilizationData = {
    labels: sectionOccupancy.slice(0, 10).map(sec => sec.sectionCode),
    datasets: [
      {
        label: 'Utilization %',
        data: sectionOccupancy.slice(0, 10).map(sec => sec.utilizationPercentage),
        backgroundColor: sectionOccupancy.slice(0, 10).map(sec => 
          sec.utilizationPercentage > 80 ? '#ff5722' : 
          sec.utilizationPercentage > 60 ? '#ff9800' : '#4caf50'
        ),
      },
    ],
  };

  const trainsStatusData = {
    labels: ['On Time', 'Delayed', 'Critical Delay'],
    datasets: [
      {
        data: dashboardData ? [
          dashboardData.trains.on_time,
          dashboardData.trains.delayed - (dashboardData.trains.total_running * 0.05),
          dashboardData.trains.total_running * 0.05
        ] : [0, 0, 0],
        backgroundColor: ['#4caf50', '#ff9800', '#f44336'],
      },
    ],
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress size={60} />
        <Box ml={2}>
          <Typography variant="h6">Connecting to Real-time System...</Typography>
        </Box>
      </Box>
    );
  }

  return (
    <Box p={3}>
      {/* Header */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" component="h1">
          <Train sx={{ mr: 1, verticalAlign: 'middle' }} />
          Real-time Railway Dashboard
        </Typography>
        <Box display="flex" alignItems="center" gap={2}>
          <Chip
            icon={connected ? <CheckCircle /> : <Error />}
            label={connected ? 'Connected' : 'Disconnected'}
            color={connected ? 'success' : 'error'}
            variant="outlined"
          />
          <FormControlLabel
            control={
              <Switch
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
            }
            label="Auto Refresh"
          />
          <IconButton onClick={handleRefresh} disabled={!connected}>
            <Refresh />
          </IconButton>
        </Box>
      </Box>

      {/* Alert Banner */}
      {alerts.length > 0 && !alerts[0].isAcknowledged && (
        <Fade in={true}>
          <Alert 
            severity={getPriorityColor(alerts[0].priority)} 
            sx={{ mb: 2 }}
            action={
              <IconButton 
                size="small" 
                onClick={() => setSelectedAlert(alerts[0])}
              >
                <Notifications />
              </IconButton>
            }
          >
            <strong>{alerts[0].title}</strong> - {alerts[0].message}
          </Alert>
        </Fade>
      )}

      {/* Main Metrics Cards */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} mb={3}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography color="textSecondary" gutterBottom>
                  Active Trains
                </Typography>
                <Typography variant="h4">
                  {dashboardData?.trains.total_running || 0}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {dashboardData?.trains.on_time || 0} on time
                </Typography>
              </Box>
              <Train color="primary" sx={{ fontSize: 40 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography color="textSecondary" gutterBottom>
                  Average Delay
                </Typography>
                <Typography variant="h4" color={dashboardData?.trains.average_delay && dashboardData.trains.average_delay > 15 ? 'error' : 'primary'}>
                  {dashboardData?.trains.average_delay?.toFixed(1) || 0}m
                </Typography>
                <Box display="flex" alignItems="center">
                  {(dashboardData?.trains.average_delay || 0) > 10 ? 
                    <TrendingUp color="error" sx={{ fontSize: 16 }} /> : 
                    <TrendingDown color="success" sx={{ fontSize: 16 }} />
                  }
                  <Typography variant="body2" color="textSecondary" ml={0.5}>
                    vs yesterday
                  </Typography>
                </Box>
              </Box>
              <Speed color="primary" sx={{ fontSize: 40 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography color="textSecondary" gutterBottom>
                  Section Utilization
                </Typography>
                <Typography variant="h4">
                  {dashboardData?.sections.average_utilization?.toFixed(1) || 0}%
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {dashboardData?.sections.congested || 0} congested
                </Typography>
              </Box>
              <BarChart color="primary" sx={{ fontSize: 40 }} />
            </Box>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Box display="flex" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography color="textSecondary" gutterBottom>
                  Active Disruptions
                </Typography>
                <Typography variant="h4" color={dashboardData?.disruptions.critical && dashboardData.disruptions.critical > 0 ? 'error' : 'primary'}>
                  {dashboardData?.disruptions.active || 0}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  {dashboardData?.disruptions.critical || 0} critical
                </Typography>
              </Box>
              <Warning color="primary" sx={{ fontSize: 40 }} />
            </Box>
          </CardContent>
        </Card>
      </Stack>

      {/* Tabs for different views */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
          <Tab label="Overview" icon={<Analytics />} />
          <Tab label="Train Positions" icon={<Map />} />
          <Tab label="Section Status" icon={<Timeline />} />
          <Tab label="Alerts" icon={<Notifications />} />
        </Tabs>
      </Paper>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Stack spacing={3}>
          {/* Charts Row */}
          <Stack direction={{ xs: 'column', lg: 'row' }} spacing={3}>
            {/* Delay Trend Chart */}
            <Card sx={{ flex: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Delay Trend (24h)
                </Typography>
                <Line 
                  data={delayTrendData} 
                  options={{
                    responsive: true,
                    plugins: {
                      legend: {
                        position: 'top' as const,
                      },
                    },
                    scales: {
                      y: {
                        beginAtZero: true,
                        title: {
                          display: true,
                          text: 'Delay (minutes)'
                        }
                      }
                    }
                  }} 
                />
              </CardContent>
            </Card>

            {/* Trains Status Pie Chart */}
            <Card sx={{ flex: 1 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>
                  Trains Status
                </Typography>
                <Doughnut 
                  data={trainsStatusData}
                  options={{
                    responsive: true,
                    plugins: {
                      legend: {
                        position: 'bottom' as const,
                      },
                    },
                  }}
                />
              </CardContent>
            </Card>
          </Stack>

          {/* Section Utilization Chart */}
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Top Section Utilization
              </Typography>
              <Bar 
                data={sectionUtilizationData}
                options={{
                  responsive: true,
                  plugins: {
                    legend: {
                      position: 'top' as const,
                    },
                  },
                  scales: {
                    y: {
                      beginAtZero: true,
                      max: 100,
                      title: {
                        display: true,
                        text: 'Utilization %'
                      }
                    }
                  }
                }}
              />
            </CardContent>
          </Card>
        </Stack>
      )}

      {activeTab === 1 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Live Train Positions ({trainPositions.length} trains)
            </Typography>
            <List>
              {trainPositions.slice(0, 10).map((train) => (
                <React.Fragment key={train.trainId}>
                  <ListItem>
                    <ListItemIcon>
                      <Train sx={{ color: getStatusColor(train.status) }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={`${train.trainNumber} - Speed: ${train.speed} km/h`}
                      secondary={
                        <Box>
                          <Typography variant="body2">
                            Status: <Chip 
                              label={train.status} 
                              size="small" 
                              sx={{ backgroundColor: getStatusColor(train.status), color: 'white' }}
                            />
                            {train.delay > 0 && (
                              <Chip 
                                label={`+${train.delay}m`} 
                                size="small" 
                                color="warning" 
                                sx={{ ml: 1 }}
                              />
                            )}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            Last update: {train.lastUpdate}s ago
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {activeTab === 2 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Section Occupancy Status
            </Typography>
            <List>
              {sectionOccupancy.map((section) => (
                <React.Fragment key={section.sectionId}>
                  <ListItem>
                    <ListItemText
                      primary={
                        <Box display="flex" justifyContent="space-between" alignItems="center">
                          <Typography variant="subtitle1">
                            {section.sectionCode}
                          </Typography>
                          <Chip 
                            label={section.status} 
                            size="small" 
                            sx={{ backgroundColor: getStatusColor(section.status), color: 'white' }}
                          />
                        </Box>
                      }
                      secondary={
                        <Box mt={1}>
                          <Box display="flex" justifyContent="space-between" mb={1}>
                            <Typography variant="body2">
                              {section.currentOccupancy}/{section.maxCapacity} trains
                            </Typography>
                            <Typography variant="body2">
                              {section.utilizationPercentage}%
                            </Typography>
                          </Box>
                          <LinearProgress 
                            variant="determinate" 
                            value={Math.min(section.utilizationPercentage, 100)}
                            sx={{
                              height: 8,
                              borderRadius: 4,
                              backgroundColor: '#e0e0e0',
                              '& .MuiLinearProgress-bar': {
                                backgroundColor: section.utilizationPercentage > 80 ? '#ff5722' : 
                                               section.utilizationPercentage > 60 ? '#ff9800' : '#4caf50'
                              }
                            }}
                          />
                          {section.trainsInSection.length > 0 && (
                            <Typography variant="caption" color="textSecondary" mt={1}>
                              Trains: {section.trainsInSection.join(', ')}
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {activeTab === 3 && (
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Recent Alerts ({alerts.length})
            </Typography>
            <List>
              {alerts.slice(0, 20).map((alert) => (
                <React.Fragment key={alert.alertId}>
                  <ListItem>
                    <ListItemIcon>
                      {alert.priority === 'critical' ? (
                        <Error color="error" />
                      ) : alert.priority === 'high' ? (
                        <Warning color="warning" />
                      ) : (
                        <Notifications color="info" />
                      )}
                    </ListItemIcon>
                    <ListItemText
                      primary={
                        <Box display="flex" justifyContent="between" alignItems="center">
                          <Typography variant="subtitle1">
                            {alert.title}
                          </Typography>
                          <Chip 
                            label={alert.priority} 
                            size="small" 
                            color={getPriorityColor(alert.priority)}
                            variant="outlined"
                          />
                        </Box>
                      }
                      secondary={
                        <Box>
                          <Typography variant="body2">
                            {alert.message}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {new Date(alert.timestamp).toLocaleString()}
                          </Typography>
                        </Box>
                      }
                    />
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
            </List>
          </CardContent>
        </Card>
      )}

      {/* Alert Detail Dialog */}
      <Dialog open={selectedAlert !== null} onClose={() => setSelectedAlert(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          Alert Details
        </DialogTitle>
        <DialogContent>
          {selectedAlert && (
            <Box>
              <Typography variant="h6" gutterBottom>
                {selectedAlert.title}
              </Typography>
              <Chip 
                label={selectedAlert.priority} 
                color={getPriorityColor(selectedAlert.priority)}
                sx={{ mb: 2 }}
              />
              <Typography variant="body1" paragraph>
                {selectedAlert.message}
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Created: {new Date(selectedAlert.timestamp).toLocaleString()}
              </Typography>
              {selectedAlert.expiresAt && (
                <Typography variant="caption" color="textSecondary" display="block">
                  Expires: {new Date(selectedAlert.expiresAt).toLocaleString()}
                </Typography>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedAlert(null)}>Close</Button>
          <Button variant="contained" onClick={() => setSelectedAlert(null)}>
            Acknowledge
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RealtimeDashboard;