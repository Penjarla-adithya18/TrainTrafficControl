import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { 
  CssBaseline, 
  Box, 
  AppBar, 
  Toolbar, 
  Typography, 
  IconButton, 
  Card, 
  CardContent, 
  Button, 
  TextField,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Divider
} from '@mui/material';
import { 
  Menu as MenuIcon, 
  Train,
  Dashboard,
  Analytics,
  Psychology,
  History,
  Assessment,
  Timeline,
  LocationOn
} from '@mui/icons-material';
import { User, UserRole } from './types';
import RealtimeDashboard from './components/RealtimeDashboard';
import WhatIfSimulator from './components/WhatIfSimulator';
import ExplainableAI from './components/ExplainableAI';
import AuditLogs from './components/AuditLogs';
import PerformanceAnalytics from './components/PerformanceAnalytics';
import TrainMapView from './components/TrainMapView';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2', // Railway blue
      dark: '#115293',
      light: '#42a5f5',
    },
    secondary: {
      main: '#f57c00', // Railway orange
      dark: '#ef6c00',
      light: '#ff9800',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 600,
    },
    h6: {
      fontWeight: 600,
    },
  },
});

interface ProtectedRouteProps {
  children: React.ReactNode;
  user: User | null;
  allowedRoles?: UserRole[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, user, allowedRoles }) => {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Navigation sidebar component
const NavigationSidebar: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const location = useLocation();
  
  const menuItems = [
    { path: '/dashboard', label: 'Real-time Dashboard', icon: <Dashboard /> },
    { path: '/map', label: 'Train Map', icon: <LocationOn /> },
    { path: '/simulator', label: 'What-If Simulator', icon: <Timeline /> },
    { path: '/explainable-ai', label: 'Explainable AI', icon: <Psychology /> },
    { path: '/analytics', label: 'Performance Analytics', icon: <Assessment /> },
    { path: '/audit-logs', label: 'Audit Logs', icon: <History /> },
  ];

  return (
    <Drawer
      variant="temporary"
      open={open}
      onClose={onClose}
      sx={{
        '& .MuiDrawer-paper': {
          width: 280,
          mt: 8,
          borderRight: '1px solid rgba(0, 0, 0, 0.12)',
        },
      }}
    >
      <Box sx={{ overflow: 'auto' }}>
        <List>
          {menuItems.map((item) => (
            <ListItem key={item.path} disablePadding>
              <ListItemButton
                component={Link}
                to={item.path}
                selected={location.pathname === item.path}
                onClick={onClose}
                sx={{
                  '&.Mui-selected': {
                    backgroundColor: 'primary.main',
                    color: 'white',
                    '& .MuiListItemIcon-root': {
                      color: 'white',
                    },
                  },
                }}
              >
                <ListItemIcon>{item.icon}</ListItemIcon>
                <ListItemText primary={item.label} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
        <Divider />
        <List>
          <ListItem>
            <ListItemText 
              primary="System Status"
              secondary="All systems operational"
              sx={{ textAlign: 'center' }}
            />
          </ListItem>
        </List>
      </Box>
    </Drawer>
  );
};

// Enhanced navbar component
const EnhancedNavbar: React.FC<{ user: User | null; onLogout: () => void; onMenuClick: () => void }> = ({ user, onLogout, onMenuClick }) => (
  <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
    <Toolbar>
      <IconButton 
        edge="start" 
        color="inherit" 
        aria-label="menu" 
        sx={{ mr: 2 }}
        onClick={onMenuClick}
      >
        <MenuIcon />
      </IconButton>
      <Train sx={{ mr: 1 }} />
      <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
        Railways AI Control System
      </Typography>
      {user && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2">{user.name} ({user.role})</Typography>
          <Button 
            color="inherit" 
            onClick={onLogout}
            sx={{ ml: 2 }}
          >
            Logout
          </Button>
        </Box>
      )}
    </Toolbar>
  </AppBar>
);

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogin = (userData: User, token: string) => {
    setUser(userData);
    localStorage.setItem('auth_token', token);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('auth_token');
  };

  const handleMenuClick = () => {
    setSidebarOpen(!sidebarOpen);
  };

  // Mock login for demo - assign different roles based on username
  const getMockUserRole = (username: string): UserRole => {
    switch (username.toLowerCase()) {
      case 'admin': return UserRole.ADMIN;
      case 'manager': return UserRole.ADMIN;
      case 'controller': return UserRole.SECTION_CONTROLLER;
      case 'viewer': return UserRole.VIEWER;
      default: return UserRole.SYSTEM_OPERATOR;
    }
  };

  // Inline Dashboard Component
  const DashboardComponent = () => (
    <RealtimeDashboard 
      userRole={user?.role || UserRole.SYSTEM_OPERATOR}
      userId={user?.id || 'guest'}
      zones={user?.role === UserRole.ADMIN ? ['NR', 'WR', 'SR', 'ER'] : 
             user?.role === UserRole.SECTION_CONTROLLER ? ['NR'] : undefined}
    />
  );

  // Inline Login Component
  const LoginComponent = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      // Mock login with role assignment
      const mockUser: User = {
        id: '1',
        username: username,
        email: `${username}@railways.com`,
        role: getMockUserRole(username),
        name: username.charAt(0).toUpperCase() + username.slice(1),
        isActive: true,
      };
      handleLogin(mockUser, 'mock-token');
    };

    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
          padding: 2,
        }}
      >
        <Card sx={{ maxWidth: 400, width: '100%' }}>
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3, justifyContent: 'center' }}>
              <Train sx={{ fontSize: 40, color: 'primary.main', mr: 1 }} />
              <Typography variant="h4" component="h1" sx={{ fontWeight: 600 }}>
                Railways AI
              </Typography>
            </Box>

            <Typography variant="h5" component="h2" align="center" gutterBottom>
              Sign In
            </Typography>
            <Typography variant="body2" color="textSecondary" align="center" sx={{ mb: 3 }}>
              Access the Intelligent Control System
            </Typography>

            <Box component="form" onSubmit={handleSubmit}>
              <TextField
                margin="normal"
                required
                fullWidth
                label="Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <TextField
                margin="normal"
                required
                fullWidth
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                type="submit"
                fullWidth
                variant="contained"
                sx={{ mt: 3, mb: 2, py: 1.5 }}
              >
                Sign In
              </Button>
            </Box>

            <Box sx={{ mt: 3, textAlign: 'center' }}>
              <Typography variant="body2" color="textSecondary" gutterBottom>
                Demo Login Options:
              </Typography>
              <Typography variant="caption" display="block" color="textSecondary">
                admin/admin - Full Access | controller/controller - Section Controller
              </Typography>
              <Typography variant="caption" display="block" color="textSecondary">
                viewer/viewer - Read-only | Any other - System Operator
              </Typography>
            </Box>
          </CardContent>
        </Card>
      </Box>
    );
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        {user ? (
          <Box sx={{ display: 'flex' }}>
            <EnhancedNavbar user={user} onLogout={handleLogout} onMenuClick={handleMenuClick} />
            <NavigationSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
            <Box
              component="main"
              sx={{
                flexGrow: 1,
                p: 3,
                mt: 8,
              }}
            >
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route 
                  path="/dashboard" 
                  element={
                    <ProtectedRoute user={user}>
                      <DashboardComponent />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/map" 
                  element={
                    <ProtectedRoute user={user}>
                      <TrainMapView />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/simulator" 
                  element={
                    <ProtectedRoute user={user}>
                      <WhatIfSimulator />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/explainable-ai" 
                  element={
                    <ProtectedRoute user={user}>
                      <ExplainableAI />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/analytics" 
                  element={
                    <ProtectedRoute user={user}>
                      <PerformanceAnalytics />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/audit-logs" 
                  element={
                    <ProtectedRoute user={user} allowedRoles={[UserRole.ADMIN, UserRole.SECTION_CONTROLLER]}>
                      <AuditLogs />
                    </ProtectedRoute>
                  } 
                />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Box>
          </Box>
        ) : (
          <Routes>
            <Route path="/login" element={<LoginComponent />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        )}
      </Router>
    </ThemeProvider>
  );
};

export default App;