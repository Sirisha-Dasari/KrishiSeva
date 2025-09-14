import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Stepper,
  Step,
  StepLabel,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
} from '@mui/material';
import {
  Psychology,
  Add,
  Remove,
  Warning,
  Info,
  CheckCircle,
  LocalHospital,
  Assignment,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const SymptomCheckerPage = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [symptoms, setSymptoms] = useState([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState(null);
  const [showResults, setShowResults] = useState(false);
  const navigate = useNavigate();

  const steps = ['Select Symptoms', 'Add Details', 'AI Analysis', 'Results'];

  useEffect(() => {
    fetchSymptoms();
  }, []);

  const fetchSymptoms = async () => {
    try {
      console.log('🔄 Fetching symptoms from API...');
      const response = await api.get('/symptoms');
      console.log('✅ Symptoms response:', response.data);
      setSymptoms(response.data.symptoms);
      console.log('✅ Symptoms loaded:', response.data.symptoms.length);
    } catch (err) {
      console.error('❌ Fetch symptoms error:', err);
      console.error('❌ Error response:', err.response?.data);
      setError('Failed to load symptoms');
    }
  };

  const handleSymptomAdd = (symptom) => {
    if (!selectedSymptoms.find(s => s.symptom_id === symptom.id)) {
      setSelectedSymptoms([
        ...selectedSymptoms,
        {
          symptom_id: symptom.id,
          name: symptom.name,
          category: symptom.category,
          severity: '',
          duration: '',
          notes: '',
        },
      ]);
    }
  };

  const handleSymptomRemove = (symptomId) => {
    setSelectedSymptoms(selectedSymptoms.filter(s => s.symptom_id !== symptomId));
  };

  const handleSymptomUpdate = (symptomId, field, value) => {
    setSelectedSymptoms(selectedSymptoms.map(s =>
      s.symptom_id === symptomId ? { ...s, [field]: value } : s
    ));
  };

  const handleNext = () => {
    if (activeStep === 0 && selectedSymptoms.length === 0) {
      setError('Please select at least one symptom');
      return;
    }
    
    if (activeStep === 1) {
      const incompleteSeverity = selectedSymptoms.some(s => !s.severity);
      if (incompleteSeverity) {
        setError('Please specify severity for all symptoms');
        return;
      }
    }

    if (activeStep === 2) {
      analyzeSymptoms();
      return;
    }

    setError(null);
    setActiveStep((prevActiveStep) => prevActiveStep + 1);
  };

  const handleBack = () => {
    setActiveStep((prevActiveStep) => prevActiveStep - 1);
  };

  const analyzeSymptoms = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.post('/symptoms/analyze', {
        symptoms: selectedSymptoms,
        additional_info: additionalInfo,
      });

      setAnalysis(response.data);
      setActiveStep(3);
      setShowResults(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to analyze symptoms');
      console.error('Analysis error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartOver = () => {
    setActiveStep(0);
    setSelectedSymptoms([]);
    setAdditionalInfo('');
    setAnalysis(null);
    setShowResults(false);
    setError(null);
  };

  const handleViewDetails = () => {
    if (analysis?.consultation_id) {
      navigate(`/consultations`);
    }
  };

  const getSeverityColor = (urgency) => {
    switch (urgency) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'low': return 'success';
      default: return 'default';
    }
  };

  const renderSymptomSelection = () => (
    <Box>
      <Typography variant="h5" gutterBottom>
        Select Your Symptoms
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Choose the symptoms you're experiencing. You can add more details in the next step.
      </Typography>

      {/* Selected Symptoms */}
      {selectedSymptoms.length > 0 && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            Selected Symptoms ({selectedSymptoms.length})
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
            {selectedSymptoms.map((symptom) => (
              <Chip
                key={symptom.symptom_id}
                label={symptom.name}
                onDelete={() => handleSymptomRemove(symptom.symptom_id)}
                color="primary"
                variant="outlined"
              />
            ))}
          </Box>
        </Box>
      )}

      {/* Available Symptoms by Category */}
      {['General', 'Respiratory', 'Cardiovascular', 'Gastrointestinal', 'Neurological'].map((category) => (
        <Box key={category} sx={{ mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            {category}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {symptoms
              .filter(s => s.category === category)
              .map((symptom) => {
                const isSelected = selectedSymptoms.find(s => s.symptom_id === symptom.id);
                return (
                  <Chip
                    key={symptom.id}
                    label={symptom.name}
                    onClick={() => isSelected ? handleSymptomRemove(symptom.id) : handleSymptomAdd(symptom)}
                    color={isSelected ? 'primary' : 'default'}
                    variant={isSelected ? 'filled' : 'outlined'}
                    icon={isSelected ? <Remove /> : <Add />}
                    clickable
                  />
                );
              })}
          </Box>
        </Box>
      ))}
    </Box>
  );

  const renderSymptomDetails = () => (
    <Box>
      <Typography variant="h5" gutterBottom>
        Symptom Details
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Please provide more details about each symptom for a more accurate assessment.
      </Typography>

      {selectedSymptoms.map((symptom, index) => (
        <Card key={symptom.symptom_id} sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {symptom.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 2, flexWrap: 'wrap' }}>
              <FormControl sx={{ minWidth: 120 }}>
                <InputLabel>Severity</InputLabel>
                <Select
                  value={symptom.severity}
                  label="Severity"
                  onChange={(e) => handleSymptomUpdate(symptom.symptom_id, 'severity', e.target.value)}
                >
                  <MenuItem value="1">1 - Mild</MenuItem>
                  <MenuItem value="2">2</MenuItem>
                  <MenuItem value="3">3</MenuItem>
                  <MenuItem value="4">4</MenuItem>
                  <MenuItem value="5">5 - Moderate</MenuItem>
                  <MenuItem value="6">6</MenuItem>
                  <MenuItem value="7">7</MenuItem>
                  <MenuItem value="8">8</MenuItem>
                  <MenuItem value="9">9</MenuItem>
                  <MenuItem value="10">10 - Severe</MenuItem>
                </Select>
              </FormControl>
              <TextField
                label="Duration"
                placeholder="e.g., 2 days, 1 week"
                value={symptom.duration}
                onChange={(e) => handleSymptomUpdate(symptom.symptom_id, 'duration', e.target.value)}
                sx={{ minWidth: 150 }}
              />
            </Box>
            <TextField
              label="Additional Notes"
              placeholder="Any additional details about this symptom..."
              multiline
              rows={2}
              fullWidth
              value={symptom.notes}
              onChange={(e) => handleSymptomUpdate(symptom.symptom_id, 'notes', e.target.value)}
            />
          </CardContent>
        </Card>
      ))}

      <TextField
        label="Additional Information"
        placeholder="Any other information that might be relevant (recent activities, medications, etc.)..."
        multiline
        rows={3}
        fullWidth
        value={additionalInfo}
        onChange={(e) => setAdditionalInfo(e.target.value)}
        sx={{ mt: 2 }}
      />
    </Box>
  );

  const renderAnalyzing = () => (
    <Box sx={{ textAlign: 'center', py: 4 }}>
      <Psychology sx={{ fontSize: 80, color: 'primary.main', mb: 2, animation: 'pulse 2s infinite' }} />
      <Typography variant="h5" gutterBottom>
        AI Analysis in Progress
      </Typography>
      <Typography variant="body1" color="text.secondary" paragraph>
        Our AI is analyzing your symptoms and generating personalized recommendations...
      </Typography>
      <CircularProgress size={40} />
    </Box>
  );

  const renderResults = () => (
    <Box>
      <Typography variant="h5" gutterBottom>
        AI Analysis Results
      </Typography>
      
      {analysis && (
        <Box>
          {/* Urgency Level */}
          <Alert 
            severity={analysis.urgency_level === 'high' ? 'error' : analysis.urgency_level === 'medium' ? 'warning' : 'info'}
            sx={{ mb: 3 }}
          >
            <Typography variant="h6">
              Urgency Level: {analysis.urgency_level.toUpperCase()}
            </Typography>
            <Typography>
              Severity Score: {analysis.severity_score}/20
              {analysis.follow_up_required && ' - Follow-up recommended'}
            </Typography>
          </Alert>

          {/* Analysis */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Analysis Summary
              </Typography>
              {analysis.analysis?.primary_symptoms?.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" fontWeight="medium">Primary Symptoms:</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {analysis.analysis.primary_symptoms.map((symptom, index) => (
                      <Chip key={index} label={symptom} color="error" size="small" />
                    ))}
                  </Box>
                </Box>
              )}
              
              {analysis.analysis?.possible_conditions?.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" fontWeight="medium">Possible Conditions:</Typography>
                  <List dense>
                    {analysis.analysis.possible_conditions.map((condition, index) => (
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
            </CardContent>
          </Card>

          {/* AI Insights Section - OpenAI and Hugging Face Enhanced */}
          {(analysis.ai_enhanced || analysis.ai_insights?.length > 0) && (
            <Card sx={{ mb: 3, border: '2px solid', borderColor: 'primary.main' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Psychology sx={{ mr: 1, color: 'primary.main' }} />
                  <Typography variant="h6" color="primary.main">
                    Advanced AI Insights {analysis.ai_enhanced && '🤖'}
                  </Typography>
                  <Chip 
                    label={`Confidence: ${Math.round((analysis.confidence_score || 0.6) * 100)}%`}
                    color="primary" 
                    size="small" 
                    sx={{ ml: 2 }}
                  />
                </Box>

                {analysis.ai_insights?.length > 0 && analysis.ai_insights.map((insight, index) => (
                  <Box key={index} sx={{ mb: 2 }}>
                    {insight.likely_conditions?.length > 0 && (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" fontWeight="medium" color="primary.main">
                          🎯 AI-Detected Likely Conditions:
                        </Typography>
                        <List dense>
                          {insight.likely_conditions.map((condition, idx) => (
                            <ListItem key={idx} sx={{ pl: 3 }}>
                              <ListItemIcon>
                                <Assignment color="primary" fontSize="small" />
                              </ListItemIcon>
                              <ListItemText primary={condition} />
                            </ListItem>
                          ))}
                        </List>
                      </Box>
                    )}

                    {insight.rural_recommendations?.length > 0 && (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" fontWeight="medium" color="success.main">
                          🏥 Rural Healthcare Specific Recommendations:
                        </Typography>
                        <List dense>
                          {insight.rural_recommendations.map((rec, idx) => (
                            <ListItem key={idx} sx={{ pl: 3 }}>
                              <ListItemIcon>
                                <CheckCircle color="success" fontSize="small" />
                              </ListItemIcon>
                              <ListItemText primary={rec} />
                            </ListItem>
                          ))}
                        </List>
                      </Box>
                    )}

                    {insight.home_care_suggestions?.length > 0 && (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" fontWeight="medium" color="info.main">
                          🏠 Home Care Suggestions:
                        </Typography>
                        <List dense>
                          {insight.home_care_suggestions.map((suggestion, idx) => (
                            <ListItem key={idx} sx={{ pl: 3 }}>
                              <ListItemIcon>
                                <Info color="info" fontSize="small" />
                              </ListItemIcon>
                              <ListItemText primary={suggestion} />
                            </ListItem>
                          ))}
                        </List>
                      </Box>
                    )}

                    {insight.emergency_signs?.length > 0 && (
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" fontWeight="medium" color="error.main">
                          ⚠️ Emergency Warning Signs:
                        </Typography>
                        <List dense>
                          {insight.emergency_signs.map((sign, idx) => (
                            <ListItem key={idx} sx={{ pl: 3 }}>
                              <ListItemIcon>
                                <Warning color="error" fontSize="small" />
                              </ListItemIcon>
                              <ListItemText primary={sign} />
                            </ListItem>
                          ))}
                        </List>
                      </Box>
                    )}
                  </Box>
                ))}

                {/* Severity Insights from NLP */}
                {analysis.severity_insights && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Typography variant="body2" fontWeight="medium">
                      🧠 AI Severity Assessment:
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Overall Assessment: {analysis.severity_insights.overall_sentiment || 'Neutral'}
                      {analysis.severity_insights.pain_assessment && 
                        ` • Pain Level: ${analysis.severity_insights.pain_assessment}`
                      }
                    </Typography>
                  </Box>
                )}

                <Divider sx={{ my: 2 }} />
                <Typography variant="caption" color="text.secondary">
                  Enhanced by OpenAI GPT & Hugging Face Medical Models • Processing Time: {analysis.processing_time}ms
                </Typography>
              </CardContent>
            </Card>
          )}

          {/* Recommendations */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recommendations
              </Typography>
              
              {analysis.recommendations?.immediate_actions?.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" fontWeight="medium" color="error">
                    Immediate Actions:
                  </Typography>
                  <List dense>
                    {analysis.recommendations.immediate_actions.map((action, index) => (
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

              {analysis.recommendations?.lifestyle_recommendations?.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" fontWeight="medium" color="success.main">
                    Lifestyle Recommendations:
                  </Typography>
                  <List dense>
                    {analysis.recommendations.lifestyle_recommendations.map((rec, index) => (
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

              {analysis.recommendations?.when_to_seek_help?.length > 0 && (
                <Box>
                  <Typography variant="body2" fontWeight="medium" color="warning.main">
                    When to Seek Medical Help:
                  </Typography>
                  <List dense>
                    {analysis.recommendations.when_to_seek_help.map((help, index) => (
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
            </CardContent>
          </Card>

          {/* Disclaimer */}
          <Alert severity="info">
            <Typography variant="body2">
              <strong>Disclaimer:</strong> This assessment is for informational purposes only and should not replace professional medical advice. 
              If you have serious concerns about your health, please consult a healthcare provider immediately.
            </Typography>
          </Alert>
        </Box>
      )}
    </Box>
  );

  return (
    <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <Psychology sx={{ mr: 2, fontSize: 40, color: 'primary.main' }} />
          <Typography variant="h4" component="h1">
            AI Symptom Checker
          </Typography>
        </Box>

        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Box sx={{ minHeight: 400 }}>
          {activeStep === 0 && renderSymptomSelection()}
          {activeStep === 1 && renderSymptomDetails()}
          {activeStep === 2 && renderAnalyzing()}
          {activeStep === 3 && renderResults()}
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'row', pt: 2 }}>
          {activeStep === 3 ? (
            <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
              <Button
                variant="outlined"
                onClick={handleStartOver}
                startIcon={<Psychology />}
              >
                New Assessment
              </Button>
              <Button
                variant="contained"
                onClick={handleViewDetails}
                startIcon={<Assignment />}
              >
                View Details
              </Button>
            </Box>
          ) : (
            <>
              <Button
                color="inherit"
                disabled={activeStep === 0}
                onClick={handleBack}
                sx={{ mr: 1 }}
              >
                Back
              </Button>
              <Box sx={{ flex: '1 1 auto' }} />
              <Button 
                onClick={handleNext}
                disabled={loading}
                variant="contained"
              >
                {loading ? (
                  <>
                    <CircularProgress size={20} sx={{ mr: 1 }} />
                    Analyzing...
                  </>
                ) : (
                  activeStep === 2 ? 'Analyze Symptoms' : 'Next'
                )}
              </Button>
            </>
          )}
        </Box>
      </Paper>
    </Container>
  );
};

export default SymptomCheckerPage;
