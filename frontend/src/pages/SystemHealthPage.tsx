import React from 'react';
import { Box, Typography, Card, CardContent } from '@mui/material';

const SystemHealthPage: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        System Health
      </Typography>
      <Card>
        <CardContent>
          <Typography variant="body1">
            System monitoring and health dashboard will be implemented here.
            This page monitors system uptime, performance metrics, and service status.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default SystemHealthPage;