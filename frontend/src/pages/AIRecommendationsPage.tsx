import React from 'react';
import { Box, Typography, Card, CardContent } from '@mui/material';

const AIRecommendationsPage: React.FC = () => {
  return (
    <Box>
      <Typography variant="h4" component="h1" gutterBottom>
        AI Recommendations
      </Typography>
      <Card>
        <CardContent>
          <Typography variant="body1">
            AI-powered recommendations interface will be implemented here.
            This page displays explainable AI suggestions for train precedence, routing, and optimization.
          </Typography>
        </CardContent>
      </Card>
    </Box>
  );
};

export default AIRecommendationsPage;