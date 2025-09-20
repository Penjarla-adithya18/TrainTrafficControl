import React from 'react';
import { Box, Typography, Card, CardContent } from '@mui/material';

const DashboardPage: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        Railway Operations Dashboard
      </Typography>
      
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Card sx={{ minWidth: 200, flex: 1 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Total Trains
            </Typography>
            <Typography variant="h4">
              156
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ minWidth: 200, flex: 1 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              On-Time Performance
            </Typography>
            <Typography variant="h4" color="primary">
              87.5%
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ minWidth: 200, flex: 1 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Average Delay
            </Typography>
            <Typography variant="h4" color="error">
              8.2 min
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ minWidth: 200, flex: 1 }}>
          <CardContent>
            <Typography color="textSecondary" gutterBottom>
              Active Disruptions
            </Typography>
            <Typography variant="h4" color="warning.main">
              3
            </Typography>
          </CardContent>
        </Card>
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            System Status
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <Typography variant="body2">🟢 Database: Online</Typography>
            <Typography variant="body2">🟢 AI Engine: Online</Typography>
            <Typography variant="body2">🟢 Real-time Updates: Active</Typography>
            <Typography variant="body2">🟡 Maintenance Window: 02:00-04:00</Typography>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
};

export default DashboardPage;