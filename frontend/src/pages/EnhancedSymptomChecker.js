import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  Alert,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Paper,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  IconButton,
  Badge,
  Tabs,
  Tab,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Fab,
  Divider
} from '@mui/material';
import {
  LocalHospital,
  Warning,
  CheckCircle,
  Info,
  Phone,
  Mic,
  MicOff,
  Translate,
  ReportProblem,
  HealthAndSafety,
  ContactPhone,
  VoiceChat,
  VideoCall,
  Chat,
  ExpandMore,
  RecordVoiceOver,
  Language,
  Stop,
  PlayArrow,
  LocationOn,
  AccessTime
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';

const EnhancedSymptomChecker = () => {
  // State management
  const [language, setLanguage] = useState('en');
  const [inputMethod, setInputMethod] = useState('text'); // 'text' or 'voice'
  const [symptoms, setSymptoms] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [urgencyLevel, setUrgencyLevel] = useState(null);
  const [showTeleConsult, setShowTeleConsult] = useState(false);
  const [nearbyDoctors, setNearbyDoctors] = useState([]);
  const [tabValue, setTabValue] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  
  const { user } = useAuth();

  // Language options
  const languages = [
    { code: 'en', name: 'English', flag: '🇺🇸' },
    { code: 'te', name: 'తెలుగు (Telugu)', flag: '🇮🇳' },
    { code: 'hi', name: 'हिंदी (Hindi)', flag: '🇮🇳' }
  ];

  // Sample nearby doctors/NGOs data
  const sampleDoctors = [
    {
      id: 1,
      name: 'Dr. Priya Sharma',
      specialty: 'General Medicine',
      distance: '2.3 km',
      available: true,
      rating: 4.8,
      consultationFee: 'Free (NGO)',
      languages: ['Telugu', 'Hindi', 'English'],
      contact: '+91-9876543210'
    },
    {
      id: 2,
      name: 'Rural Health Clinic',
      specialty: 'Primary Healthcare',
      distance: '5.1 km',
      available: true,
      rating: 4.5,
      consultationFee: '₹100',
      languages: ['Telugu', 'English'],
      contact: '+91-9876543211'
    },
    {
      id: 3,
      name: 'Dr. Rajesh Kumar',
      specialty: 'Family Medicine',
      distance: '8.7 km',
      available: false,
      nextAvailable: '2:00 PM',
      rating: 4.9,
      consultationFee: '₹200',
      languages: ['Hindi', 'English'],
      contact: '+91-9876543212'
    }
  ];

  // Voice recognition setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      window.recognition = new SpeechRecognition();
      window.recognition.continuous = false;
      window.recognition.interimResults = false;
      
      // Set language based on selection
      const langCode = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
      window.recognition.lang = langCode;
    }
  }, [language]);

  // Start voice recognition
  const startListening = () => {
    if (window.recognition) {
      setIsListening(true);
      window.recognition.start();
      
      window.recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setSymptoms(prev => prev + ' ' + transcript);
        setIsListening(false);
      };
      
      window.recognition.onerror = () => {
        setIsListening(false);
      };
      
      window.recognition.onend = () => {
        setIsListening(false);
      };
    }
  };

  // Stop voice recognition
  const stopListening = () => {
    if (window.recognition) {
      window.recognition.stop();
      setIsListening(false);
    }
  };

  // Translate symptoms if not in English
  const translateSymptoms = async (text, fromLang, toLang = 'en') => {
    if (fromLang === 'en') return text;
    
    // Simulate translation API call
    // In real implementation, use Google Translate API
    const translations = {
      'te': {
        'తలనొప్పి': 'headache',
        'జ్వరం': 'fever',
        'దగ్గు': 'cough',
        'పొట్ట నొప్పి': 'stomach pain'
      },
      'hi': {
        'सिरदर्द': 'headache',
        'बुखार': 'fever',
        'खांसी': 'cough',
        'पेट दर्द': 'stomach pain'
      }
    };
    
    let translatedText = text.toLowerCase();
    if (translations[fromLang]) {
      Object.entries(translations[fromLang]).forEach(([original, translated]) => {
        translatedText = translatedText.replace(original, translated);
      });
    }
    
    return translatedText;
  };

  // Analyze symptoms with AI
  const analyzeSymptoms = async () => {
    if (!symptoms.trim()) {
      alert('Please enter your symptoms');
      return;
    }

    setLoading(true);
    setError(''); // Clear any previous errors
    
    try {
      // Translate symptoms to English if needed
      const translatedSymptoms = await translateSymptoms(symptoms, language);
      
      // Call AI analysis API (works with or without authentication)
      const response = await api.post('/api/symptoms/analyze', {
        symptoms: translatedSymptoms,
        language: language,
        patientId: user?.id
      });

      const result = response.data;
      console.log('AI Analysis Result:', result);
      
      // Set analysis result with proper mapping
      setAnalysis({
        analysis: result.analysis,
        recommendations: result.recommendations || [],
        severity: result.urgency_level || result.severity || 'MEDIUM',
        severity_score: result.severity_score || 5,
        urgency_level: result.urgency_level || 'MEDIUM',
        follow_up_required: result.follow_up_required || false,
        confidence_score: result.confidence_score || 0.8,
        emergency_protocol: result.emergency_protocol || false,
        localized_message: result.localized_message
      });
      
      // Determine urgency level and show appropriate actions
      determineUrgencyActions(result);
      
      // Move to results step
      setActiveStep(3);
      
    } catch (error) {
      console.error('Analysis error:', error);
      
      if (error.response?.status === 401) {
        setError('Authentication required for full analysis. You can still get basic recommendations.');
        // Provide basic analysis without API call
        provideFallbackAnalysis();
      } else {
        setError('Error analyzing symptoms. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Provide basic fallback analysis for non-authenticated users
  const provideFallbackAnalysis = () => {
    const basicAnalysis = {
      analysis: `Based on your symptoms "${symptoms}", here are some general recommendations:`,
      recommendations: [
        'Monitor your symptoms closely',
        'Stay hydrated and get adequate rest',
        'Consult with a healthcare provider if symptoms persist',
        'Seek immediate medical attention if symptoms worsen'
      ],
      severity: 'MEDIUM',
      severity_score: 5,
      urgency_level: 'MEDIUM',
      follow_up_required: true,
      confidence_score: 0.6,
      emergency_protocol: false,
      localized_message: 'Please consult with a healthcare professional for proper diagnosis.'
    };
    
    setAnalysis(basicAnalysis);
    determineUrgencyActions(basicAnalysis);
    setActiveStep(3);
  };

  // Determine urgency level and required actions
  const determineUrgencyActions = (analysisResult) => {
    const urgencyLevel = analysisResult.urgency_level || analysisResult.severity || 'MEDIUM';
    
    if (urgencyLevel === 'HIGH' || urgencyLevel === 'critical' || urgencyLevel === 'severe') {
      setUrgencyLevel('red');
      setShowTeleConsult(true);
      setNearbyDoctors(sampleDoctors);
    } else if (urgencyLevel === 'MEDIUM' || urgencyLevel === 'moderate') {
      setUrgencyLevel('yellow');
      setShowTeleConsult(true);
      setNearbyDoctors(sampleDoctors.filter(doc => doc.available));
    } else {
      setUrgencyLevel('green');
      setShowTeleConsult(false);
    }
  };

  // Get urgency color and message
  const getUrgencyInfo = () => {
    switch (urgencyLevel) {
      case 'red':
        return {
          color: '#f44336',
          icon: <ReportProblem />,
          title: 'Emergency - Seek Immediate Care',
          message: 'Your symptoms indicate a potentially serious condition. Please contact emergency services or visit the nearest hospital immediately.'
        };
      case 'yellow':
        return {
          color: '#ff9800',
          icon: <Warning />,
          title: 'Moderate - Consult a Doctor',
          message: 'Your symptoms suggest you should consult with a healthcare provider within 24-48 hours.'
        };
      case 'green':
        return {
          color: '#4caf50',
          icon: <CheckCircle />,
          title: 'Mild - Self Care Recommended',
          message: 'Your symptoms appear to be mild. Follow the home remedies and health tips provided.'
        };
      default:
        return null;
    }
  };

  // Connect to teleconsultation
  const connectToDoctor = (doctor, method) => {
    alert(`Connecting to ${doctor.name} via ${method}...\nContact: ${doctor.contact}`);
    // In real implementation, integrate with video calling APIs
  };

  const urgencyInfo = getUrgencyInfo();

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Paper elevation={3} sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
          <HealthAndSafety sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
          <Typography variant="h4" component="h1" gutterBottom>
            AI Symptom Checker 🤖
          </Typography>
        </Box>

        {/* Language Selection */}
        <Box sx={{ mb: 3 }}>
          <FormControl fullWidth>
            <InputLabel>Select Language / భాష ఎంచుకోండి / भाषा चुनें</InputLabel>
            <Select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              label="Select Language"
            >
              {languages.map((lang) => (
                <MenuItem key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Input Method Tabs */}
        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} sx={{ mb: 3 }}>
          <Tab icon={<Chat />} label="Text Input" />
          <Tab icon={<VoiceChat />} label="Voice Input" />
        </Tabs>

        {/* Symptom Input */}
        <Box sx={{ mb: 3 }}>
          {tabValue === 0 ? (
            <TextField
              fullWidth
              multiline
              rows={4}
              label={
                language === 'te' ? 'మీ లక్షణాలను వివరించండి' :
                language === 'hi' ? 'अपने लक्षणों का वर्णन करें' :
                'Describe your symptoms'
              }
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
              placeholder={
                language === 'te' ? 'ఉదాహరణ: తలనొప్పి, జ్వరం, దగ్గు...' :
                language === 'hi' ? 'उदाहरण: सिरदर्द, बुखार, खांसी...' :
                'Example: headache, fever, cough...'
              }
            />
          ) : (
            <Box sx={{ textAlign: 'center', p: 3, border: '2px dashed #ccc', borderRadius: 2 }}>
              <IconButton
                onClick={isListening ? stopListening : startListening}
                color={isListening ? 'secondary' : 'primary'}
                size="large"
                sx={{ mb: 2 }}
              >
                {isListening ? <MicOff sx={{ fontSize: 50 }} /> : <Mic sx={{ fontSize: 50 }} />}
              </IconButton>
              <Typography variant="h6">
                {isListening ? 
                  (language === 'te' ? 'వింటున్నాను...' : 
                   language === 'hi' ? 'सुन रहा हूँ...' : 'Listening...') :
                  (language === 'te' ? 'మాట్లాడటం ప్రారంభించండి' :
                   language === 'hi' ? 'बोलना शुरू करें' : 'Tap to start speaking')
                }
              </Typography>
              {symptoms && (
                <Typography variant="body2" sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                  {symptoms}
                </Typography>
              )}
            </Box>
          )}
        </Box>

        {/* Analyze Button */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Button
            variant="contained"
            size="large"
            onClick={analyzeSymptoms}
            disabled={loading || !symptoms.trim()}
            startIcon={loading ? <CircularProgress size={20} /> : <HealthAndSafety />}
            sx={{ px: 4, py: 1.5 }}
          >
            {loading ? 
              (language === 'te' ? 'విశ్లేషిస్తున్నాము...' :
               language === 'hi' ? 'विश्लेषण कर रहे हैं...' : 'Analyzing...') :
              (language === 'te' ? 'లక్షణాలను విశ్లేషించండి' :
               language === 'hi' ? 'लक्षणों का विश्लेषण करें' : 'Analyze Symptoms')
            }
          </Button>
        </Box>

        {/* Analysis Results */}
        {analysis && urgencyInfo && (
          <Box sx={{ mt: 4 }}>
            {/* Urgency Level Alert */}
            <Alert 
              severity={urgencyLevel === 'red' ? 'error' : urgencyLevel === 'yellow' ? 'warning' : 'success'}
              icon={urgencyInfo.icon}
              sx={{ mb: 3, fontSize: '1.1rem' }}
            >
              <Typography variant="h6" gutterBottom>
                {urgencyInfo.title}
              </Typography>
              <Typography>
                {urgencyInfo.message}
              </Typography>
            </Alert>

            {/* Analysis Details */}
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      🔍 Possible Conditions
                    </Typography>
                    <List>
                      {analysis.conditions?.map((condition, index) => (
                        <ListItem key={index}>
                          <ListItemIcon>
                            <LocalHospital color="primary" />
                          </ListItemIcon>
                          <ListItemText
                            primary={condition.name}
                            secondary={`Confidence: ${condition.confidence}%`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>

              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      💊 Recommendations
                    </Typography>
                    <List>
                      {analysis.recommendations?.map((rec, index) => (
                        <ListItem key={index}>
                          <ListItemIcon>
                            <CheckCircle color="success" />
                          </ListItemIcon>
                          <ListItemText primary={rec} />
                        </ListItem>
                      ))}
                    </List>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Box>
        )}

        {/* Teleconsultation Options */}
        {showTeleConsult && nearbyDoctors.length > 0 && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h5" gutterBottom sx={{ display: 'flex', alignItems: 'center' }}>
              <ContactPhone sx={{ mr: 1 }} />
              Connect with Healthcare Providers
            </Typography>
            
            <Grid container spacing={3}>
              {nearbyDoctors.map((doctor) => (
                <Grid item xs={12} md={6} key={doctor.id}>
                  <Card sx={{ height: '100%' }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                        <Typography variant="h6">{doctor.name}</Typography>
                        <Chip 
                          label={doctor.available ? 'Available' : 'Busy'} 
                          color={doctor.available ? 'success' : 'warning'}
                          size="small"
                        />
                      </Box>
                      
                      <Typography color="textSecondary" gutterBottom>
                        {doctor.specialty}
                      </Typography>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <LocationOn fontSize="small" sx={{ mr: 1 }} />
                        <Typography variant="body2">{doctor.distance}</Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <AccessTime fontSize="small" sx={{ mr: 1 }} />
                        <Typography variant="body2">
                          {doctor.available ? 'Available now' : `Next: ${doctor.nextAvailable}`}
                        </Typography>
                      </Box>
                      
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        Fee: {doctor.consultationFee}
                      </Typography>
                      
                      <Typography variant="body2" sx={{ mb: 2 }}>
                        Languages: {doctor.languages.join(', ')}
                      </Typography>
                      
                      {doctor.available && (
                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                          <Button
                            size="small"
                            variant="contained"
                            startIcon={<VideoCall />}
                            onClick={() => connectToDoctor(doctor, 'video call')}
                          >
                            Video Call
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Phone />}
                            onClick={() => connectToDoctor(doctor, 'voice call')}
                          >
                            Voice Call
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<Chat />}
                            onClick={() => connectToDoctor(doctor, 'chat')}
                          >
                            Chat
                          </Button>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* Emergency Contacts */}
        {urgencyLevel === 'red' && (
          <Box sx={{ mt: 4 }}>
            <Alert severity="error" sx={{ mb: 2 }}>
              <Typography variant="h6" gutterBottom>
                🚨 Emergency Contacts
              </Typography>
              <Typography gutterBottom>
                For immediate emergency assistance:
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Button
                  variant="contained"
                  color="error"
                  size="large"
                  startIcon={<Phone />}
                  href="tel:108"
                  sx={{ mr: 2, mb: 1 }}
                >
                  Emergency: 108
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  size="large"
                  startIcon={<LocalHospital />}
                  sx={{ mb: 1 }}
                >
                  Nearest Hospital
                </Button>
              </Box>
            </Alert>
          </Box>
        )}
      </Paper>
    </Container>
  );
};

export default EnhancedSymptomChecker;
