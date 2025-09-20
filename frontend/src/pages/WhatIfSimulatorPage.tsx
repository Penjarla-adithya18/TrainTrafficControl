import React from 'react';
import { Box, Typography, Card, CardContent } from '@mui/material';

const WhatIfSimulatorPage: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        What-If Simulator
      </Typography>
      <Card>
        <CardContent>
          <Typography variant="body1">
            Scenario simulation interface will be implemented here.
            This page allows testing different disruption scenarios and optimization strategies.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default WhatIfSimulatorPage;