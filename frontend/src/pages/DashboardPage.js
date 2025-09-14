import React, { useState, useEffect } from 'react';
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Alert,
  Chip,
  LinearProgress,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Psychology,
  Person,
  History,
  Warning,
  CheckCircle,
} from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';

const DashboardPage = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [recentConsultations, setRecentConsultations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch profile data
      try {
        const profileResponse = await api.get('/patients/profile');
        setProfile(profileResponse.data.patient);
      } catch (profileError) {
        // Profile might not exist yet
        console.log('Profile not found:', profileError);
      }

      // Fetch recent consultations
      try {
        const consultationsResponse = await api.get('/patients/consultations');
        setRecentConsultations(consultationsResponse.data.consultations.slice(0, 5));
      } catch (consultError) {
        console.log('Consultations not found:', consultError);
      }

    } catch (err) {
      setError('Failed to load dashboard data');
      console.error('Dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getUrgencyColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <LinearProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <DashboardIcon sx={{ mr: 2, fontSize: 40, color: 'primary.main' }} />
        <Typography variant="h3" component="h1">
          Welcome back, {user.username}!
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Quick Actions */}
        <Grid item xs={12} md={6} lg={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Psychology sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                Symptom Checker
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Get AI-powered health assessments
              </Typography>
              <Button
                variant="contained"
                component={Link}
                to="/symptom-checker"
                fullWidth
              >
                Start Assessment
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6} lg={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Person sx={{ fontSize: 48, color: 'secondary.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                My Profile
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {profile ? 'Update your information' : 'Complete your profile'}
              </Typography>
              <Button
                variant="outlined"
                component={Link}
                to="/profile"
                fullWidth
              >
                {profile ? 'View Profile' : 'Complete Profile'}
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6} lg={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <History sx={{ fontSize: 48, color: 'info.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                Consultation History
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                View past assessments
              </Typography>
              <Button
                variant="outlined"
                component={Link}
                to="/consultations"
                fullWidth
              >
                View History
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6} lg={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <CheckCircle sx={{ fontSize: 48, color: 'success.main', mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                Health Tips
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Preventive care recommendations
              </Typography>
              <Button
                variant="outlined"
                onClick={() => window.open('/api/recommendations/health-tips', '_blank')}
                fullWidth
              >
                View Tips
              </Button>
            </CardContent>
          </Card>
        </Grid>

        {/* Profile Status */}
        {!profile && (
          <Grid item xs={12}>
            <Alert severity="warning" action={
              <Button color="inherit" size="small" component={Link} to="/profile">
                Complete Now
              </Button>
            }>
              Your profile is incomplete. Complete it to get personalized health recommendations.
            </Alert>
          </Grid>
        )}

        {/* Recent Consultations */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h5" gutterBottom>
                Recent Health Assessments
              </Typography>
              
              {recentConsultations.length > 0 ? (
                <Box>
                  {recentConsultations.map((consultation) => (
                    <Box
                      key={consultation.id}
                      className={`consultation-card urgency-${consultation.urgency_level}`}
                      sx={{
                        p: 2,
                        mb: 2,
                        border: '1px solid',
                        borderColor: 'grey.200',
                        borderRadius: 1,
                        '&:last-child': { mb: 0 },
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                        <Typography variant="h6">
                          Assessment #{consultation.id}
                        </Typography>
                        <Chip
                          label={consultation.urgency_level.toUpperCase()}
                          color={getUrgencyColor(consultation.urgency_level)}
                          size="small"
                        />
                      </Box>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {formatDate(consultation.created_at)}
                      </Typography>
                      <Typography variant="body2" sx={{ mb: 1 }}>
                        Severity Score: {consultation.severity_score}/20
                      </Typography>
                      {consultation.follow_up_required && (
                        <Chip
                          label="Follow-up Required"
                          color="warning"
                          size="small"
                          icon={<Warning />}
                        />
                      )}
                    </Box>
                  ))}
                  <Button
                    component={Link}
                    to="/consultations"
                    sx={{ mt: 2 }}
                  >
                    View All Consultations
                  </Button>
                </Box>
              ) : (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Psychology sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
                  <Typography variant="h6" color="text.secondary" gutterBottom>
                    No health assessments yet
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    Start your first health assessment to get AI-powered insights
                  </Typography>
                  <Button
                    variant="contained"
                    component={Link}
                    to="/symptom-checker"
                  >
                    Start Assessment
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Health Summary */}
        {profile && (
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  Health Profile Summary
                </Typography>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    Name: {profile.first_name} {profile.last_name}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Age: {new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear()} years
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Gender: {profile.gender}
                  </Typography>
                </Box>
                {profile.allergies && (
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="body2" fontWeight="medium">
                      Allergies:
                    </Typography>
                    <Typography variant="body2">
                      {profile.allergies}
                    </Typography>
                  </Box>
                )}
                {profile.current_medications && (
                  <Box>
                    <Typography variant="body2" fontWeight="medium">
                      Current Medications:
                    </Typography>
                    <Typography variant="body2">
                      {profile.current_medications}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Emergency Protocols */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h5" gutterBottom color="error">
                Emergency Information
              </Typography>
              <Typography variant="body2" paragraph>
                In case of medical emergency, call your local emergency services immediately.
              </Typography>
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="medium">
                  Emergency Signs:
                </Typography>
                <Typography variant="body2" component="ul">
                  <li>Severe chest pain or pressure</li>
                  <li>Difficulty breathing</li>
                  <li>Loss of consciousness</li>
                  <li>Severe bleeding</li>
                </Typography>
              </Box>
              <Button
                variant="outlined"
                color="error"
                onClick={() => window.open('/api/recommendations/emergency-protocols', '_blank')}
              >
                View Emergency Protocols
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default DashboardPage;
