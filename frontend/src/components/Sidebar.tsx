import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Toolbar,
  Box,
  Collapse,
} from '@mui/material';
import {
  Dashboard,
  Timeline,
  Train,
  Warning,
  Assessment,
  Psychology,
  Science,
  History,
  MonitorHeart,
  ExpandLess,
  ExpandMore,
  Map,
  Analytics,
} from '@mui/icons-material';
import { User, UserRole } from '../types';

const drawerWidth = 280;

interface SidebarProps {
  user: User;
  open: boolean;
  onToggle: () => void;
}

interface NavigationItem {
  text: string;
  icon: React.ReactElement;
  path: string;
  roles: UserRole[];
  children?: NavigationItem[];
}

const navigationItems: NavigationItem[] = [
  {
    text: 'Dashboard',
    icon: <Dashboard />,
    path: '/dashboard',
    roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN, UserRole.SYSTEM_OPERATOR, UserRole.VIEWER],
  },
  {
    text: 'Operations',
    icon: <Train />,
    path: '/operations',
    roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN, UserRole.VIEWER],
    children: [
      {
        text: 'Train Timeline',
        icon: <Timeline />,
        path: '/train-timeline',
        roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN, UserRole.VIEWER],
      },
      {
        text: 'AI Recommendations',
        icon: <Psychology />,
        path: '/ai-recommendations',
        roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN],
      },
      {
        text: 'Disruption Management',
        icon: <Warning />,
        path: '/disruption-management',
        roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN],
      },
    ],
  },
  {
    text: 'Management',
    icon: <Assessment />,
    path: '/management',
    roles: [UserRole.ADMIN],
    children: [
      {
        text: 'Train Management',
        icon: <Train />,
        path: '/train-management',
        roles: [UserRole.ADMIN],
      },
      {
        text: 'Performance Dashboard',
        icon: <Analytics />,
        path: '/performance-dashboard',
        roles: [UserRole.ADMIN, UserRole.VIEWER],
      },
      {
        text: 'Audit Logs',
        icon: <History />,
        path: '/audit-logs',
        roles: [UserRole.ADMIN],
      },
    ],
  },
  {
    text: 'Analysis',
    icon: <Science />,
    path: '/analysis',
    roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN],
    children: [
      {
        text: 'What-If Simulator',
        icon: <Science />,
        path: '/what-if-simulator',
        roles: [UserRole.SECTION_CONTROLLER, UserRole.ADMIN],
      },
      {
        text: 'Bottleneck Heatmap',
        icon: <Map />,
        path: '/bottleneck-heatmap',
        roles: [UserRole.ADMIN, UserRole.VIEWER],
      },
    ],
  },
  {
    text: 'System',
    icon: <MonitorHeart />,
    path: '/system',
    roles: [UserRole.SYSTEM_OPERATOR, UserRole.ADMIN],
    children: [
      {
        text: 'System Health',
        icon: <MonitorHeart />,
        path: '/system-health',
        roles: [UserRole.SYSTEM_OPERATOR, UserRole.ADMIN],
      },
    ],
  },
];

const Sidebar: React.FC<SidebarProps> = ({ user, open, onToggle }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [expandedItems, setExpandedItems] = React.useState<string[]>([]);

  const hasAccess = (roles: UserRole[]): boolean => {
    return roles.includes(user.role);
  };

  const isActive = (path: string): boolean => {
    return location.pathname === path;
  };

  const handleItemClick = (path: string, hasChildren: boolean) => {
    if (hasChildren) {
      // Toggle expansion for parent items
      setExpandedItems(prev => 
        prev.includes(path) 
          ? prev.filter(item => item !== path)
          : [...prev, path]
      );
    } else {
      // Navigate to the page
      navigate(path);
    }
  };

  const isExpanded = (path: string): boolean => {
    return expandedItems.includes(path);
  };

  const renderNavigationItem = (item: NavigationItem, level: number = 0) => {
    if (!hasAccess(item.roles)) {
      return null;
    }

    const hasChildren = item.children && item.children.length > 0;
    const expanded = isExpanded(item.path);
    const active = isActive(item.path);

    return (
      <React.Fragment key={item.path}>
        <ListItem disablePadding>
          <ListItemButton
            selected={active}
            onClick={() => handleItemClick(item.path, !!hasChildren)}
            sx={{
              pl: 2 + level * 2,
              '&.Mui-selected': {
                backgroundColor: 'rgba(25, 118, 210, 0.2)',
                '&:hover': {
                  backgroundColor: 'rgba(25, 118, 210, 0.3)',
                },
              },
            }}
          >
            <ListItemIcon
              sx={{
                color: active ? 'primary.main' : 'rgba(255, 255, 255, 0.7)',
                minWidth: 40,
              }}
            >
              {item.icon}
            </ListItemIcon>
            <ListItemText
              primary={item.text}
              sx={{
                color: active ? 'primary.main' : 'rgba(255, 255, 255, 0.9)',
                '& .MuiListItemText-primary': {
                  fontSize: level > 0 ? '0.875rem' : '1rem',
                  fontWeight: active ? 600 : 400,
                },
              }}
            />
            {hasChildren && (
              <Box sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                {expanded ? <ExpandLess /> : <ExpandMore />}
              </Box>
            )}
          </ListItemButton>
        </ListItem>

        {hasChildren && (
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <List component="div" disablePadding>
              {item.children?.map(child => renderNavigationItem(child, level + 1))}
            </List>
          </Collapse>
        )}
      </React.Fragment>
    );
  };

  return (
    <Drawer
      variant="persistent"
      open={open}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          backgroundColor: '#1e1e1e',
          color: '#ffffff',
        },
      }}
    >
      <Toolbar />
      <Box sx={{ overflow: 'auto' }}>
        <List>
          {navigationItems.map(item => renderNavigationItem(item))}
        </List>
        <Divider sx={{ backgroundColor: 'rgba(255, 255, 255, 0.2)' }} />
      </Box>
    </Drawer>
  );
};

export default Sidebar;