// Simplified What-If Simulator Component for Railways AI System
// Allows testing scenarios and route optimization

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Slider,
  Switch,
  FormControlLabel,
  Stack,
  Paper
} from '@mui/material';
import {
  PlayArrow,
  RestartAlt,
  Timeline,
  TrendingUp,
  Warning,
  CheckCircle,
  ExpandMore,
  Analytics,
  Insights
} from '@mui/icons-material';
import { Line, Bar } from 'react-chartjs-2';

interface SimulationScenario {
  id: string;
  name: string;
  description: string;
  parameters: {
    trainCount: number;
    delayFactor: number;
    disruptionProbability: number;
    routeOptimization: boolean;
    weatherConditions: 'normal' | 'rain' | 'fog' | 'storm';
    maintenanceWindows: number;
  };
  results?: SimulationResults;
}

interface SimulationResults {
  totalDelay: number;
  onTimePerformance: number;
  sectionUtilization: number;
  passengerImpact: number;
  fuelConsumption: number;
  recommendations: string[];
  timeline: TimelineEvent[];
  comparison: ComparisonMetrics;
}

interface TimelineEvent {
  time: string;
  event: string;
  type: 'normal' | 'warning' | 'critical';
  trainId?: string;
}

interface ComparisonMetrics {
  baselineDelay: number;
  optimizedDelay: number;
  improvement: number;
  costSavings: number;
}

