// Performance Analytics Component for Railways AI System
// Advanced metrics with before/after comparisons and optimization impact measurement

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Tabs,
  Tab,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  ToggleButton,
  ToggleButtonGroup,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Alert,
  Divider,
  LinearProgress,
  CircularProgress,
  Tooltip,
  IconButton
} from '@mui/material';
import {
  TrendingUp,
  TrendingDown,
  Analytics,
  Timeline,
  Speed,
  Assessment,
  ExpandMore,
  Download,
  Refresh,
  CompareArrows,
  Schedule,
  Train,
  Route,
  MonetizationOn,
  EmojiPeople,
  Engineering,
  BarChart,
  ShowChart,
  PieChart,
  TableChart,
  Compare,
  FilterList,
  DateRange,
  Insights,
  Star,
  CheckCircle,
  Warning,
  Info
} from '@mui/icons-material';
import { Line, Bar, Doughnut, Radar } from 'react-chartjs-2';
import '../utils/chartConfig';
import { DatePicker as MuiDatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

interface PerformanceMetrics {
  onTimePerformance: number;
  averageDelay: number;
  sectionUtilization: number;
  passengerSatisfaction: number;
  fuelEfficiency: number;
  costSavings: number;
  systemReliability: number;
  maintenanceEfficiency: number;
}

interface ComparisonData {
  baseline: PerformanceMetrics;
  optimized: PerformanceMetrics;
  improvement: { [key: string]: number };
  period: string;
}

interface TrendData {
  timestamps: string[];
  metrics: { [key: string]: number[] };
}

interface OptimizationImpact {
  id: string;
  name: string;
  implementedDate: string;
  description: string;
  expectedImpact: { [key: string]: number };
  actualImpact: { [key: string]: number };
  confidence: number;
  status: 'active' | 'testing' | 'completed';
}

const PerformanceAnalytics: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [timeRange, setTimeRange] = useState('7d');
  const [comparisonMode, setComparisonMode] = useState('vs_baseline');
  const [selectedMetric, setSelectedMetric] = useState('onTimePerformance');
  const [chartType, setChartType] = useState('line');
  const [loading, setLoading] = useState(true);
  
  const [currentMetrics, setCurrentMetrics] = useState<PerformanceMetrics | null>(null);
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [optimizationImpacts, setOptimizationImpacts] = useState<OptimizationImpact[]>([]);

  useEffect(() => {
    loadPerformanceData();
  }, [timeRange, comparisonMode]);

  const loadPerformanceData = () => {
    setLoading(true);
    
    // Simulate API calls
    setTimeout(() => {
      setCurrentMetrics(generateCurrentMetrics());
      setComparisonData(generateComparisonData());
      setTrendData(generateTrendData());
      setOptimizationImpacts(generateOptimizationImpacts());
      setLoading(false);
    }, 1000);
  };

  const generateCurrentMetrics = (): PerformanceMetrics => ({
    onTimePerformance: 87.3,
    averageDelay: 4.2,
    sectionUtilization: 74.8,
    passengerSatisfaction: 8.1,
    fuelEfficiency: 92.4,
    costSavings: 1250000,
    systemReliability: 96.7,
    maintenanceEfficiency: 83.9
  });

  const generateComparisonData = (): ComparisonData => {
    const baseline: PerformanceMetrics = {
      onTimePerformance: 79.2,
      averageDelay: 7.8,
      sectionUtilization: 68.3,
      passengerSatisfaction: 7.1,
      fuelEfficiency: 85.7,
      costSavings: 0,
      systemReliability: 91.2,
      maintenanceEfficiency: 76.4
    };

    const optimized = generateCurrentMetrics();

    const improvement: { [key: string]: number } = {};
    Object.keys(baseline).forEach(key => {
      const baseValue = baseline[key as keyof PerformanceMetrics];
      const optimizedValue = optimized[key as keyof PerformanceMetrics];
      
      if (key === 'averageDelay') {
        improvement[key] = ((baseValue - optimizedValue) / baseValue) * 100;
      } else {
        improvement[key] = ((optimizedValue - baseValue) / baseValue) * 100;
      }
    });

    return {
      baseline,
      optimized,
      improvement,
      period: '30 days'
    };
  };

  const generateTrendData = (): TrendData => {
    const days = parseInt(timeRange.replace('d', ''));
    const timestamps = Array.from({ length: days }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (days - 1 - i));
      return date.toISOString().split('T')[0];
    });

    const baseValue = 80;
    const trends: { [key: string]: number[] } = {
      onTimePerformance: [],
      averageDelay: [],
      sectionUtilization: [],
      passengerSatisfaction: []
    };

    for (let i = 0; i < days; i++) {
      const variation = (Math.random() - 0.5) * 10;
      const trend = i * 0.2; // Gradual improvement
      
      trends.onTimePerformance.push(baseValue + trend + variation);
      trends.averageDelay.push(Math.max(0, 8 - trend * 0.05 + variation * 0.2));
      trends.sectionUtilization.push(70 + trend * 0.3 + variation);
      trends.passengerSatisfaction.push(Math.min(10, 7 + trend * 0.05 + variation * 0.1));
    }

    return {
      timestamps,
      metrics: trends
    };
  };

  const generateOptimizationImpacts = (): OptimizationImpact[] => [
    {
      id: 'opt_001',
      name: 'Dynamic Route Optimization',
      implementedDate: '2024-01-15',
      description: 'AI-powered real-time route optimization based on traffic patterns',
      expectedImpact: {
        onTimePerformance: 8.5,
        averageDelay: -25.0,
        fuelEfficiency: 12.0
      },
      actualImpact: {
        onTimePerformance: 10.2,
        averageDelay: -28.3,
        fuelEfficiency: 14.7
      },
      confidence: 0.94,
      status: 'active'
    },
    {
      id: 'opt_002',
      name: 'Predictive Maintenance Scheduling',
      implementedDate: '2024-02-01',
      description: 'ML-based maintenance prediction to reduce downtime',
      expectedImpact: {
        systemReliability: 6.2,
        maintenanceEfficiency: 15.8,
        costSavings: 850000
      },
      actualImpact: {
        systemReliability: 5.9,
        maintenanceEfficiency: 18.2,
        costSavings: 950000
      },
      confidence: 0.88,
      status: 'active'
    },
    {
      id: 'opt_003',
      name: 'Passenger Flow Management',
      implementedDate: '2024-02-15',
      description: 'Optimized passenger distribution across platforms',
      expectedImpact: {
        passengerSatisfaction: 12.5,
        sectionUtilization: 8.3
      },
      actualImpact: {
        passengerSatisfaction: 14.1,
        sectionUtilization: 9.5
      },
      confidence: 0.91,
      status: 'testing'
    }
  ];

  const getMetricIcon = (metric: string) => {
    const icons = {
      onTimePerformance: <Schedule />,
      averageDelay: <Timeline />,
      sectionUtilization: <BarChart />,
      passengerSatisfaction: <EmojiPeople />,
      fuelEfficiency: <Engineering />,
      costSavings: <MonetizationOn />,
      systemReliability: <CheckCircle />,
      maintenanceEfficiency: <Engineering />
    };
    return icons[metric as keyof typeof icons] || <Analytics />;
  };

  const getMetricColor = (improvement: number) => {
    if (improvement > 10) return 'success';
    if (improvement > 5) return 'info';
    if (improvement > 0) return 'warning';
    return 'error';
  };

  const formatMetricValue = (key: string, value: number) => {
    switch (key) {
      case 'onTimePerformance':
      case 'sectionUtilization':
      case 'fuelEfficiency':
      case 'systemReliability':
      case 'maintenanceEfficiency':
        return `${value.toFixed(1)}%`;
      case 'averageDelay':
        return `${value.toFixed(1)} min`;
      case 'passengerSatisfaction':
        return `${value.toFixed(1)}/10`;
      case 'costSavings':
        return `₹${(value / 1000000).toFixed(1)}M`;
      default:
        return value.toFixed(1);
    }
  };

  const MetricsOverview: React.FC = () => {
    if (!currentMetrics || !comparisonData) return <CircularProgress />;

    return (
      <Box display="flex" flexWrap="wrap" gap={2}>
        {Object.entries(currentMetrics).map(([key, value]) => {
          const improvement = comparisonData.improvement[key];
          const isPositive = key === 'averageDelay' ? improvement > 0 : improvement > 0;
          
          return (
            <Card key={key} sx={{ minWidth: '280px', flex: '1 1 280px' }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                  <Box>
                    <Typography variant="h4" color="primary">
                      {formatMetricValue(key, value)}
                    </Typography>
                    <Typography variant="subtitle2" color="textSecondary">
                      {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </Typography>
                  </Box>
                  {getMetricIcon(key)}
                </Box>
                
                <Box mt={2} display="flex" alignItems="center" gap={1}>
                  {isPositive ? <TrendingUp color="success" /> : <TrendingDown color="error" />}
                  <Chip
                    label={`${improvement > 0 ? '+' : ''}${improvement.toFixed(1)}%`}
                    color={getMetricColor(Math.abs(improvement)) as any}
                    size="small"
                  />
                  <Typography variant="caption" color="textSecondary">
                    vs baseline
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          );
        })}
      </Box>
    );
  };

  const TrendAnalysis: React.FC = () => {
    if (!trendData) return <CircularProgress />;

    const chartData = {
      labels: trendData.timestamps,
      datasets: [
        {
          label: selectedMetric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
          data: trendData.metrics[selectedMetric] || [],
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          tension: 0.1,
        },
      ],
    };

    const chartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top' as const,
        },
        title: {
          display: true,
          text: `${selectedMetric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())} Trend`,
        },
      },
      scales: {
        y: {
          beginAtZero: selectedMetric !== 'passengerSatisfaction',
        },
      },
    };

    return (
      <Box>
        <Box mb={3} display="flex" gap={2} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Metric</InputLabel>
            <Select
              value={selectedMetric}
              onChange={(e) => setSelectedMetric(e.target.value)}
            >
              <MenuItem value="onTimePerformance">On-Time Performance</MenuItem>
              <MenuItem value="averageDelay">Average Delay</MenuItem>
              <MenuItem value="sectionUtilization">Section Utilization</MenuItem>
              <MenuItem value="passengerSatisfaction">Passenger Satisfaction</MenuItem>
            </Select>
          </FormControl>
          
          <ToggleButtonGroup
            value={chartType}
            exclusive
            onChange={(_, newType) => newType && setChartType(newType)}
            size="small"
          >
            <ToggleButton value="line">
              <ShowChart />
            </ToggleButton>
            <ToggleButton value="bar">
              <BarChart />
            </ToggleButton>
          </ToggleButtonGroup>
        </Box>
        
        <Card>
          <CardContent>
            <Box height={400}>
              {chartType === 'line' ? (
                <Line data={chartData} options={chartOptions} />
              ) : (
                <Bar data={chartData} options={chartOptions} />
              )}
            </Box>
          </CardContent>
        </Card>
      </Box>
    );
  };

  const ComparisonAnalysis: React.FC = () => {
    if (!comparisonData) return <CircularProgress />;

    const comparisonChartData = {
      labels: Object.keys(comparisonData.baseline).map(key => 
        key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())
      ),
      datasets: [
        {
          label: 'Baseline',
          data: Object.values(comparisonData.baseline),
          backgroundColor: 'rgba(255, 99, 132, 0.5)',
          borderColor: 'rgba(255, 99, 132, 1)',
          borderWidth: 1,
        },
        {
          label: 'Optimized',
          data: Object.values(comparisonData.optimized),
          backgroundColor: 'rgba(54, 162, 235, 0.5)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 1,
        },
      ],
    };

    return (
      <Box display="flex" gap={3}>
        <Card sx={{ flex: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Before vs After Comparison</Typography>
            <Box height={400}>
              <Bar 
                data={comparisonChartData} 
                options={{ 
                  responsive: true, 
                  maintainAspectRatio: false,
                  plugins: {
                    legend: {
                      position: 'top',
                    },
                  }
                }} 
              />
            </Box>
          </CardContent>
        </Card>
        
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Key Improvements</Typography>
            <List>
              {Object.entries(comparisonData.improvement)
                .sort(([,a], [,b]) => Math.abs(b) - Math.abs(a))
                .slice(0, 5)
                .map(([key, improvement]) => {
                  const isPositive = key === 'averageDelay' ? improvement > 0 : improvement > 0;
                  return (
                    <ListItem key={key}>
                      <ListItemIcon>
                        {isPositive ? <TrendingUp color="success" /> : <TrendingDown color="error" />}
                      </ListItemIcon>
                      <ListItemText
                        primary={key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                        secondary={
                          <Chip
                            label={`${improvement > 0 ? '+' : ''}${improvement.toFixed(1)}%`}
                            color={getMetricColor(Math.abs(improvement)) as any}
                            size="small"
                          />
                        }
                      />
                    </ListItem>
                  );
                })}
            </List>
          </CardContent>
        </Card>
      </Box>
    );
  };

  const OptimizationImpacts: React.FC = () => (
    <Box>
      <Typography variant="h6" gutterBottom>Optimization Impact Analysis</Typography>
      
      {optimizationImpacts.map((impact) => (
        <Accordion key={impact.id}>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Box display="flex" alignItems="center" gap={2} width="100%">
              <Typography variant="subtitle1">{impact.name}</Typography>
              <Chip 
                label={impact.status} 
                color={impact.status === 'active' ? 'success' : 
                       impact.status === 'testing' ? 'warning' : 'info'}
                size="small"
              />
              <Chip 
                label={`${(impact.confidence * 100).toFixed(0)}% confidence`}
                variant="outlined"
                size="small"
              />
            </Box>
          </AccordionSummary>
          
          <AccordionDetails>
            <Box display="flex" gap={3} flexWrap="wrap">
              <Box flex={1} minWidth="300px">
                <Typography variant="body2" color="textSecondary" paragraph>
                  {impact.description}
                </Typography>
                
                <Typography variant="subtitle2" gutterBottom>Implementation Date</Typography>
                <Typography variant="body2" paragraph>
                  {new Date(impact.implementedDate).toLocaleDateString()}
                </Typography>
                
                <Typography variant="subtitle2" gutterBottom>Expected vs Actual Impact</Typography>
                <Stack spacing={2}>
                  {Object.entries(impact.expectedImpact).map(([metric, expected]) => {
                    const actual = impact.actualImpact[metric] || 0;
                    const performance = (actual / expected) * 100;
                    
                    return (
                      <Box key={metric}>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                          <Typography variant="body2">
                            {metric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                          </Typography>
                          <Typography variant="body2" fontWeight="bold">
                            {expected > 0 ? '+' : ''}{expected.toFixed(1)}% → {actual > 0 ? '+' : ''}{actual.toFixed(1)}%
                          </Typography>
                        </Box>
                        <LinearProgress
                          variant="determinate"
                          value={Math.min(performance, 200)}
                          color={performance > 100 ? 'success' : performance > 80 ? 'warning' : 'error'}
                          sx={{ height: 6, borderRadius: 3 }}
                        />
                        <Typography variant="caption" color="textSecondary">
                          {performance.toFixed(0)}% of expected impact
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>
              </Box>
              
              <Box flex={1} minWidth="300px">
                <Paper sx={{ p: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>Impact Summary</Typography>
                  
                  {Object.entries(impact.actualImpact).map(([metric, value]) => (
                    <Box key={metric} display="flex" justifyContent="space-between" mb={1}>
                      <Typography variant="body2">
                        {metric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                      </Typography>
                      <Chip
                        label={`${value > 0 ? '+' : ''}${value.toFixed(1)}%`}
                        color={value > 0 ? 'success' : 'error'}
                        size="small"
                      />
                    </Box>
                  ))}
                  
                  <Divider sx={{ my: 2 }} />
                  
                  <Box display="flex" justifyContent="between" alignItems="center">
                    <Typography variant="subtitle2">Overall Performance</Typography>
                    <Box display="flex" alignItems="center" gap={1}>
                      {impact.confidence > 0.9 ? <Star color="warning" /> : <CheckCircle color="success" />}
                      <Typography variant="body2" fontWeight="bold">
                        {(impact.confidence * 100).toFixed(0)}%
                      </Typography>
                    </Box>
                  </Box>
                </Paper>
              </Box>
            </Box>
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box p={3}>
        <Typography variant="h4" gutterBottom>
          <Assessment sx={{ mr: 1, verticalAlign: 'middle' }} />
          Performance Analytics
        </Typography>
        
        <Typography variant="body1" color="textSecondary" paragraph>
          Advanced metrics analysis with before/after comparisons and optimization impact measurement
        </Typography>

        {/* Controls */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box display="flex" gap={2} flexWrap="wrap" alignItems="center">
              <Box minWidth="200px">
                <FormControl fullWidth size="small">
                  <InputLabel>Time Range</InputLabel>
                  <Select
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value)}
                  >
                    <MenuItem value="7d">Last 7 days</MenuItem>
                    <MenuItem value="30d">Last 30 days</MenuItem>
                    <MenuItem value="90d">Last 90 days</MenuItem>
                    <MenuItem value="1y">Last year</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              
              <Box minWidth="200px">
                <FormControl fullWidth size="small">
                  <InputLabel>Comparison</InputLabel>
                  <Select
                    value={comparisonMode}
                    onChange={(e) => setComparisonMode(e.target.value)}
                  >
                    <MenuItem value="vs_baseline">vs Baseline</MenuItem>
                    <MenuItem value="vs_previous">vs Previous Period</MenuItem>
                    <MenuItem value="vs_target">vs Target</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              
              <Box minWidth="150px">
                <Button
                  variant="outlined"
                  startIcon={<Refresh />}
                  onClick={loadPerformanceData}
                  disabled={loading}
                  fullWidth
                >
                  Refresh Data
                </Button>
              </Box>
              
              <Box minWidth="150px">
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  fullWidth
                >
                  Export Report
                </Button>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* Main Content */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={activeTab} onChange={(_, newValue) => setActiveTab(newValue)}>
            <Tab label="Metrics Overview" icon={<Analytics />} />
            <Tab label="Trend Analysis" icon={<Timeline />} />
            <Tab label="Before/After Comparison" icon={<CompareArrows />} />
            <Tab label="Optimization Impacts" icon={<Insights />} />
          </Tabs>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" p={4}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            {activeTab === 0 && <MetricsOverview />}
            {activeTab === 1 && <TrendAnalysis />}
            {activeTab === 2 && <ComparisonAnalysis />}
            {activeTab === 3 && <OptimizationImpacts />}
          </Box>
        )}

        {/* Performance Insights */}
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              <Insights sx={{ mr: 1, verticalAlign: 'middle' }} />
              Key Insights
            </Typography>
            
            <Box display="flex" gap={2} flexWrap="wrap">
              <Box flex={1} minWidth="300px">
                <Alert severity="success" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    <strong>Excellent Performance:</strong> On-time performance improved by 10.2% since optimization implementation, 
                    exceeding the target of 8.5% improvement.
                  </Typography>
                </Alert>
                
                <Alert severity="info" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    <strong>Cost Efficiency:</strong> AI-driven optimizations have generated ₹1.25M in cost savings, 
                    primarily through reduced fuel consumption and improved maintenance scheduling.
                  </Typography>
                </Alert>
              </Box>
              
              <Box flex={1} minWidth="300px">
                <Alert severity="warning" sx={{ mb: 2 }}>
                  <Typography variant="body2">
                    <strong>Area for Improvement:</strong> Section utilization at 74.8% suggests opportunity for 
                    better capacity optimization during peak hours.
                  </Typography>
                </Alert>
                
                <Alert severity="success">
                  <Typography variant="body2">
                    <strong>Passenger Satisfaction:</strong> Customer satisfaction increased to 8.1/10, 
                    reflecting improved service reliability and reduced delays.
                  </Typography>
                </Alert>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </LocalizationProvider>
  );
};

export default PerformanceAnalytics;