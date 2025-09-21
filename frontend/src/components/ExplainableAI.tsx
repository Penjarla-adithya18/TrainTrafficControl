// Explainable AI Component for Railways AI System
// Shows reasoning behind AI decisions with transparent explanations

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Alert,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Stepper,
  Step,
  StepLabel,
  Tooltip,
  Badge,
  Stack,
  Paper
} from '@mui/material';
import {
  ExpandMore,
  Psychology,
  TrendingUp,
  Warning,
  CheckCircle,
  Info,
  Speed,
  Route,
  Schedule,
  Analytics,
  Lightbulb,
  Visibility,
  Timeline,
  Assessment,
  ModelTraining,
  DataUsage,
  Functions,
  Engineering,
  HelpOutline,
  ThumbUp,
  ThumbDown,
  Share,
  Download
} from '@mui/icons-material';
import { Radar, Bar, Line } from 'react-chartjs-2';
import '../utils/chartConfig';

interface AIDecision {
  id: string;
  timestamp: string;
  type: 'route_optimization' | 'delay_prediction' | 'capacity_management' | 'maintenance_scheduling';
  decision: string;
  confidence: number;
  impact: 'high' | 'medium' | 'low';
  explanation: AIExplanation;
  status: 'active' | 'completed' | 'overridden';
}

interface AIExplanation {
  reasoning: string;
  factors: Factor[];
  algorithm: AlgorithmInfo;
  dataInputs: DataInput[];
  alternatives: Alternative[];
  riskAssessment: RiskAssessment;
  confidenceBreakdown: ConfidenceBreakdown;
}

interface Factor {
  name: string;
  weight: number;
  value: number;
  impact: 'positive' | 'negative' | 'neutral';
  description: string;
}

interface AlgorithmInfo {
  name: string;
  version: string;
  type: 'ml_model' | 'optimization' | 'heuristic';
  trainedOn: string;
  accuracy: number;
  parameters: { [key: string]: any };
}

interface DataInput {
  source: string;
  type: string;
  freshness: number; // minutes
  quality: number; // percentage
  influence: number; // percentage
}

interface Alternative {
  option: string;
  score: number;
  pros: string[];
  cons: string[];
  reason_not_selected: string;
}

interface RiskAssessment {
  overallRisk: 'low' | 'medium' | 'high';
  riskFactors: RiskFactor[];
  mitigation: string[];
}

interface RiskFactor {
  factor: string;
  probability: number;
  impact: number;
  description: string;
}

interface ConfidenceBreakdown {
  dataQuality: number;
  modelAccuracy: number;
  historicalPerformance: number;
  contextualFactors: number;
  overall: number;
}

