import React from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { LocalHospital } from '@mui/icons-material';

const LoadingScreen = () => {
  return (
    <Box
      display="flex"
      flexDirection="column"
      justifyContent="center"
      alignItems="center"
      minHeight="100vh"
      bgcolor="background.default"
    >
      <LocalHospital 
        sx={{ 
          fontSize: 60, 
          color: 'primary.main', 
          mb: 2,
          animation: 'pulse 2s infinite'
        }} 
      />
      <CircularProgress size={40} sx={{ mb: 2 }} />
      <Typography variant="h6" color="textSecondary">
        Loading Rural Healthcare Platform...
      </Typography>
    </Box>
  );
};

export default LoadingScreen;
