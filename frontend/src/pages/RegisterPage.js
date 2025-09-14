import React, { useState } from 'react';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  Link as MuiLink,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Stepper,
  Step,
  StepLabel,
  IconButton,
  InputAdornment,
  Chip,
} from '@mui/material';
import { Visibility, VisibilityOff } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const RegisterPage = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [formData, setFormData] = useState({
    // Basic Info
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    preferredLanguage: 'English',
    
    // Patient Info
    dateOfBirth: '',
    gender: '',
    address: '',
    emergencyContact: '',
    medicalHistory: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const steps = ['Basic Information', 'Personal Details', 'Medical Information'];

  // Password validation function
  const validatePassword = (password) => {
    const errors = [];
    
    if (password.length < 8) {
      errors.push('at least 8 characters');
    }
    
    if (!/[A-Z]/.test(password)) {
      errors.push('one uppercase letter');
    }
    
    if (!/[a-z]/.test(password)) {
      errors.push('one lowercase letter');
    }
    
    if (!/\d/.test(password)) {
      errors.push('one number');
    }
    
    if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>?]/.test(password)) {
      errors.push('one special character (!@#$%^&*()_+-=[]{}|;:,.<>?)');
    }
    
    return errors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: '',
      }));
    }
    
    // Real-time password matching validation
    if (name === 'confirmPassword' && value !== formData.password) {
      setErrors(prev => ({
        ...prev,
        confirmPassword: 'Passwords do not match',
      }));
    } else if (name === 'password' && formData.confirmPassword && value !== formData.confirmPassword) {
      setErrors(prev => ({
        ...prev,
        confirmPassword: 'Passwords do not match',
      }));
    } else if ((name === 'password' || name === 'confirmPassword') && value === (name === 'password' ? formData.confirmPassword : formData.password)) {
      // Clear password mismatch error when they match
      setErrors(prev => ({
        ...prev,
        confirmPassword: '',
      }));
    }
  };

  const validateStep = (step) => {
    const newErrors = {};

    if (step === 0) {
      // Basic Information validation
      if (!formData.firstName.trim()) {
        newErrors.firstName = 'First name is required';
      } else if (formData.firstName.length < 2) {
        newErrors.firstName = 'First name must be at least 2 characters';
      }

      if (!formData.lastName.trim()) {
        newErrors.lastName = 'Last name is required';
      } else if (formData.lastName.length < 2) {
        newErrors.lastName = 'Last name must be at least 2 characters';
      }

      if (!formData.email.trim()) {
        newErrors.email = 'Email is required';
      } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }

      if (!formData.password) {
        newErrors.password = 'Password is required';
      } else {
        const passwordErrors = validatePassword(formData.password);
        if (passwordErrors.length > 0) {
          newErrors.password = `Password must contain ${passwordErrors.join(', ')}`;
        }
      }

      if (!formData.confirmPassword) {
        newErrors.confirmPassword = 'Please confirm your password';
      } else if (formData.password !== formData.confirmPassword) {
        newErrors.confirmPassword = 'Passwords do not match';
      }

      if (!formData.phone.trim()) {
        newErrors.phone = 'Phone number is required';
      } else if (!/^\d{10}$/.test(formData.phone.replace(/\D/g, ''))) {
        newErrors.phone = 'Please enter a valid 10-digit phone number';
      }
    }

    if (step === 1) {
      // Personal Details validation
      if (!formData.dateOfBirth) {
        newErrors.dateOfBirth = 'Date of birth is required';
      }

      if (!formData.gender) {
        newErrors.gender = 'Gender is required';
      }

      if (!formData.address.trim()) {
        newErrors.address = 'Address is required';
      }

      if (!formData.emergencyContact.trim()) {
        newErrors.emergencyContact = 'Emergency contact is required';
      }
    }

    // Step 2 (Medical Information) is optional

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep((prevStep) => prevStep + 1);
    }
  };

  const handleBack = () => {
    setActiveStep((prevStep) => prevStep - 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateStep(activeStep)) {
      return;
    }

    setLoading(true);
    
    try {
      const result = await register(formData);

      if (result.success) {
        navigate('/dashboard');
      } else {
        setErrors({ submit: result.message || 'Registration failed. Please try again.' });
      }
    } catch (error) {
      setErrors({ submit: 'Network error. Please check your connection and try again.' });
    }

    setLoading(false);
  };

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                id="firstName"
                label="First Name"
                name="firstName"
                autoComplete="given-name"
                autoFocus
                value={formData.firstName}
                onChange={handleChange}
                error={!!errors.firstName}
                helperText={errors.firstName}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                id="lastName"
                label="Last Name"
                name="lastName"
                autoComplete="family-name"
                value={formData.lastName}
                onChange={handleChange}
                error={!!errors.lastName}
                helperText={errors.lastName}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                id="email"
                label="Email Address"
                name="email"
                autoComplete="email"
                value={formData.email}
                onChange={handleChange}
                error={!!errors.email}
                helperText={errors.email}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                name="password"
                label="Password"
                type={showPassword ? 'text' : 'password'}
                id="password"
                autoComplete="new-password"
                value={formData.password}
                onChange={handleChange}
                error={!!errors.password}
                helperText={errors.password || 'Password must contain at least 8 characters, one uppercase, one lowercase, one number, and one special character'}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              {formData.password && (
                <Box sx={{ 
                  mt: 2, 
                  p: 2, 
                  borderRadius: 3, 
                  bgcolor: 'rgba(255, 255, 255, 0.8)',
                  border: '1px solid',
                  borderColor: 'divider',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  backdropFilter: 'blur(10px)',
                  transition: 'all 0.3s ease'
                }}>
                  <Typography variant="caption" sx={{ 
                    mb: 1.5, 
                    display: 'block', 
                    fontWeight: 600, 
                    color: 'primary.main',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px'
                  }}>
                    🔐 Password Strength
                  </Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
                    <Chip 
                      label="✓ 8+ characters" 
                      size="small" 
                      color={formData.password.length >= 8 ? "success" : "error"}
                      variant="filled"
                      sx={{ 
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        transform: formData.password.length >= 8 ? 'scale(1.1) translateY(-2px)' : 'scale(1)',
                        fontWeight: 600,
                        boxShadow: formData.password.length >= 8 ? '0 4px 8px rgba(76, 175, 80, 0.3)' : 'none',
                        '&:hover': {
                          transform: 'scale(1.05) translateY(-1px)'
                        }
                      }}
                    />
                    <Chip 
                      label="✓ Uppercase (A-Z)" 
                      size="small" 
                      color={/[A-Z]/.test(formData.password) ? "success" : "error"}
                      variant="filled"
                      sx={{ 
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        transform: /[A-Z]/.test(formData.password) ? 'scale(1.1) translateY(-2px)' : 'scale(1)',
                        fontWeight: 600,
                        boxShadow: /[A-Z]/.test(formData.password) ? '0 4px 8px rgba(76, 175, 80, 0.3)' : 'none',
                        '&:hover': {
                          transform: 'scale(1.05) translateY(-1px)'
                        }
                      }}
                    />
                    <Chip 
                      label="✓ Lowercase (a-z)" 
                      size="small" 
                      color={/[a-z]/.test(formData.password) ? "success" : "error"}
                      variant="filled"
                      sx={{ 
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        transform: /[a-z]/.test(formData.password) ? 'scale(1.1) translateY(-2px)' : 'scale(1)',
                        fontWeight: 600,
                        boxShadow: /[a-z]/.test(formData.password) ? '0 4px 8px rgba(76, 175, 80, 0.3)' : 'none',
                        '&:hover': {
                          transform: 'scale(1.05) translateY(-1px)'
                        }
                      }}
                    />
                    <Chip 
                      label="✓ Number (0-9)" 
                      size="small" 
                      color={/\d/.test(formData.password) ? "success" : "error"}
                      variant="filled"
                      sx={{ 
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        transform: /\d/.test(formData.password) ? 'scale(1.1) translateY(-2px)' : 'scale(1)',
                        fontWeight: 600,
                        boxShadow: /\d/.test(formData.password) ? '0 4px 8px rgba(76, 175, 80, 0.3)' : 'none',
                        '&:hover': {
                          transform: 'scale(1.05) translateY(-1px)'
                        }
                      }}
                    />
                    <Chip 
                      label="✓ Special (!@#$%)" 
                      size="small" 
                      color={/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>?]/.test(formData.password) ? "success" : "error"}
                      variant="filled"
                      sx={{ 
                        transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                        transform: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>?]/.test(formData.password) ? 'scale(1.1) translateY(-2px)' : 'scale(1)',
                        fontWeight: 600,
                        boxShadow: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>?]/.test(formData.password) ? '0 4px 8px rgba(76, 175, 80, 0.3)' : 'none',
                        '&:hover': {
                          transform: 'scale(1.05) translateY(-1px)'
                        }
                      }}
                    />
                  </Box>
                </Box>
              )}
            </Grid>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                name="confirmPassword"
                label="Confirm Password"
                type={showConfirmPassword ? 'text' : 'password'}
                id="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle confirm password visibility"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        edge="end"
                      >
                        {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              {formData.confirmPassword && (
                <Box sx={{ 
                  mt: 2, 
                  p: 2, 
                  borderRadius: 3, 
                  bgcolor: formData.password === formData.confirmPassword ? 'rgba(76, 175, 80, 0.1)' : 'rgba(244, 67, 54, 0.1)',
                  border: '2px solid',
                  borderColor: formData.password === formData.confirmPassword ? 'success.main' : 'error.main',
                  boxShadow: formData.password === formData.confirmPassword ? 
                    '0 4px 12px rgba(76, 175, 80, 0.2)' : 
                    '0 4px 12px rgba(244, 67, 54, 0.2)',
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  transform: formData.password === formData.confirmPassword ? 'scale(1.02)' : 'scale(1)'
                }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ 
                      fontSize: '1.5rem',
                      animation: formData.password === formData.confirmPassword ? 
                        'pulse 2s infinite' : 'shake 0.5s ease-in-out',
                      '@keyframes pulse': {
                        '0%': { transform: 'scale(1)' },
                        '50%': { transform: 'scale(1.1)' },
                        '100%': { transform: 'scale(1)' }
                      },
                      '@keyframes shake': {
                        '0%, 100%': { transform: 'translateX(0)' },
                        '10%, 30%, 50%, 70%, 90%': { transform: 'translateX(-2px)' },
                        '20%, 40%, 60%, 80%': { transform: 'translateX(2px)' }
                      }
                    }}>
                      {formData.password === formData.confirmPassword ? '🔐' : '⚠️'}
                    </Box>
                    <Chip 
                      label={formData.password === formData.confirmPassword ? 
                        "🎉 Passwords Match Perfectly!" : 
                        "❌ Passwords Don't Match"
                      } 
                      size="medium" 
                      color={formData.password === formData.confirmPassword ? "success" : "error"}
                      variant="filled"
                      sx={{ 
                        fontWeight: 700,
                        fontSize: '0.9rem',
                        py: 1,
                        px: 2,
                        borderRadius: 3,
                        boxShadow: formData.password === formData.confirmPassword ? 
                          '0 4px 8px rgba(76, 175, 80, 0.3)' : 
                          '0 4px 8px rgba(244, 67, 54, 0.3)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'translateY(-2px)',
                          boxShadow: formData.password === formData.confirmPassword ? 
                            '0 6px 12px rgba(76, 175, 80, 0.4)' : 
                            '0 6px 12px rgba(244, 67, 54, 0.4)'
                        }
                      }}
                    />
                  </Box>
                  {formData.password !== formData.confirmPassword && (
                    <Typography variant="caption" sx={{ 
                      mt: 1, 
                      display: 'block', 
                      color: 'error.main',
                      fontWeight: 500,
                      fontStyle: 'italic'
                    }}>
                      💡 Tip: Make sure both passwords are exactly the same
                    </Typography>
                  )}
                </Box>
              )}
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                id="phone"
                label="Phone Number"
                name="phone"
                autoComplete="tel"
                value={formData.phone}
                onChange={handleChange}
                error={!!errors.phone}
                helperText={errors.phone}
                placeholder="Enter 10-digit phone number"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth>
                <InputLabel id="language-label">Preferred Language</InputLabel>
                <Select
                  labelId="language-label"
                  id="preferredLanguage"
                  name="preferredLanguage"
                  value={formData.preferredLanguage}
                  label="Preferred Language"
                  onChange={handleChange}
                >
                  <MenuItem value="English">English</MenuItem>
                  <MenuItem value="Telugu">Telugu (తెలుగు)</MenuItem>
                  <MenuItem value="Hindi">Hindi (हिंदी)</MenuItem>
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        );

      case 1:
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                required
                fullWidth
                id="dateOfBirth"
                label="Date of Birth"
                name="dateOfBirth"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={formData.dateOfBirth}
                onChange={handleChange}
                error={!!errors.dateOfBirth}
                helperText={errors.dateOfBirth}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth required>
                <InputLabel id="gender-label">Gender</InputLabel>
                <Select
                  labelId="gender-label"
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  label="Gender"
                  onChange={handleChange}
                  error={!!errors.gender}
                >
                  <MenuItem value="male">Male</MenuItem>
                  <MenuItem value="female">Female</MenuItem>
                  <MenuItem value="other">Other</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                id="address"
                label="Address"
                name="address"
                multiline
                rows={3}
                value={formData.address}
                onChange={handleChange}
                error={!!errors.address}
                helperText={errors.address}
                placeholder="Enter your complete address including village/city, district, state"
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                required
                fullWidth
                id="emergencyContact"
                label="Emergency Contact"
                name="emergencyContact"
                value={formData.emergencyContact}
                onChange={handleChange}
                error={!!errors.emergencyContact}
                helperText={errors.emergencyContact}
                placeholder="Emergency contact name and phone number"
              />
            </Grid>
          </Grid>
        );

      case 2:
        return (
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom>
                Medical Information (Optional)
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                This information helps us provide better health recommendations
              </Typography>
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                id="medicalHistory"
                label="Medical History"
                name="medicalHistory"
                multiline
                rows={4}
                value={formData.medicalHistory}
                onChange={handleChange}
                placeholder="Please mention any chronic conditions, allergies, medications, or significant medical history"
              />
            </Grid>
          </Grid>
        );

      default:
        return 'Unknown step';
    }
  };

  return (
    <Container component="main" maxWidth="md">
      <Box
        sx={{
          marginTop: 4,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <Paper elevation={3} sx={{ padding: 4, width: '100%' }}>
          <Typography component="h1" variant="h4" align="center" gutterBottom>
            Join Rural Healthcare AI
          </Typography>
          <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 3 }}>
            Get AI-powered health assistance in your preferred language
          </Typography>

          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label, index) => (
              <Step key={label}>
                <StepLabel 
                  sx={{
                    '& .MuiStepLabel-label': {
                      fontWeight: index === activeStep ? 700 : 400,
                      color: index === activeStep ? 'primary.main' : 'text.secondary'
                    }
                  }}
                >
                  {label}
                </StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Step Information */}
          <Box sx={{ 
            mb: 3, 
            p: 2, 
            bgcolor: 'info.light', 
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'info.main'
          }}>
            <Typography variant="body2" align="center" sx={{ fontWeight: 600, color: 'info.dark' }}>
              📍 Step {activeStep + 1} of {steps.length}: {steps[activeStep]}
              {activeStep > 0 && (
                <span style={{ marginLeft: '10px', fontSize: '0.9em', opacity: 0.8 }}>
                  (You can go back to previous steps)
                </span>
              )}
            </Typography>
          </Box>

          {errors.submit && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errors.submit}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            {renderStepContent(activeStep)}

            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
              <Button
                disabled={activeStep === 0}
                onClick={handleBack}
                sx={{ 
                  mr: 1,
                  py: 1.5, 
                  px: 4,
                  borderRadius: 3,
                  textTransform: 'none',
                  fontWeight: 600,
                  opacity: activeStep === 0 ? 0.3 : 1,
                  transform: activeStep === 0 ? 'scale(0.95)' : 'scale(1)',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: activeStep === 0 ? 'scale(0.95)' : 'scale(1.05)',
                    bgcolor: 'action.hover'
                  },
                  '&:disabled': {
                    opacity: 0.3,
                    cursor: 'not-allowed'
                  }
                }}
                startIcon={activeStep > 0 ? '←' : '⊘'}
              >
                {activeStep === 0 ? 'First Step' : 'Back'}
              </Button>
              
              {activeStep === steps.length - 1 ? (
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                  sx={{ 
                    py: 1.5, 
                    px: 4,
                    borderRadius: 3,
                    textTransform: 'none',
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 16px rgba(25, 118, 210, 0.4)'
                    }
                  }}
                  endIcon={loading ? '⏳' : '🚀'}
                >
                  {loading ? 'Creating Account...' : 'Create Account'}
                </Button>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleNext}
                  sx={{ 
                    py: 1.5, 
                    px: 4,
                    borderRadius: 3,
                    textTransform: 'none',
                    fontWeight: 700,
                    boxShadow: '0 4px 12px rgba(25, 118, 210, 0.3)',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-2px)',
                      boxShadow: '0 6px 16px rgba(25, 118, 210, 0.4)'
                    }
                  }}
                  endIcon="→"
                >
                  Next
                </Button>
              )}
            </Box>

            <Box textAlign="center" sx={{ mt: 3 }}>
              <Typography variant="body2">
                Already have an account?{' '}
                <MuiLink component={Link} to="/login" variant="body2">
                  Sign in here
                </MuiLink>
              </Typography>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default RegisterPage;