const ExplainableAI: React.FC = () => {
  const [decisions, setDecisions] = useState<AIDecision[]>([]);
  const [selectedDecision, setSelectedDecision] = useState<AIDecision | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading AI decisions
    setTimeout(() => {
      setDecisions(generateMockDecisions());
      setLoading(false);
    }, 1000);
  }, []);

  const generateMockDecisions = (): AIDecision[] => [
    {
      id: 'decision_001',
      timestamp: new Date().toISOString(),
      type: 'route_optimization',
      decision: 'Redirect Train 12001 via Platform 3 to reduce congestion',
      confidence: 0.87,
      impact: 'high',
      status: 'active',
      explanation: {
        reasoning: 'Analysis shows Platform 3 route will reduce overall delay by 12 minutes while maintaining passenger comfort standards.',
        factors: [
          { name: 'Current Traffic Density', weight: 0.3, value: 0.85, impact: 'negative', description: 'High congestion detected on primary route' },
          { name: 'Alternative Route Capacity', weight: 0.25, value: 0.92, impact: 'positive', description: 'Platform 3 has adequate capacity for additional traffic' },
          { name: 'Passenger Impact', weight: 0.2, value: 0.78, impact: 'neutral', description: 'Minor increase in journey time (3 minutes)' },
          { name: 'Weather Conditions', weight: 0.15, value: 0.95, impact: 'positive', description: 'Clear weather supports optimal routing' },
          { name: 'Maintenance Schedule', weight: 0.1, value: 0.88, impact: 'positive', description: 'No planned maintenance on alternative route' }
        ],
        algorithm: {
          name: 'Dynamic Route Optimizer',
          version: '2.1.3',
          type: 'ml_model',
          trainedOn: '2023-2024 operational data',
          accuracy: 0.91,
          parameters: {
            optimization_window: '30_minutes',
            weight_delay: 0.4,
            weight_capacity: 0.35,
            weight_passenger: 0.25
          }
        },
        dataInputs: [
          { source: 'Real-time Tracking', type: 'position_data', freshness: 2, quality: 98, influence: 35 },
          { source: 'Section Sensors', type: 'occupancy_data', freshness: 1, quality: 95, influence: 30 },
          { source: 'Weather API', type: 'weather_data', freshness: 15, quality: 92, influence: 10 },
          { source: 'Schedule System', type: 'timetable_data', freshness: 0, quality: 100, influence: 25 }
        ],
        alternatives: [
          {
            option: 'Maintain current route',
            score: 0.45,
            pros: ['No passenger disruption', 'Maintains schedule'],
            cons: ['High delay risk', 'Increased congestion'],
            reason_not_selected: 'Predicted 15-minute delay with 78% probability'
          },
          {
            option: 'Route via Platform 2',
            score: 0.72,
            pros: ['Moderate capacity', 'Familiar route'],
            cons: ['Still congested', 'Limited improvement'],
            reason_not_selected: 'Only 6-minute improvement vs 12-minute with Platform 3'
          }
        ],
        riskAssessment: {
          overallRisk: 'low',
          riskFactors: [
            { factor: 'Platform switching delay', probability: 0.15, impact: 3, description: 'Brief delay during platform transition' },
            { factor: 'Passenger confusion', probability: 0.25, impact: 2, description: 'Some passengers may need guidance' }
          ],
          mitigation: [
            'Announce platform change 5 minutes in advance',
            'Deploy additional staff for passenger assistance',
            'Update mobile app with real-time notifications'
          ]
        },
        confidenceBreakdown: {
          dataQuality: 0.95,
          modelAccuracy: 0.91,
          historicalPerformance: 0.88,
          contextualFactors: 0.82,
          overall: 0.87
        }
      }
    },
    {
      id: 'decision_002',
      timestamp: new Date(Date.now() - 300000).toISOString(),
      type: 'delay_prediction',
      decision: 'Alert: Train 15032 likely to be delayed by 8-12 minutes',
      confidence: 0.92,
      impact: 'medium',
      status: 'completed',
      explanation: {
        reasoning: 'Historical patterns and current conditions indicate high probability of delay due to signal priority conflicts.',
        factors: [
          { name: 'Signal Queue Length', weight: 0.35, value: 0.78, impact: 'negative', description: '3 trains waiting at Junction B' },
          { name: 'Historical Delay Pattern', weight: 0.25, value: 0.85, impact: 'negative', description: 'This route shows 65% delay probability at this time' },
          { name: 'Current Speed Profile', weight: 0.2, value: 0.45, impact: 'negative', description: 'Train running 15% below optimal speed' },
          { name: 'Track Conditions', weight: 0.1, value: 0.92, impact: 'positive', description: 'Excellent track conditions' },
          { name: 'Driver Performance', weight: 0.1, value: 0.88, impact: 'positive', description: 'Experienced driver with good punctuality record' }
        ],
        algorithm: {
          name: 'Predictive Delay Model',
          version: '1.8.2',
          type: 'ml_model',
          trainedOn: '18 months of delay data',
          accuracy: 0.89,
          parameters: {
            prediction_horizon: '20_minutes',
            confidence_threshold: 0.8,
            update_frequency: '2_minutes'
          }
        },
        dataInputs: [
          { source: 'GPS Tracking', type: 'location_speed', freshness: 1, quality: 99, influence: 40 },
          { source: 'Signal System', type: 'signal_status', freshness: 0, quality: 97, influence: 35 },
          { source: 'Historical DB', type: 'pattern_data', freshness: 1440, quality: 88, influence: 25 }
        ],
        alternatives: [
          {
            option: 'No early warning',
            score: 0.25,
            pros: ['Avoid false alarms'],
            cons: ['No time for mitigation', 'Poor passenger experience'],
            reason_not_selected: 'High confidence prediction warrants early notification'
          }
        ],
        riskAssessment: {
          overallRisk: 'medium',
          riskFactors: [
            { factor: 'Cascade delays', probability: 0.4, impact: 6, description: 'Delay may affect connecting services' },
            { factor: 'Passenger dissatisfaction', probability: 0.7, impact: 4, description: 'Unannounced delays create negative experience' }
          ],
          mitigation: [
            'Notify passengers immediately',
            'Prepare alternative transport options',
            'Adjust connecting service schedules'
          ]
        },
        confidenceBreakdown: {
          dataQuality: 0.96,
          modelAccuracy: 0.89,
          historicalPerformance: 0.91,
          contextualFactors: 0.88,
          overall: 0.92
        }
      }
    }
  ];

  const getDecisionTypeIcon = (type: string) => {
    switch (type) {
      case 'route_optimization': return <Route />;
      case 'delay_prediction': return <Schedule />;
      case 'capacity_management': return <Assessment />;
      case 'maintenance_scheduling': return <Engineering />;
      default: return <Psychology />;
    }
  };

  const getDecisionTypeColor = (type: string) => {
    switch (type) {
      case 'route_optimization': return 'primary';
      case 'delay_prediction': return 'warning';
      case 'capacity_management': return 'info';
      case 'maintenance_scheduling': return 'success';
      default: return 'default';
    }
  };

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const DecisionCard: React.FC<{ decision: AIDecision }> = ({ decision }) => (
    <Card sx={{ mb: 2, cursor: 'pointer', '&:hover': { boxShadow: 4 } }} 
          onClick={() => {
            setSelectedDecision(decision);
            setShowDetailDialog(true);
          }}>
      <CardContent>
        <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={2}>
          <Box display="flex" alignItems="center" gap={1}>
            {getDecisionTypeIcon(decision.type)}
            <Typography variant="h6">
              {decision.decision}
            </Typography>
          </Box>
          <Chip 
            label={`${(decision.confidence * 100).toFixed(0)}%`}
            color={decision.confidence > 0.8 ? 'success' : decision.confidence > 0.6 ? 'warning' : 'error'}
            size="small"
          />
        </Box>
        
        <Typography variant="body2" color="textSecondary" paragraph>
          {decision.explanation.reasoning}
        </Typography>
        
        <Box display="flex" gap={1} flexWrap="wrap">
          <Chip 
            size="small" 
            label={decision.type.replace('_', ' ')} 
            color={getDecisionTypeColor(decision.type) as any}
          />
          <Chip 
            size="small" 
            label={`${decision.impact} impact`}
            color={getImpactColor(decision.impact) as any}
          />
          <Chip 
            size="small" 
            label={decision.status}
            variant={decision.status === 'active' ? 'filled' : 'outlined'}
          />
        </Box>
        
        <Box mt={2}>
          <Typography variant="caption" color="textSecondary">
            {new Date(decision.timestamp).toLocaleString()}
          </Typography>
        </Box>
      </CardContent>
    </Card>
  );

  const FactorVisualization: React.FC<{ factors: Factor[] }> = ({ factors }) => {
    const radarData = {
      labels: factors.map(f => f.name),
      datasets: [
        {
          label: 'Factor Weights',
          data: factors.map(f => f.weight * 100),
          backgroundColor: 'rgba(54, 162, 235, 0.2)',
          borderColor: 'rgba(54, 162, 235, 1)',
          borderWidth: 2,
        },
        {
          label: 'Factor Values',
          data: factors.map(f => f.value * 100),
          backgroundColor: 'rgba(255, 99, 132, 0.2)',
          borderColor: 'rgba(255, 99, 132, 1)',
          borderWidth: 2,
        }
      ],
    };

    return (
      <Box>
        <Typography variant="h6" gutterBottom>Decision Factors</Typography>
        <Box display="flex" gap={2} flexWrap="wrap">
          <Box flex={1} minWidth="300px">
            <Box height={300}>
              <Radar data={radarData} options={{ responsive: true, maintainAspectRatio: false }} />
            </Box>
          </Box>
          <Box flex={1} minWidth="300px">
            <List>
              {factors.map((factor, index) => (
                <ListItem key={index}>
                  <ListItemIcon>
                    {factor.impact === 'positive' ? <TrendingUp color="success" /> :
                     factor.impact === 'negative' ? <Warning color="error" /> :
                     <Info color="info" />}
                  </ListItemIcon>
                  <ListItemText
                    primary={factor.name}
                    secondary={
                      <Box>
                        <Typography variant="body2">{factor.description}</Typography>
                        <Box display="flex" gap={1} mt={1}>
                          <Chip size="small" label={`Weight: ${(factor.weight * 100).toFixed(0)}%`} />
                          <Chip size="small" label={`Value: ${(factor.value * 100).toFixed(0)}%`} />
                        </Box>
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        </Box>
      </Box>
    );
  };

  const ConfidenceBreakdown: React.FC<{ confidence: ConfidenceBreakdown }> = ({ confidence }) => (
    <Box>
      <Typography variant="h6" gutterBottom>Confidence Analysis</Typography>
      <Stack spacing={2}>
        {Object.entries(confidence).map(([key, value]) => (
          key !== 'overall' && (
            <Box key={key}>
              <Box display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {(value * 100).toFixed(0)}%
                </Typography>
              </Box>
              <LinearProgress 
                variant="determinate" 
                value={value * 100} 
                color={value > 0.8 ? 'success' : value > 0.6 ? 'warning' : 'error'}
              />
            </Box>
          )
        ))}
        <Divider />
        <Box>
          <Box display="flex" justifyContent="space-between" mb={1}>
            <Typography variant="subtitle1" fontWeight="bold">Overall Confidence</Typography>
            <Typography variant="subtitle1" fontWeight="bold" color="primary">
              {(confidence.overall * 100).toFixed(0)}%
            </Typography>
          </Box>
          <LinearProgress 
            variant="determinate" 
            value={confidence.overall * 100} 
            color={confidence.overall > 0.8 ? 'success' : confidence.overall > 0.6 ? 'warning' : 'error'}
            sx={{ height: 8, borderRadius: 4 }}
          />
        </Box>
      </Stack>
    </Box>
  );

  const DetailedExplanation: React.FC<{ decision: AIDecision }> = ({ decision }) => (
    <Box>
      <Typography variant="h5" gutterBottom>
        {decision.decision}
      </Typography>
      
      <Alert severity="info" sx={{ mb: 3 }}>
        <Typography variant="body2">
          {decision.explanation.reasoning}
        </Typography>
      </Alert>

      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Decision Factors</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <FactorVisualization factors={decision.explanation.factors} />
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Algorithm Information</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box display="flex" gap={2} flexWrap="wrap">
            <Box flex={1} minWidth="300px">
              <Typography variant="subtitle2">Model Details</Typography>
              <List dense>
                <ListItem>
                  <ListItemText primary="Name" secondary={decision.explanation.algorithm.name} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Version" secondary={decision.explanation.algorithm.version} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Type" secondary={decision.explanation.algorithm.type} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Accuracy" secondary={`${(decision.explanation.algorithm.accuracy * 100).toFixed(1)}%`} />
                </ListItem>
              </List>
            </Box>
            <Box flex={1} minWidth="300px">
              <Typography variant="subtitle2">Parameters</Typography>
              <List dense>
                {Object.entries(decision.explanation.algorithm.parameters).map(([key, value]) => (
                  <ListItem key={key}>
                    <ListItemText primary={key} secondary={String(value)} />
                  </ListItem>
                ))}
              </List>
            </Box>
          </Box>
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Data Sources</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Box display="flex" gap={2} flexWrap="wrap">
            {decision.explanation.dataInputs.map((input, index) => (
              <Box key={index} flex="1 1 300px" minWidth="250px">
                <Paper sx={{ p: 2 }}>
                  <Typography variant="subtitle2">{input.source}</Typography>
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    {input.type}
                  </Typography>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    <Chip size="small" label={`${input.freshness}min old`} />
                    <Chip size="small" label={`${input.quality}% quality`} color="success" />
                    <Chip size="small" label={`${input.influence}% influence`} color="primary" />
                  </Box>
                </Paper>
              </Box>
            ))}
          </Box>
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Alternative Options</Typography>
        </AccordionSummary>
        <AccordionDetails>
          {decision.explanation.alternatives.map((alt, index) => (
            <Paper key={index} sx={{ p: 2, mb: 2 }}>
              <Typography variant="subtitle2">{alt.option}</Typography>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Score: {(alt.score * 100).toFixed(0)}%
              </Typography>
              <Box display="flex" gap={2}>
                <Box flex={1}>
                  <Typography variant="body2" fontWeight="bold" color="success.main">Pros:</Typography>
                  <List dense>
                    {alt.pros.map((pro, i) => (
                      <ListItem key={i} sx={{ py: 0 }}>
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <CheckCircle color="success" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={pro} />
                      </ListItem>
                    ))}
                  </List>
                </Box>
                <Box flex={1}>
                  <Typography variant="body2" fontWeight="bold" color="error.main">Cons:</Typography>
                  <List dense>
                    {alt.cons.map((con, i) => (
                      <ListItem key={i} sx={{ py: 0 }}>
                        <ListItemIcon sx={{ minWidth: 32 }}>
                          <Warning color="error" fontSize="small" />
                        </ListItemIcon>
                        <ListItemText primary={con} />
                      </ListItem>
                    ))}
                  </List>
                </Box>
              </Box>
              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  <strong>Why not selected:</strong> {alt.reason_not_selected}
                </Typography>
              </Alert>
            </Paper>
          ))}
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Risk Assessment</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Alert severity={decision.explanation.riskAssessment.overallRisk === 'low' ? 'success' : 
                           decision.explanation.riskAssessment.overallRisk === 'medium' ? 'warning' : 'error'} 
                 sx={{ mb: 2 }}>
            <Typography variant="subtitle2">
              Overall Risk: {decision.explanation.riskAssessment.overallRisk.toUpperCase()}
            </Typography>
          </Alert>
          
          <Typography variant="subtitle2" gutterBottom>Risk Factors:</Typography>
          {decision.explanation.riskAssessment.riskFactors.map((risk, index) => (
            <Paper key={index} sx={{ p: 2, mb: 1 }}>
              <Typography variant="body2" fontWeight="bold">{risk.factor}</Typography>
              <Typography variant="body2" color="textSecondary">{risk.description}</Typography>
              <Box display="flex" gap={1} mt={1}>
                <Chip size="small" label={`${(risk.probability * 100).toFixed(0)}% probability`} />
                <Chip size="small" label={`Impact: ${risk.impact}/10`} color="warning" />
              </Box>
            </Paper>
          ))}
          
          <Typography variant="subtitle2" gutterBottom sx={{ mt: 2 }}>Mitigation Strategies:</Typography>
          <List>
            {decision.explanation.riskAssessment.mitigation.map((strategy, index) => (
              <ListItem key={index}>
                <ListItemIcon>
                  <Lightbulb color="primary" />
                </ListItemIcon>
                <ListItemText primary={strategy} />
              </ListItem>
            ))}
          </List>
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Confidence Breakdown</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <ConfidenceBreakdown confidence={decision.explanation.confidenceBreakdown} />
        </AccordionDetails>
      </Accordion>
    </Box>
  );

  if (loading) {
    return (
      <Box p={3} textAlign="center">
        <Typography variant="h6" gutterBottom>Loading AI Decisions...</Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box p={3}>
      <Typography variant="h4" gutterBottom>
        <Psychology sx={{ mr: 1, verticalAlign: 'middle' }} />
        Explainable AI
      </Typography>
      
      <Typography variant="body1" color="textSecondary" paragraph>
        Understand the reasoning behind AI decisions with transparent explanations
      </Typography>

      <Box display="flex" gap={3} flexWrap="wrap">
        <Box flex={2} minWidth="400px">
          {decisions.map((decision) => (
            <DecisionCard key={decision.id} decision={decision} />
          ))}
        </Box>
        
        <Box flex={1} minWidth="300px">
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>AI Decision Summary</Typography>
              <Box display="flex" gap={1} flexWrap="wrap" mb={2}>
                <Chip label={`${decisions.length} decisions`} color="primary" />
                <Chip label={`${decisions.filter(d => d.status === 'active').length} active`} color="success" />
                <Chip label={`${(decisions.reduce((acc, d) => acc + d.confidence, 0) / decisions.length * 100).toFixed(0)}% avg confidence`} />
              </Box>
              
              <Typography variant="subtitle2" gutterBottom>Decision Types</Typography>
              <Stack spacing={1}>
                {['route_optimization', 'delay_prediction', 'capacity_management', 'maintenance_scheduling'].map(type => {
                  const count = decisions.filter(d => d.type === type).length;
                  return count > 0 && (
                    <Box key={type} display="flex" justifyContent="space-between">
                      <Typography variant="body2">
                        {type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </Typography>
                      <Typography variant="body2" fontWeight="bold">{count}</Typography>
                    </Box>
                  );
                })}
              </Stack>
            </CardContent>
          </Card>
        </Box>
      </Box>

      {/* Detail Dialog */}
      <Dialog 
        open={showDetailDialog} 
        onClose={() => setShowDetailDialog(false)} 
        maxWidth="lg" 
        fullWidth
        scroll="body"
      >
        <DialogTitle>
          AI Decision Explanation
          <Tooltip title="This explanation shows how the AI system arrived at its decision">
            <IconButton size="small" sx={{ ml: 1 }}>
              <HelpOutline />
            </IconButton>
          </Tooltip>
        </DialogTitle>
        <DialogContent>
          {selectedDecision && <DetailedExplanation decision={selectedDecision} />}
        </DialogContent>
        <DialogActions>
          <Button startIcon={<ThumbDown />} color="error">
            Disagree
          </Button>
          <Button startIcon={<ThumbUp />} color="success">
            Helpful
          </Button>
          <Button startIcon={<Share />}>
            Share
          </Button>
          <Button startIcon={<Download />}>
            Export
          </Button>
          <Button onClick={() => setShowDetailDialog(false)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExplainableAI;