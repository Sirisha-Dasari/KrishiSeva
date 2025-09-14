import React from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  Alert,
} from '@mui/material';
import { LocalHospital } from '@mui/icons-material';

const ProviderDashboard = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <LocalHospital sx={{ mr: 2, fontSize: 40, color: 'primary.main' }} />
        <Typography variant="h4" component="h1">
          Healthcare Provider Dashboard
        </Typography>
      </Box>

      <Paper sx={{ p: 4, textAlign: 'center' }}>
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Provider Dashboard Coming Soon
          </Typography>
          <Typography variant="body1">
            This section will include patient management, consultation reviews, 
            follow-up recommendations, and provider analytics.
          </Typography>
        </Alert>
        
        <Typography variant="body2" color="text.secondary">
          Features in development:
        </Typography>
        <Box component="ul" sx={{ textAlign: 'left', maxWidth: 400, mx: 'auto', mt: 2 }}>
          <li>Patient consultation queue</li>
          <li>AI recommendation review</li>
          <li>Provider follow-up tools</li>
          <li>Patient communication portal</li>
          <li>Clinical decision support</li>
          <li>Analytics and reporting</li>
        </Box>
      </Paper>
    </Container>
  );
};

export default ProviderDashboard;
