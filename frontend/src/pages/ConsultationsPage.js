import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  Button,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Paper,
} from '@mui/material';
import {
  History,
  Warning,
  Info,
  CheckCircle,
  LocalHospital,
  Visibility,
  Assessment,
} from '@mui/icons-material';
import api from '../utils/api';

const ConsultationsPage = () => {
  const [consultations, setConsultations] = useState([]);
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    fetchConsultations();
  }, []);

  const fetchConsultations = async () => {
    try {
      setLoading(true);
      const response = await api.get('/patients/consultations');
      setConsultations(response.data.consultations);
    } catch (err) {
      setError('Failed to load consultation history');
      console.error('Fetch consultations error:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRecommendations = async (consultationId) => {
    try {
      const response = await api.get(`/recommendations/${consultationId}`);
      setRecommendations(response.data);
    } catch (err) {
      console.error('Fetch recommendations error:', err);
      setError('Failed to load recommendations');
    }
  };

  const handleViewDetails = async (consultation) => {
    setSelectedConsultation(consultation);
    await fetchRecommendations(consultation.id);
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedConsultation(null);
    setRecommendations(null);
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
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'reviewed': return 'success';
      case 'open': return 'primary';
      case 'closed': return 'default';
      default: return 'default';
    }
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Typography>Loading consultation history...</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
        <History sx={{ mr: 2, fontSize: 40, color: 'primary.main' }} />
        <Typography variant="h4" component="h1">
          Consultation History
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {consultations.length === 0 ? (
        <Paper sx={{ p: 4, textAlign: 'center' }}>
          <Assessment sx={{ fontSize: 64, color: 'grey.400', mb: 2 }} />
          <Typography variant="h6" color="text.secondary" gutterBottom>
            No consultation history found
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Start your first health assessment to begin tracking your health journey
          </Typography>
          <Button variant="contained" href="/symptom-checker">
            Start Assessment
          </Button>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {consultations.map((consultation) => {
            const symptoms = JSON.parse(consultation.symptoms || '[]');
            return (
              <Grid item xs={12} key={consultation.id}>
                <Card 
                  className={`consultation-card urgency-${consultation.urgency_level}`}
                  sx={{ '&:hover': { boxShadow: 4 } }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Box>
                        <Typography variant="h6" gutterBottom>
                          Assessment #{consultation.id}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {formatDate(consultation.created_at)}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Chip
                          label={consultation.urgency_level.toUpperCase()}
                          color={getUrgencyColor(consultation.urgency_level)}
                          size="small"
                        />
                        <Chip
                          label={consultation.status.toUpperCase()}
                          color={getStatusColor(consultation.status)}
                          size="small"
                          variant="outlined"
                        />
                      </Box>
                    </Box>

                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" fontWeight="medium" gutterBottom>
                        Symptoms ({symptoms.length}):
                      </Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                        {symptoms.slice(0, 5).map((symptom, index) => (
                          <Chip
                            key={index}
                            label={`${symptom.name || `Symptom ${symptom.symptom_id}`} (${symptom.severity})`}
                            size="small"
                            variant="outlined"
                          />
                        ))}
                        {symptoms.length > 5 && (
                          <Chip
                            label={`+${symptoms.length - 5} more`}
                            size="small"
                            variant="outlined"
                            color="primary"
                          />
                        )}
                      </Box>
                    </Box>

                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box>
                        <Typography variant="body2">
                          <strong>Severity Score:</strong> {consultation.severity_score}/20
                        </Typography>
                        {consultation.follow_up_required === 1 && (
                          <Chip
                            label="Follow-up Required"
                            color="warning"
                            size="small"
                            icon={<Warning />}
                            sx={{ mt: 1 }}
                          />
                        )}
                      </Box>
                      <Button
                        variant="outlined"
                        startIcon={<Visibility />}
                        onClick={() => handleViewDetails(consultation)}
                      >
                        View Details
                      </Button>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Detailed View Dialog */}
      <Dialog 
        open={dialogOpen} 
        onClose={handleCloseDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {selectedConsultation && `Assessment #${selectedConsultation.id} Details`}
        </DialogTitle>
        <DialogContent>
          {selectedConsultation && recommendations && (
            <Box>
              {/* Basic Info */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" gutterBottom>
                  Assessment Summary
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Typography variant="body2">
                      <strong>Date:</strong> {formatDate(selectedConsultation.created_at)}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2">
                      <strong>Status:</strong> {selectedConsultation.status}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2">
                      <strong>Urgency:</strong> {selectedConsultation.urgency_level}
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <Typography variant="body2">
                      <strong>Severity Score:</strong> {selectedConsultation.severity_score}/20
                    </Typography>
                  </Grid>
                </Grid>
              </Box>

              <Divider sx={{ my: 2 }} />

              {/* Analysis */}
              {recommendations.analysis && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    AI Analysis
                  </Typography>
                  {recommendations.analysis.primary_symptoms?.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" fontWeight="medium">Primary Symptoms:</Typography>
                      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                        {recommendations.analysis.primary_symptoms.map((symptom, index) => (
                          <Chip key={index} label={symptom} color="error" size="small" />
                        ))}
                      </Box>
                    </Box>
                  )}
                  
                  {recommendations.analysis.possible_conditions?.length > 0 && (
                    <Box>
                      <Typography variant="body2" fontWeight="medium">Possible Conditions:</Typography>
                      <List dense>
                        {recommendations.analysis.possible_conditions.map((condition, index) => (
                          <ListItem key={index}>
                            <ListItemIcon>
                              <Info color="primary" />
                            </ListItemIcon>
                            <ListItemText primary={condition} />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              {/* Recommendations */}
              {recommendations.recommendations && (
                <Box>
                  <Typography variant="h6" gutterBottom>
                    Recommendations
                  </Typography>
                  
                  {recommendations.recommendations.immediate_actions?.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" fontWeight="medium" color="error">
                        Immediate Actions:
                      </Typography>
                      <List dense>
                        {recommendations.recommendations.immediate_actions.map((action, index) => (
                          <ListItem key={index}>
                            <ListItemIcon>
                              <Warning color="error" />
                            </ListItemIcon>
                            <ListItemText primary={action} />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}

                  {recommendations.recommendations.lifestyle_recommendations?.length > 0 && (
                    <Box sx={{ mb: 2 }}>
                      <Typography variant="body2" fontWeight="medium" color="success.main">
                        Lifestyle Recommendations:
                      </Typography>
                      <List dense>
                        {recommendations.recommendations.lifestyle_recommendations.map((rec, index) => (
                          <ListItem key={index}>
                            <ListItemIcon>
                              <CheckCircle color="success" />
                            </ListItemIcon>
                            <ListItemText primary={rec} />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}

                  {recommendations.recommendations.when_to_seek_help?.length > 0 && (
                    <Box>
                      <Typography variant="body2" fontWeight="medium" color="warning.main">
                        When to Seek Medical Help:
                      </Typography>
                      <List dense>
                        {recommendations.recommendations.when_to_seek_help.map((help, index) => (
                          <ListItem key={index}>
                            <ListItemIcon>
                              <LocalHospital color="warning" />
                            </ListItemIcon>
                            <ListItemText primary={help} />
                          </ListItem>
                        ))}
                      </List>
                    </Box>
                  )}
                </Box>
              )}

              {/* AI Prediction Info */}
              {recommendations.ai_prediction && (
                <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    <strong>AI Model:</strong> {recommendations.ai_prediction.model_version} | 
                    <strong> Confidence:</strong> {(recommendations.ai_prediction.confidence_score * 100).toFixed(1)}% | 
                    <strong> Processing Time:</strong> {recommendations.ai_prediction.processing_time}ms
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Close</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ConsultationsPage;
