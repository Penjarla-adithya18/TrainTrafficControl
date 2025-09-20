// Audit Logs Component for Railways AI System
// Comprehensive tracking of user actions, system changes, and decision history

import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Chip,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  TablePagination,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  Tooltip,
  Stack,
  Alert,
  Divider,
  Badge
} from '@mui/material';
import {
  Search,
  FilterList,
  Download,
  Visibility,
  ExpandMore,
  Person,
  Computer,
  Train,
  Route,
  Warning,
  CheckCircle,
  Error,
  Info,
  Security,
  Settings,
  Analytics,
  Schedule,
  Engineering,
  Refresh,
  History,
  Timeline,
  Assignment,
  Gavel,
  Shield
} from '@mui/icons-material';
import { DatePicker as MuiDatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';

interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userRole: string;
  userName: string;
  action: string;
  category: AuditCategory;
  resourceType: string;
  resourceId: string;
  details: AuditDetails;
  outcome: 'success' | 'failure' | 'warning';
  ipAddress: string;
  userAgent: string;
  sessionId: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

interface AuditDetails {
  description: string;
  oldValues?: { [key: string]: any };
  newValues?: { [key: string]: any };
  affectedSystems: string[];
  reasoning?: string;
  additionalContext?: { [key: string]: any };
}

type AuditCategory = 
  | 'authentication'
  | 'authorization'
  | 'data_modification'
  | 'system_configuration'
  | 'ai_decision'
  | 'route_optimization'
  | 'emergency_action'
  | 'maintenance'
  | 'reporting'
  | 'security';

interface AuditFilters {
  startDate: Date | null;
  endDate: Date | null;
  userId: string;
  category: AuditCategory | 'all';
  severity: string;
  outcome: string;
  searchTerm: string;
}

const AuditLogs: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [filters, setFilters] = useState<AuditFilters>({
    startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // Last 7 days
    endDate: new Date(),
    userId: '',
    category: 'all',
    severity: 'all',
    outcome: 'all',
    searchTerm: ''
  });

  useEffect(() => {
    // Simulate loading audit logs
    setTimeout(() => {
      setLogs(generateMockAuditLogs());
      setLoading(false);
    }, 1000);
  }, []);

  useEffect(() => {
    applyFilters();
  }, [logs, filters]);

  const generateMockAuditLogs = (): AuditLog[] => {
    const mockLogs: AuditLog[] = [];
    const categories: AuditCategory[] = [
      'authentication', 'authorization', 'data_modification', 'system_configuration',
      'ai_decision', 'route_optimization', 'emergency_action', 'maintenance', 'reporting', 'security'
    ];
    
    const users = [
      { id: 'user_001', name: 'John Smith', role: 'Traffic Controller' },
      { id: 'user_002', name: 'Sarah Johnson', role: 'System Administrator' },
      { id: 'user_003', name: 'Mike Wilson', role: 'Operations Manager' },
      { id: 'ai_system', name: 'AI System', role: 'Automated Agent' }
    ];

    const actions = {
      authentication: ['User login', 'User logout', 'Failed login attempt', 'Password change'],
      authorization: ['Access granted', 'Access denied', 'Role changed', 'Permission updated'],
      data_modification: ['Train schedule updated', 'Route modified', 'Passenger count updated'],
      system_configuration: ['Settings changed', 'Module enabled', 'Feature toggled'],
      ai_decision: ['Route optimization triggered', 'Delay prediction made', 'Alert generated'],
      route_optimization: ['Alternative route selected', 'Traffic rerouted', 'Capacity rebalanced'],
      emergency_action: ['Emergency protocol activated', 'Service suspended', 'Recovery initiated'],
      maintenance: ['Maintenance scheduled', 'Equipment inspection', 'Repair completed'],
      reporting: ['Report generated', 'Data exported', 'Analytics accessed'],
      security: ['Security scan performed', 'Threat detected', 'Incident logged']
    };

    for (let i = 0; i < 150; i++) {
      const category = categories[Math.floor(Math.random() * categories.length)];
      const user = users[Math.floor(Math.random() * users.length)];
      const action = actions[category][Math.floor(Math.random() * actions[category].length)];
      const outcome = Math.random() > 0.1 ? 'success' : Math.random() > 0.5 ? 'warning' : 'failure';
      const severity = Math.random() > 0.8 ? 'critical' : Math.random() > 0.6 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low';
      
      mockLogs.push({
        id: `audit_${(i + 1).toString().padStart(3, '0')}`,
        timestamp: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
        userId: user.id,
        userRole: user.role,
        userName: user.name,
        action,
        category,
        resourceType: category === 'ai_decision' ? 'AI Model' : 
                     category === 'route_optimization' ? 'Route' :
                     category === 'data_modification' ? 'Train Data' : 'System',
        resourceId: `resource_${Math.floor(Math.random() * 1000)}`,
        details: {
          description: generateDetailDescription(action, category),
          oldValues: category === 'data_modification' ? { status: 'on_time', platform: '2' } : undefined,
          newValues: category === 'data_modification' ? { status: 'delayed', platform: '3' } : undefined,
          affectedSystems: getAffectedSystems(category),
          reasoning: category === 'ai_decision' ? 'Traffic congestion detected, optimization algorithm recommended route change' : undefined,
          additionalContext: {
            confidence: category === 'ai_decision' ? Math.random() * 0.4 + 0.6 : undefined,
            impact: Math.random() > 0.5 ? 'high' : 'medium'
          }
        },
        outcome,
        ipAddress: `192.168.1.${Math.floor(Math.random() * 255)}`,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        sessionId: `session_${Math.random().toString(36).substr(2, 9)}`,
        severity
      });
    }

    return mockLogs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  };

  const generateDetailDescription = (action: string, category: AuditCategory): string => {
    const descriptions = {
      'User login': 'User successfully authenticated using credentials',
      'Route optimization triggered': 'AI system initiated route optimization due to traffic congestion',
      'Train schedule updated': 'Schedule modification to accommodate delay',
      'Emergency protocol activated': 'Emergency response initiated due to signal failure',
      'Data exported': 'System data exported for regulatory compliance'
    };
    return descriptions[action as keyof typeof descriptions] || `${action} performed on ${category} resource`;
  };

  const getAffectedSystems = (category: AuditCategory): string[] => {
    const systemMap = {
      authentication: ['User Management', 'Security'],
      authorization: ['Access Control', 'Role Management'],
      data_modification: ['Database', 'Real-time Feed', 'Analytics'],
      system_configuration: ['Configuration Service', 'Module Manager'],
      ai_decision: ['AI Engine', 'Decision Service', 'Notification System'],
      route_optimization: ['Routing Engine', 'Traffic Management', 'Schedule System'],
      emergency_action: ['Emergency System', 'Alert Service', 'Communication'],
      maintenance: ['Maintenance System', 'Asset Management'],
      reporting: ['Reporting Engine', 'Data Warehouse'],
      security: ['Security Service', 'Monitoring', 'Threat Detection']
    };
    return systemMap[category] || ['General System'];
  };

  const applyFilters = () => {
    let filtered = [...logs];

    // Date range filter
    if (filters.startDate) {
      filtered = filtered.filter(log => new Date(log.timestamp) >= filters.startDate!);
    }
    if (filters.endDate) {
      filtered = filtered.filter(log => new Date(log.timestamp) <= filters.endDate!);
    }

    // Category filter
    if (filters.category !== 'all') {
      filtered = filtered.filter(log => log.category === filters.category);
    }

    // Severity filter
    if (filters.severity !== 'all') {
      filtered = filtered.filter(log => log.severity === filters.severity);
    }

    // Outcome filter
    if (filters.outcome !== 'all') {
      filtered = filtered.filter(log => log.outcome === filters.outcome);
    }

    // User filter
    if (filters.userId) {
      filtered = filtered.filter(log => log.userId.toLowerCase().includes(filters.userId.toLowerCase()) ||
                                      log.userName.toLowerCase().includes(filters.userId.toLowerCase()));
    }

    // Search term filter
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(log => 
        log.action.toLowerCase().includes(searchLower) ||
        log.details.description.toLowerCase().includes(searchLower) ||
        log.resourceType.toLowerCase().includes(searchLower)
      );
    }

    setFilteredLogs(filtered);
    setPage(0); // Reset to first page when filters change
  };

  const getCategoryIcon = (category: AuditCategory) => {
    const icons = {
      authentication: <Person />,
      authorization: <Security />,
      data_modification: <Assignment />,
      system_configuration: <Settings />,
      ai_decision: <Analytics />,
      route_optimization: <Route />,
      emergency_action: <Warning />,
      maintenance: <Engineering />,
      reporting: <Timeline />,
      security: <Shield />
    };
    return icons[category] || <Info />;
  };

  const getCategoryColor = (category: AuditCategory) => {
    const colors = {
      authentication: 'primary',
      authorization: 'secondary',
      data_modification: 'info',
      system_configuration: 'default',
      ai_decision: 'success',
      route_optimization: 'warning',
      emergency_action: 'error',
      maintenance: 'info',
      reporting: 'primary',
      security: 'error'
    };
    return colors[category] || 'default';
  };

  const getOutcomeIcon = (outcome: string) => {
    switch (outcome) {
      case 'success': return <CheckCircle color="success" />;
      case 'warning': return <Warning color="warning" />;
      case 'failure': return <Error color="error" />;
      default: return <Info color="info" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'error';
      case 'high': return 'warning';
      case 'medium': return 'info';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const exportLogs = () => {
    const csvContent = [
      ['Timestamp', 'User', 'Action', 'Category', 'Outcome', 'Severity', 'Description'].join(','),
      ...filteredLogs.map(log => [
        new Date(log.timestamp).toLocaleString(),
        log.userName,
        log.action,
        log.category,
        log.outcome,
        log.severity,
        log.details.description
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const LogDetailDialog: React.FC<{ log: AuditLog }> = ({ log }) => (
    <Box>
      <Box display="flex" gap={2} flexWrap="wrap" mb={3}>
        <Box flex={1} minWidth="300px">
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Basic Information</Typography>
              <List dense>
                <ListItem>
                  <ListItemText primary="Log ID" secondary={log.id} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Timestamp" secondary={new Date(log.timestamp).toLocaleString()} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="User" secondary={`${log.userName} (${log.userRole})`} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Action" secondary={log.action} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Resource" secondary={`${log.resourceType} (${log.resourceId})`} />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Box>
        <Box flex={1} minWidth="300px">
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Technical Details</Typography>
              <List dense>
                <ListItem>
                  <ListItemText primary="IP Address" secondary={log.ipAddress} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Session ID" secondary={log.sessionId} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="User Agent" secondary={log.userAgent} />
                </ListItem>
                <ListItem>
                  <ListItemIcon>{getOutcomeIcon(log.outcome)}</ListItemIcon>
                  <ListItemText primary="Outcome" secondary={log.outcome} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Severity" 
                               secondary={<Chip label={log.severity} color={getSeverityColor(log.severity) as any} size="small" />} />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Box>
      </Box>

      <Accordion defaultExpanded>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Action Details</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography variant="body2" paragraph>
            {log.details.description}
          </Typography>
          
          {log.details.reasoning && (
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>Reasoning:</strong> {log.details.reasoning}
              </Typography>
            </Alert>
          )}

          {log.details.oldValues && log.details.newValues && (
            <Box>
              <Typography variant="subtitle2" gutterBottom>Value Changes</Typography>
              <Box display="flex" gap={2}>
                <Box flex={1}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle2" color="error">Old Values</Typography>
                    <pre style={{ fontSize: '0.8rem', marginTop: '8px' }}>
                      {JSON.stringify(log.details.oldValues, null, 2)}
                    </pre>
                  </Paper>
                </Box>
                <Box flex={1}>
                  <Paper sx={{ p: 2 }}>
                    <Typography variant="subtitle2" color="success.main">New Values</Typography>
                    <pre style={{ fontSize: '0.8rem', marginTop: '8px' }}>
                      {JSON.stringify(log.details.newValues, null, 2)}
                    </pre>
                  </Paper>
                </Box>
              </Box>
            </Box>
          )}
        </AccordionDetails>
      </Accordion>

      <Accordion>
        <AccordionSummary expandIcon={<ExpandMore />}>
          <Typography variant="subtitle1">Affected Systems</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {log.details.affectedSystems.map((system, index) => (
              <Chip key={index} label={system} variant="outlined" size="small" />
            ))}
          </Stack>
        </AccordionDetails>
      </Accordion>

      {log.details.additionalContext && (
        <Accordion>
          <AccordionSummary expandIcon={<ExpandMore />}>
            <Typography variant="subtitle1">Additional Context</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <pre style={{ fontSize: '0.8rem', overflow: 'auto' }}>
              {JSON.stringify(log.details.additionalContext, null, 2)}
            </pre>
          </AccordionDetails>
        </Accordion>
      )}
    </Box>
  );

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box p={3}>
        <Typography variant="h4" gutterBottom>
          <History sx={{ mr: 1, verticalAlign: 'middle' }} />
          Audit Logs
        </Typography>
        
        <Typography variant="body1" color="textSecondary" paragraph>
          Comprehensive tracking of all system activities and user actions
        </Typography>

        {/* Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              <FilterList sx={{ mr: 1, verticalAlign: 'middle' }} />
              Filters
            </Typography>
            
            <Box display="flex" gap={2} flexWrap="wrap">
              <Box minWidth="200px" flex="1 1 200px">
                <MuiDatePicker
                  label="Start Date"
                  value={filters.startDate}
                  onChange={(date) => setFilters({ ...filters, startDate: date })}
                  slotProps={{ textField: { fullWidth: true, size: 'small' } }}
                />
              </Box>
              <Box minWidth="200px" flex="1 1 200px">
                <MuiDatePicker
                  label="End Date"
                  value={filters.endDate}
                  onChange={(date) => setFilters({ ...filters, endDate: date })}
                  slotProps={{ textField: { fullWidth: true, size: 'small' } }}
                />
              </Box>
              <Box minWidth="200px" flex="1 1 200px">
                <FormControl fullWidth size="small">
                  <InputLabel>Category</InputLabel>
                  <Select
                    value={filters.category}
                    onChange={(e) => setFilters({ ...filters, category: e.target.value as any })}
                  >
                    <MenuItem value="all">All Categories</MenuItem>
                    <MenuItem value="authentication">Authentication</MenuItem>
                    <MenuItem value="authorization">Authorization</MenuItem>
                    <MenuItem value="data_modification">Data Modification</MenuItem>
                    <MenuItem value="system_configuration">System Configuration</MenuItem>
                    <MenuItem value="ai_decision">AI Decision</MenuItem>
                    <MenuItem value="route_optimization">Route Optimization</MenuItem>
                    <MenuItem value="emergency_action">Emergency Action</MenuItem>
                    <MenuItem value="maintenance">Maintenance</MenuItem>
                    <MenuItem value="reporting">Reporting</MenuItem>
                    <MenuItem value="security">Security</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <Box minWidth="200px" flex="1 1 200px">
                <FormControl fullWidth size="small">
                  <InputLabel>Severity</InputLabel>
                  <Select
                    value={filters.severity}
                    onChange={(e) => setFilters({ ...filters, severity: e.target.value })}
                  >
                    <MenuItem value="all">All Severities</MenuItem>
                    <MenuItem value="low">Low</MenuItem>
                    <MenuItem value="medium">Medium</MenuItem>
                    <MenuItem value="high">High</MenuItem>
                    <MenuItem value="critical">Critical</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              <Box minWidth="250px" flex="1 1 250px">
                <TextField
                  fullWidth
                  size="small"
                  label="Search User"
                  value={filters.userId}
                  onChange={(e) => setFilters({ ...filters, userId: e.target.value })}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'action.active' }} />
                  }}
                />
              </Box>
              <Box minWidth="250px" flex="1 1 250px">
                <TextField
                  fullWidth
                  size="small"
                  label="Search Actions"
                  value={filters.searchTerm}
                  onChange={(e) => setFilters({ ...filters, searchTerm: e.target.value })}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'action.active' }} />
                  }}
                />
              </Box>
              <Box minWidth="200px" flex="1 1 200px">
                <FormControl fullWidth size="small">
                  <InputLabel>Outcome</InputLabel>
                  <Select
                    value={filters.outcome}
                    onChange={(e) => setFilters({ ...filters, outcome: e.target.value })}
                  >
                    <MenuItem value="all">All Outcomes</MenuItem>
                    <MenuItem value="success">Success</MenuItem>
                    <MenuItem value="warning">Warning</MenuItem>
                    <MenuItem value="failure">Failure</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </Box>
            
            <Box mt={2} display="flex" gap={2}>
              <Button 
                variant="contained" 
                startIcon={<Refresh />}
                onClick={() => setFilters({
                  startDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
                  endDate: new Date(),
                  userId: '',
                  category: 'all',
                  severity: 'all',
                  outcome: 'all',
                  searchTerm: ''
                })}
              >
                Reset Filters
              </Button>
              <Button 
                variant="outlined" 
                startIcon={<Download />}
                onClick={exportLogs}
              >
                Export CSV
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Summary Stats */}
        <Box display="flex" gap={2} flexWrap="wrap" mb={3}>
          <Box flex="1 1 200px" minWidth="200px">
            <Card>
              <CardContent>
                <Typography variant="h4" color="primary">
                  {filteredLogs.length}
                </Typography>
                <Typography variant="subtitle1">Total Logs</Typography>
              </CardContent>
            </Card>
          </Box>
          <Box flex="1 1 200px" minWidth="200px">
            <Card>
              <CardContent>
                <Typography variant="h4" color="error">
                  {filteredLogs.filter(l => l.severity === 'critical').length}
                </Typography>
                <Typography variant="subtitle1">Critical Events</Typography>
              </CardContent>
            </Card>
          </Box>
          <Box flex="1 1 200px" minWidth="200px">
            <Card>
              <CardContent>
                <Typography variant="h4" color="success">
                  {((filteredLogs.filter(l => l.outcome === 'success').length / filteredLogs.length) * 100).toFixed(1)}%
                </Typography>
                <Typography variant="subtitle1">Success Rate</Typography>
              </CardContent>
            </Card>
          </Box>
          <Box flex="1 1 200px" minWidth="200px">
            <Card>
              <CardContent>
                <Typography variant="h4" color="info">
                  {new Set(filteredLogs.map(l => l.userId)).size}
                </Typography>
                <Typography variant="subtitle1">Active Users</Typography>
              </CardContent>
            </Card>
          </Box>
        </Box>

        {/* Audit Logs Table */}
        <Card>
          <CardContent>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Audit Trail</Typography>
              <Badge badgeContent={filteredLogs.length} color="primary">
                <Assignment />
              </Badge>
            </Box>
            
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Timestamp</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Action</TableCell>
                    <TableCell>Category</TableCell>
                    <TableCell>Outcome</TableCell>
                    <TableCell>Severity</TableCell>
                    <TableCell>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredLogs
                    .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                    .map((log) => (
                      <TableRow key={log.id} hover>
                        <TableCell>
                          <Typography variant="body2">
                            {new Date(log.timestamp).toLocaleString()}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={1}>
                            {log.userId === 'ai_system' ? <Computer /> : <Person />}
                            <Box>
                              <Typography variant="body2" fontWeight="bold">
                                {log.userName}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {log.userRole}
                              </Typography>
                            </Box>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">{log.action}</Typography>
                          <Typography variant="caption" color="textSecondary">
                            {log.resourceType}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            icon={getCategoryIcon(log.category)}
                            label={log.category.replace('_', ' ')}
                            color={getCategoryColor(log.category) as any}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Box display="flex" alignItems="center" gap={1}>
                            {getOutcomeIcon(log.outcome)}
                            <Typography variant="body2">{log.outcome}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={log.severity}
                            color={getSeverityColor(log.severity) as any}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Tooltip title="View Details">
                            <IconButton
                              size="small"
                              onClick={() => {
                                setSelectedLog(log);
                                setShowDetailDialog(true);
                              }}
                            >
                              <Visibility />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </TableContainer>
            
            <TablePagination
              rowsPerPageOptions={[10, 25, 50, 100]}
              component="div"
              count={filteredLogs.length}
              rowsPerPage={rowsPerPage}
              page={page}
              onPageChange={(_, newPage) => setPage(newPage)}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(parseInt(event.target.value, 10));
                setPage(0);
              }}
            />
          </CardContent>
        </Card>

        {/* Detail Dialog */}
        <Dialog 
          open={showDetailDialog} 
          onClose={() => setShowDetailDialog(false)} 
          maxWidth="lg" 
          fullWidth
        >
          <DialogTitle>
            Audit Log Details
            {selectedLog && (
              <Chip 
                label={selectedLog.id} 
                size="small" 
                sx={{ ml: 2 }}
              />
            )}
          </DialogTitle>
          <DialogContent>
            {selectedLog && <LogDetailDialog log={selectedLog} />}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowDetailDialog(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
};

export default AuditLogs;