const WhatIfSimulator: React.FC = () => {
  const [activeScenario, setActiveScenario] = useState<SimulationScenario | null>(null);
  const [scenarios, setScenarios] = useState<SimulationScenario[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [simulationDialog, setSimulationDialog] = useState(false);

  const steps = ['Configure Parameters', 'Run Simulation', 'Analyze Results'];

  const predefinedScenarios: SimulationScenario[] = [
    {
      id: 'peak_hour',
      name: 'Peak Hour Rush',
      description: 'Simulate heavy traffic during morning peak hours',
      parameters: {
        trainCount: 25,
        delayFactor: 1.5,
        disruptionProbability: 0.15,
        routeOptimization: true,
        weatherConditions: 'normal',
        maintenanceWindows: 0
      }
    },
    {
      id: 'weather_disruption',
      name: 'Severe Weather Impact',
      description: 'Test system resilience during storm conditions',
      parameters: {
        trainCount: 18,
        delayFactor: 2.2,
        disruptionProbability: 0.35,
        routeOptimization: true,
        weatherConditions: 'storm',
        maintenanceWindows: 1
      }
    },
    {
      id: 'maintenance_window',
      name: 'Planned Maintenance',
      description: 'Optimize routes during scheduled maintenance',
      parameters: {
        trainCount: 15,
        delayFactor: 1.2,
        disruptionProbability: 0.08,
        routeOptimization: true,
        weatherConditions: 'normal',
        maintenanceWindows: 3
      }
    },
    {
      id: 'emergency_scenario',
      name: 'Emergency Response',
      description: 'Critical infrastructure failure simulation',
      parameters: {
        trainCount: 20,
        delayFactor: 3.0,
        disruptionProbability: 0.45,
        routeOptimization: true,
        weatherConditions: 'normal',
        maintenanceWindows: 0
      }
    }
  ];

  useEffect(() => {
    setScenarios(predefinedScenarios);
  }, []);

  const createNewScenario = (): SimulationScenario => {
    return {
      id: `custom_${Date.now()}`,
      name: 'Custom Scenario',
      description: 'User-defined simulation parameters',
      parameters: {
        trainCount: 20,
        delayFactor: 1.0,
        disruptionProbability: 0.1,
        routeOptimization: true,
        weatherConditions: 'normal',
        maintenanceWindows: 0
      }
    };
  };

  const runSimulation = async (scenario: SimulationScenario) => {
    setIsRunning(true);
    setProgress(0);
    setCurrentStep(1);

    // Simulate progress
    for (let i = 0; i <= 100; i += 5) {
      await new Promise(resolve => setTimeout(resolve, 100));
      setProgress(i);
    }

    // Generate mock results based on parameters
    const results = generateSimulationResults(scenario);
    
    const updatedScenario = { ...scenario, results };
    setActiveScenario(updatedScenario);
    
    // Update scenarios list
    setScenarios(prev => prev.map(s => s.id === scenario.id ? updatedScenario : s));
    
    setIsRunning(false);
    setCurrentStep(2);
    setShowResults(true);
  };

  const generateSimulationResults = (scenario: SimulationScenario): SimulationResults => {
    const { parameters } = scenario;
    
    // Base calculations with some randomness
    const baseDelay = parameters.trainCount * parameters.delayFactor * (1 + Math.random() * 0.3);
    const optimizationFactor = parameters.routeOptimization ? 0.7 : 1.0;
    const weatherImpact = parameters.weatherConditions === 'storm' ? 1.8 : 
                         parameters.weatherConditions === 'rain' ? 1.3 :
                         parameters.weatherConditions === 'fog' ? 1.2 : 1.0;
    
    const totalDelay = baseDelay * optimizationFactor * weatherImpact;
    const onTimePerformance = Math.max(60, 95 - (totalDelay / 10));
    const sectionUtilization = Math.min(95, 60 + parameters.trainCount * 1.5);
    const passengerImpact = totalDelay * parameters.trainCount * 85;
    const fuelConsumption = parameters.trainCount * 120 * (1 + totalDelay / 100);
    
    const recommendations = [
      totalDelay > 20 ? 'Consider implementing dynamic route optimization' : null,
      sectionUtilization > 80 ? 'Add extra capacity during peak hours' : null,
      parameters.weatherConditions !== 'normal' ? 'Activate weather contingency protocols' : null,
      onTimePerformance < 85 ? 'Review scheduling to reduce conflicts' : null,
      parameters.maintenanceWindows > 2 ? 'Optimize maintenance scheduling' : null
    ].filter(Boolean) as string[];

    const timeline: TimelineEvent[] = [
      { time: '00:05', event: 'Simulation started', type: 'normal' },
      { time: '00:15', event: 'Peak traffic detected', type: 'warning' },
      { time: '00:32', event: 'Route optimization applied', type: 'normal' },
      { time: '00:45', event: 'Delay threshold exceeded', type: 'critical', trainId: '12001' },
      { time: '01:20', event: 'Alternative route activated', type: 'normal' },
      { time: '01:45', event: 'Performance stabilized', type: 'normal' }
    ];

    const comparison: ComparisonMetrics = {
      baselineDelay: baseDelay,
      optimizedDelay: totalDelay,
      improvement: ((baseDelay - totalDelay) / baseDelay) * 100,
      costSavings: (baseDelay - totalDelay) * 1500 // Cost per minute of delay
    };

    return {
      totalDelay,
      onTimePerformance,
      sectionUtilization,
      passengerImpact,
      fuelConsumption,
      recommendations,
      timeline,
      comparison
    };
  };

  const resetSimulation = () => {
    setActiveScenario(null);
    setIsRunning(false);
    setProgress(0);
    setShowResults(false);
    setCurrentStep(0);
  };

  const ScenarioCard: React.FC<{ scenario: SimulationScenario; onSelect: () => void }> = ({ scenario, onSelect }) => (
    <Card sx={{ mb: 2, cursor: 'pointer', '&:hover': { boxShadow: 4 } }} onClick={onSelect}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          {scenario.name}
        </Typography>
        <Typography variant="body2" color="textSecondary" paragraph>
          {scenario.description}
        </Typography>
        <Box display="flex" gap={1} flexWrap="wrap">
          <Chip size="small" label={`${scenario.parameters.trainCount} trains`} />
          <Chip size="small" label={scenario.parameters.weatherConditions} color="primary" />
          <Chip size="small" label={scenario.parameters.routeOptimization ? 'Optimized' : 'Standard'} 
                color={scenario.parameters.routeOptimization ? 'success' : 'default'} />
        </Box>
        {scenario.results && (
          <Box mt={1}>
            <Chip size="small" label={`${scenario.results.onTimePerformance.toFixed(1)}% on-time`} 
                  color={scenario.results.onTimePerformance > 90 ? 'success' : 
                         scenario.results.onTimePerformance > 80 ? 'warning' : 'error'} />
          </Box>
        )}
      </CardContent>
    </Card>
  );

  const ParameterControls: React.FC<{ scenario: SimulationScenario; onChange: (scenario: SimulationScenario) => void }> = ({ scenario, onChange }) => (
    <Box>
      <Typography variant="h6" gutterBottom>Simulation Parameters</Typography>
      
      <Stack spacing={3}>
        <Box>
          <Typography gutterBottom>Train Count: {scenario.parameters.trainCount}</Typography>
          <Slider
            value={scenario.parameters.trainCount}
            onChange={(_, value) => onChange({
              ...scenario,
              parameters: { ...scenario.parameters, trainCount: value as number }
            })}
            min={5}
            max={50}
            marks
            valueLabelDisplay="auto"
          />
        </Box>

        <Box>
          <Typography gutterBottom>Delay Factor: {scenario.parameters.delayFactor.toFixed(1)}</Typography>
          <Slider
            value={scenario.parameters.delayFactor}
            onChange={(_, value) => onChange({
              ...scenario,
              parameters: { ...scenario.parameters, delayFactor: value as number }
            })}
            min={0.5}
            max={3.0}
            step={0.1}
            marks
            valueLabelDisplay="auto"
          />
        </Box>

        <FormControl fullWidth>
          <InputLabel>Weather Conditions</InputLabel>
          <Select
            value={scenario.parameters.weatherConditions}
            onChange={(e) => onChange({
              ...scenario,
              parameters: { ...scenario.parameters, weatherConditions: e.target.value as any }
            })}
          >
            <MenuItem value="normal">Normal</MenuItem>
            <MenuItem value="rain">Rain</MenuItem>
            <MenuItem value="fog">Fog</MenuItem>
            <MenuItem value="storm">Storm</MenuItem>
          </Select>
        </FormControl>

        <FormControlLabel
          control={
            <Switch
              checked={scenario.parameters.routeOptimization}
              onChange={(e) => onChange({
                ...scenario,
                parameters: { ...scenario.parameters, routeOptimization: e.target.checked }
              })}
            />
          }
          label="Enable Route Optimization"
        />

        <Box>
          <Typography gutterBottom>Maintenance Windows: {scenario.parameters.maintenanceWindows}</Typography>
          <Slider
            value={scenario.parameters.maintenanceWindows}
            onChange={(_, value) => onChange({
              ...scenario,
              parameters: { ...scenario.parameters, maintenanceWindows: value as number }
            })}
            min={0}
            max={5}
            marks
            valueLabelDisplay="auto"
          />
        </Box>
      </Stack>
    </Box>
  );

  const ResultsDisplay: React.FC<{ results: SimulationResults }> = ({ results }) => {
    const chartData = {
      labels: ['Baseline', 'Optimized'],
      datasets: [
        {
          label: 'Average Delay (minutes)',
          data: [results.comparison.baselineDelay, results.comparison.optimizedDelay],
          backgroundColor: ['#ff6b6b', '#4ecdc4'],
        },
      ],
    };

    return (
      <Box>
        <Typography variant="h6" gutterBottom>Simulation Results</Typography>
        
        <Box display="flex" gap={2} mb={3}>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography variant="h4" color="primary">
                {results.onTimePerformance.toFixed(1)}%
              </Typography>
              <Typography variant="subtitle1">On-Time Performance</Typography>
            </CardContent>
          </Card>
          <Card sx={{ flex: 1 }}>
            <CardContent>
              <Typography variant="h4" color="error">
                {results.totalDelay.toFixed(1)}min
              </Typography>
              <Typography variant="subtitle1">Average Delay</Typography>
            </CardContent>
          </Card>
        </Box>

        <Accordion>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle1">Performance Comparison</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box height={200}>
              <Bar data={chartData} options={{ responsive: true, maintainAspectRatio: false }} />
            </Box>
            <Typography variant="body2" color="success.main" mt={2}>
              Improvement: {results.comparison.improvement.toFixed(1)}%
            </Typography>
            <Typography variant="body2" color="primary">
              Cost Savings: ₹{results.comparison.costSavings.toLocaleString()}
            </Typography>
          </AccordionDetails>
        </Accordion>

        <Accordion>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle1">AI Recommendations</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <List>
              {results.recommendations.map((rec, index) => (
                <ListItem key={index}>
                  <ListItemIcon>
                    <Insights color="primary" />
                  </ListItemIcon>
                  <ListItemText primary={rec} />
                </ListItem>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>

        <Accordion>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle1">Timeline</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <List>
              {results.timeline.map((event, index) => (
                <ListItem key={index}>
                  <ListItemIcon>
                    {event.type === 'critical' ? <Warning color="error" /> :
                     event.type === 'warning' ? <Warning color="warning" /> :
                     <CheckCircle color="success" />}
                  </ListItemIcon>
                  <ListItemText 
                    primary={event.event}
                    secondary={`${event.time}${event.trainId ? ` - Train ${event.trainId}` : ''}`}
                  />
                </ListItem>
              ))}
            </List>
          </AccordionDetails>
        </Accordion>
      </Box>
    );
  };

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        <Analytics sx={{ mr: 1, verticalAlign: 'middle' }} />
        What-If Simulator
      </Typography>
      
      <Typography variant="body1" color="textSecondary" paragraph>
        Test different scenarios and analyze their impact on railway operations
      </Typography>

      <Box display="flex" gap={3}>
        {/* Scenario Selection */}
        <Box sx={{ width: '400px' }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Available Scenarios</Typography>
              
              {scenarios.map((scenario) => (
                <ScenarioCard 
                  key={scenario.id} 
                  scenario={scenario} 
                  onSelect={() => {
                    setActiveScenario(scenario);
                    setSimulationDialog(true);
                  }} 
                />
              ))}
              
              <Button
                variant="outlined"
                fullWidth
                startIcon={<Timeline />}
                onClick={() => {
                  const newScenario = createNewScenario();
                  setActiveScenario(newScenario);
                  setSimulationDialog(true);
                }}
              >
                Create Custom Scenario
              </Button>
            </CardContent>
          </Card>
        </Box>

        {/* Main Content */}
        <Box sx={{ flex: 1 }}>
          {activeScenario?.results ? (
            <Card>
              <CardContent>
                <ResultsDisplay results={activeScenario.results} />
                <Box mt={3} display="flex" gap={2}>
                  <Button 
                    variant="contained" 
                    startIcon={<RestartAlt />}
                    onClick={() => runSimulation(activeScenario)}
                  >
                    Re-run Simulation
                  </Button>
                  <Button 
                    variant="outlined"
                    onClick={() => setSimulationDialog(true)}
                  >
                    Modify Parameters
                  </Button>
                </Box>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent>
                <Box textAlign="center" py={4}>
                  <Analytics sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                  <Typography variant="h6" color="textSecondary">
                    Select a scenario to begin simulation
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Choose from predefined scenarios or create your own custom simulation
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          )}
        </Box>
      </Box>

      {/* Simulation Dialog */}
      <Dialog open={simulationDialog} onClose={() => setSimulationDialog(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {activeScenario?.name || 'New Scenario'}
        </DialogTitle>
        <DialogContent>
          {activeScenario && (
            <ParameterControls 
              scenario={activeScenario} 
              onChange={setActiveScenario} 
            />
          )}

          {isRunning && (
            <Box textAlign="center" py={4}>
              <Typography variant="h6" gutterBottom>
                Running Simulation...
              </Typography>
              <Box sx={{ width: '100%', mt: 2 }}>
                <Typography variant="body2" color="textSecondary">
                  Progress: {progress}%
                </Typography>
                <Box sx={{ 
                  width: '100%', 
                  bgcolor: 'grey.300', 
                  borderRadius: 1,
                  height: 8,
                  mt: 1
                }}>
                  <Box sx={{ 
                    width: `${progress}%`, 
                    bgcolor: 'primary.main',
                    height: '100%',
                    borderRadius: 1,
                    transition: 'width 0.3s ease'
                  }} />
                </Box>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSimulationDialog(false)}>Close</Button>
          {!isRunning && (
            <Button 
              variant="contained" 
              startIcon={<PlayArrow />}
              onClick={() => activeScenario && runSimulation(activeScenario)}
              disabled={isRunning}
            >
              Run Simulation
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default WhatIfSimulator;