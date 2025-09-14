import React from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardActions,
  Paper,
} from '@mui/material';
import {
  Psychology,
  LocalHospital,
  Accessibility,
  Speed,
  Security,
  CloudQueue,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';

const HomePage = () => {
  const features = [
    {
      icon: <Psychology />,
      title: 'AI-Powered Diagnosis',
      description: 'Advanced AI algorithms analyze symptoms and provide preliminary diagnoses to assist healthcare decisions.',
    },
    {
      icon: <LocalHospital />,
      title: 'Remote Healthcare',
      description: 'Connect with healthcare providers remotely, especially valuable for rural and underserved areas.',
    },
    {
      icon: <Accessibility />,
      title: 'Accessible Care',
      description: 'User-friendly interface designed for people of all technical backgrounds and ages.',
    },
    {
      icon: <Speed />,
      title: 'Quick Assessment',
      description: 'Get preliminary health assessments within minutes, helping prioritize care urgency.',
    },
    {
      icon: <Security />,
      title: 'Secure & Private',
      description: 'Your health data is protected with enterprise-grade security and privacy measures.',
    },
    {
      icon: <CloudQueue />,
      title: 'Cloud-Based',
      description: 'Access your health information from anywhere with internet connectivity.',
    },
  ];

  return (
    <Box>
      {/* Hero Section */}
      <Box className="hero-section">
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            component="h1"
            gutterBottom
            sx={{ fontWeight: 700, mb: 3 }}
          >
            AI-Powered Rural Healthcare
          </Typography>
          <Typography
            variant="h5"
            component="h2"
            sx={{ mb: 4, opacity: 0.9, maxWidth: 600, mx: 'auto' }}
          >
            Bridging the healthcare gap in rural communities with artificial intelligence
            and telemedicine solutions.
          </Typography>
          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button
              variant="contained"
              size="large"
              component={Link}
              to="/register"
              sx={{
                bgcolor: 'white',
                color: 'primary.main',
                px: 4,
                py: 1.5,
                fontSize: '1.1rem',
                '&:hover': {
                  bgcolor: 'grey.100',
                },
              }}
            >
              Get Started
            </Button>
            <Button
              variant="outlined"
              size="large"
              component={Link}
              to="/login"
              sx={{
                borderColor: 'white',
                color: 'white',
                px: 4,
                py: 1.5,
                fontSize: '1.1rem',
                '&:hover': {
                  borderColor: 'white',
                  bgcolor: 'rgba(255,255,255,0.1)',
                },
              }}
            >
              Sign In
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Container maxWidth="lg" sx={{ py: 8 }}>
        <Typography
          variant="h3"
          component="h2"
          align="center"
          gutterBottom
          sx={{ fontWeight: 600, mb: 6 }}
        >
          How We're Transforming Rural Healthcare
        </Typography>
        
        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} md={6} lg={4} key={index}>
              <Card className="feature-card">
                <CardContent sx={{ flexGrow: 1, textAlign: 'center', p: 3 }}>
                  <Box
                    sx={{
                      display: 'inline-flex',
                      p: 2,
                      borderRadius: '50%',
                      bgcolor: 'primary.main',
                      color: 'white',
                      mb: 2,
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h5" component="h3" gutterBottom>
                    {feature.title}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Stats Section */}
      <Paper
        sx={{
          bgcolor: 'grey.50',
          py: 6,
        }}
      >
        <Container maxWidth="lg">
          <Grid container spacing={4} textAlign="center">
            <Grid item xs={12} sm={4}>
              <Typography variant="h3" component="div" color="primary.main" fontWeight="bold">
                24/7
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Available Support
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="h3" component="div" color="primary.main" fontWeight="bold">
                85%
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Diagnostic Accuracy
              </Typography>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Typography variant="h3" component="div" color="primary.main" fontWeight="bold">
                &lt;5min
              </Typography>
              <Typography variant="h6" color="text.secondary">
                Average Assessment Time
              </Typography>
            </Grid>
          </Grid>
        </Container>
      </Paper>

      {/* CTA Section */}
      <Container maxWidth="lg" sx={{ py: 8, textAlign: 'center' }}>
        <Typography variant="h4" component="h2" gutterBottom sx={{ fontWeight: 600 }}>
          Ready to Experience Better Healthcare?
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mb: 4, maxWidth: 600, mx: 'auto' }}>
          Join thousands of users who trust our AI-powered platform for their healthcare needs.
        </Typography>
        <Button
          variant="contained"
          size="large"
          component={Link}
          to="/register"
          sx={{ px: 6, py: 2, fontSize: '1.1rem' }}
        >
          Start Your Health Journey
        </Button>
      </Container>
    </Box>
  );
};

export default HomePage;
