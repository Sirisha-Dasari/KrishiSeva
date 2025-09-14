const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Import database
const Database = require('./database/connection');

// Import AI analyzer
const SimpleAIAnalyzer = require('../ai-models/fallback-ai-analyzer');

// Import middleware
const { authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5001;

// Initialize AI Analyzer
const aiAnalyzer = new SimpleAIAnalyzer();

// Trust proxy for rate limiting
app.set('trust proxy', 1);

// Initialize database
let db = null;

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// CORS configuration for multiple origins
const corsOptions = {
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Basic middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ message: 'Healthcare API is working!' });
});

// Enhanced Auth endpoints with validation
app.post('/api/auth/register', async (req, res) => {
  try {
    const { 
      email, 
      password, 
      firstName, 
      lastName, 
      phone, 
      dateOfBirth, 
      gender, 
      address,
      emergencyContact,
      medicalHistory,
      preferredLanguage = 'English'
    } = req.body;

    // Input validation
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ 
        error: 'Required fields missing',
        required: ['email', 'password', 'firstName', 'lastName']
      });
    }

    if (password.length < 6) {
      return res.status(400).json({ 
        error: 'Password must be at least 6 characters long'
      });
    }

    // Check if user already exists
    const existingUser = await db.get('SELECT email FROM users WHERE email = ?', [email]);

    if (existingUser) {
      return res.status(409).json({ error: 'User already exists with this email' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create username from email (before @ symbol)
    const username = email.split('@')[0];

    // Insert user with proper column name
    const result = await db.run(`
      INSERT INTO users (username, email, password_hash, role, created_at)
      VALUES (?, ?, ?, 'patient', datetime('now'))
    `, [username, email, passwordHash]);

    const userId = result.id;

    // Insert patient details
    await db.run(`
      INSERT INTO patients (user_id, first_name, last_name, date_of_birth, gender, phone, address, emergency_contact, medical_history, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `, [userId, firstName, lastName, dateOfBirth, gender, phone, address, emergencyContact, medicalHistory]);

    res.status(201).json({ 
      message: 'User registered successfully',
      userId: userId,
      preferredLanguage: preferredLanguage
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Get user with hashed password
    const user = await db.get(`
      SELECT u.*, p.id as patient_id, p.first_name, p.last_name, p.date_of_birth, p.gender, p.address 
      FROM users u 
      LEFT JOIN patients p ON u.id = p.user_id 
      WHERE u.email = ?
    `, [email]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Compare password with hash
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate simple token (in production, use JWT)
    const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');

    res.json({
      message: 'Login successful',
      token: token,
      user: {
        id: user.user_id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        role: user.role,
        preferredLanguage: user.preferred_language,
        patientId: user.patient_id
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Auth verification endpoint
app.get('/api/auth/verify', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      // Verify JWT token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Get user from database
      const user = await db.get(`
        SELECT u.*, p.id as patient_id, p.first_name, p.last_name, p.date_of_birth, p.gender, p.address 
        FROM users u 
        LEFT JOIN patients p ON u.id = p.user_id 
        WHERE u.id = ?
      `, [decoded.id]);

      if (!user) {
        return res.status(401).json({ error: 'Invalid token' });
      }

      res.json({
        user: {
          id: user.id,
          email: user.email,
          username: user.username,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          patientId: user.patient_id
        }
      });

    } catch (decodeError) {
      console.error('JWT verification failed:', decodeError);
      return res.status(401).json({ error: 'Invalid or expired token' });
      return res.status(401).json({ error: 'Invalid token format' });
    }

  } catch (error) {
    console.error('Token verification error:', error);
    res.status(500).json({ error: 'Internal server error during verification' });
  }
});

// Get current user's profile
app.get('/api/patients/profile', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      // Decode the simple token
      const decoded = Buffer.from(token, 'base64').toString();
      const [userId, timestamp] = decoded.split(':');
      
      // Get user and patient data
      const patient = await db.get(`
        SELECT u.*, p.* 
        FROM users u 
        JOIN patients p ON u.id = p.user_id 
        WHERE u.id = ?
      `, [userId]);

      if (!patient) {
        return res.status(404).json({ error: 'Patient profile not found' });
      }

      res.json({
        patient: {
          first_name: patient.first_name,
          last_name: patient.last_name,
          date_of_birth: patient.date_of_birth,
          gender: patient.gender,
          phone: patient.phone,
          address: patient.address,
          emergency_contact: patient.emergency_contact,
          medical_history: patient.medical_history,
          allergies: patient.allergies,
          current_medications: patient.current_medications
        }
      });

    } catch (decodeError) {
      return res.status(401).json({ error: 'Invalid token format' });
    }

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error fetching profile' });
  }
});

// Get consultations for the authenticated patient
app.get('/api/patients/consultations', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    try {
      // Decode the simple token
      const decoded = Buffer.from(token, 'base64').toString();
      const [userId, timestamp] = decoded.split(':');
      
      // Get patient ID from user ID
      const patient = await db.get('SELECT id FROM patients WHERE user_id = ?', [userId]);
      
      if (!patient) {
        return res.status(404).json({ error: 'Patient not found' });
      }

      // Get consultations for this patient
      const consultations = await db.all(`
        SELECT 
          id,
          patient_id,
          symptoms,
          diagnosis,
          recommendations,
          severity,
          language,
          created_at
        FROM consultations 
        WHERE patient_id = ? 
        ORDER BY created_at DESC
      `, [patient.id]);

      res.json({ 
        success: true, 
        consultations: consultations || [] 
      });

    } catch (decodeError) {
      console.error('Token decode error:', decodeError);
      return res.status(401).json({ error: 'Invalid token format' });
    }

  } catch (error) {
    console.error('Consultations fetch error:', error);
    res.status(500).json({ error: 'Internal server error fetching consultations' });
  }
});

// Get all available symptoms
app.get('/api/symptoms', async (req, res) => {
  try {
    console.log('🔍 Fetching symptoms from database...');
    const symptoms = await db.all('SELECT * FROM symptoms ORDER BY category, name');
    console.log('✅ Found symptoms:', symptoms.length);
    console.log('📋 Sample symptoms:', symptoms.slice(0, 2));
    
    res.json({ symptoms });
  } catch (error) {
    console.error('❌ Get symptoms error:', error);
    res.status(500).json({ error: 'Failed to load symptoms' });
  }
});

// Enhanced Symptom Checker with AI-like responses
app.post('/api/symptoms/analyze', authenticateToken, async (req, res) => {
  try {
    const { symptoms, language = 'English' } = req.body;

    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({ error: 'Symptoms are required' });
    }

    // Get patient ID from authenticated user
    console.log('🔍 Looking for patient with user_id:', req.user.id);
    console.log('👤 Authenticated user:', req.user);
    
    const patient = await db.get(
      'SELECT id FROM patients WHERE user_id = ?',
      [req.user.id]
    );

    console.log('👥 Found patient:', patient);

    if (!patient) {
      return res.status(404).json({ error: 'Patient profile not found' });
    }

    const patientId = patient.id;
    console.log('🆔 Using patient_id:', patientId);

    // Enhanced AI symptom analysis
    console.log('🔍 Starting enhanced AI analysis...');
    const symptomAnalysis = await aiAnalyzer.analyzeSymptoms(symptoms, '', language);
    console.log('✅ AI analysis completed:', symptomAnalysis.aiEnhanced ? 'AI-powered' : 'Rule-based');
    
    // Store consultation
    const consultationId = await new Promise((resolve, reject) => {
      db.run(`
        INSERT INTO consultations (
          patient_id, symptoms, diagnosis, recommendations, 
          urgency_level, language, created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
      `, [
        patientId, 
        JSON.stringify(symptoms), 
        symptomAnalysis.diagnosis,
        JSON.stringify(symptomAnalysis.recommendations),
        symptomAnalysis.urgencyLevel,
        language
      ], function(err) {
        if (err) reject(err);
        resolve(this.lastID);
      });
    });

    res.json({
      consultationId,
      analysis: symptomAnalysis,
      language: language
    });

  } catch (error) {
    console.error('Symptom analysis error:', error);
    res.status(500).json({ error: 'Error analyzing symptoms' });
  }
});

// Enhanced symptom analysis function
function analyzeSymptoms(symptoms, language) {
  const symptomText = symptoms.join(' ').toLowerCase();
  
  // Emergency symptoms (Red - Immediate attention)
  const emergencyKeywords = ['chest pain', 'difficulty breathing', 'severe bleeding', 'unconscious', 'stroke', 'heart attack', 'severe abdominal pain'];
  const emergencyMatch = emergencyKeywords.some(keyword => symptomText.includes(keyword));
  
  // Urgent symptoms (Yellow - See doctor)
  const urgentKeywords = ['high fever', 'persistent vomiting', 'severe headache', 'dehydration', 'infection'];
  const urgentMatch = urgentKeywords.some(keyword => symptomText.includes(keyword));
  
  if (emergencyMatch) {
    return {
      urgencyLevel: 'HIGH',
      color: 'red',
      diagnosis: 'Emergency condition detected',
      recommendations: [
        'Seek immediate medical attention',
        'Call emergency services: 108',
        'Go to nearest hospital immediately',
        'Do not delay treatment'
      ],
      severity: 9,
      nextSteps: 'emergency',
      localizedMessage: language === 'Telugu' ? 'తక్షణ వైద్య సహায్యం అవసరం' : 
                       language === 'Hindi' ? 'तत्काल चिकित्सा सहायता की आवश्यकता' : 
                       'Immediate medical attention required'
    };
  }
  
  if (urgentMatch) {
    return {
      urgencyLevel: 'MEDIUM',
      color: 'yellow',
      diagnosis: 'Condition requires medical consultation',
      recommendations: [
        'Consult a doctor within 24 hours',
        'Monitor symptoms closely',
        'Stay hydrated and rest',
        'Contact teleconsultation if symptoms worsen'
      ],
      severity: 6,
      nextSteps: 'doctor_consultation',
      localizedMessage: language === 'Telugu' ? 'వైద్యుని సలహా అవసరం' : 
                       language === 'Hindi' ? 'डॉक्टर की सलाह की आवश्यकता' : 
                       'Doctor consultation recommended'
    };
  }
  
  // Mild symptoms (Green - Home care)
  return {
    urgencyLevel: 'LOW',
    color: 'green',
    diagnosis: 'Mild symptoms - Home care recommended',
    recommendations: [
      'Rest and stay hydrated',
      'Monitor symptoms for 2-3 days',
      'Use home remedies as appropriate',
      'Consult doctor if symptoms persist'
    ],
    severity: 3,
    nextSteps: 'home_care',
    localizedMessage: language === 'Telugu' ? 'ఇంటి వైద్యం సరిపోతుంది' : 
                     language === 'Hindi' ? 'घरेलू उपचार पर्याप्त है' : 
                     'Home care is sufficient'
  };
}

// Patient profile endpoints
app.get('/api/patients/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const patient = await new Promise((resolve, reject) => {
      db.get(`
        SELECT u.*, p.* 
        FROM users u 
        JOIN patients p ON u.id = p.user_id 
        WHERE u.id = ?
      `, [id], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json(patient);
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({ error: 'Error fetching patient data' });
  }
});

// Consultation history
app.get('/api/patients/:id/consultations', async (req, res) => {
  try {
    const { id } = req.params;
    
    const consultations = await new Promise((resolve, reject) => {
      db.all(`
        SELECT * FROM consultations 
        WHERE patient_id = (SELECT patient_id FROM patients WHERE user_id = ?)
        ORDER BY created_at DESC
        LIMIT 10
      `, [id], (err, rows) => {
        if (err) reject(err);
        resolve(rows);
      });
    });

    res.json(consultations);
  } catch (error) {
    console.error('Error fetching consultations:', error);
    res.status(500).json({ error: 'Error fetching consultation history' });
  }
});

// Health records upload endpoint
app.post('/api/patients/:id/records', async (req, res) => {
  try {
    const { id } = req.params;
    const { recordType, description, date, uploadedFile } = req.body;

    const recordId = await new Promise((resolve, reject) => {
      db.run(`
        INSERT INTO health_records (
          patient_id, record_type, description, record_date, 
          file_path, created_at
        )
        VALUES (
          (SELECT patient_id FROM patients WHERE user_id = ?),
          ?, ?, ?, ?, datetime('now')
        )
      `, [id, recordType, description, date, uploadedFile], function(err) {
        if (err) reject(err);
        resolve(this.lastID);
      });
    });

    res.status(201).json({ 
      message: 'Health record uploaded successfully',
      recordId: recordId
    });

  } catch (error) {
    console.error('Error uploading health record:', error);
    res.status(500).json({ error: 'Error uploading health record' });
  }
});

// Preventive health alerts
app.get('/api/patients/:id/alerts', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get patient info to generate relevant alerts
    const patient = await new Promise((resolve, reject) => {
      db.get(`
        SELECT p.*, u.preferred_language 
        FROM patients p 
        JOIN users u ON p.user_id = u.id 
        WHERE u.id = ?
      `, [id], (err, row) => {
        if (err) reject(err);
        resolve(row);
      });
    });

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const alerts = generateHealthAlerts(patient);
    res.json(alerts);

  } catch (error) {
    console.error('Error generating health alerts:', error);
    res.status(500).json({ error: 'Error generating health alerts' });
  }
});

function generateHealthAlerts(patient) {
  const alerts = [];
  const today = new Date();
  const age = patient.date_of_birth ? Math.floor((today - new Date(patient.date_of_birth)) / (365.25 * 24 * 60 * 60 * 1000)) : 0;

  // Vaccination reminders
  if (age >= 65) {
    alerts.push({
      type: 'vaccination',
      priority: 'medium',
      title: 'Annual Flu Vaccination Due',
      message: 'Schedule your annual flu vaccination',
      dueDate: new Date(today.getFullYear(), 9, 1), // October 1st
      category: 'preventive'
    });
  }

  // Maternal care alerts (if female and age appropriate)
  if (patient.gender === 'female' && age >= 18 && age <= 45) {
    alerts.push({
      type: 'maternal',
      priority: 'high',
      title: 'Regular Health Checkup',
      message: 'Schedule regular gynecological checkup',
      dueDate: new Date(today.getFullYear(), today.getMonth() + 6, today.getDate()),
      category: 'maternal'
    });
  }

  // General health checkup
  alerts.push({
    type: 'checkup',
    priority: 'low',
    title: 'Annual Health Checkup',
    message: 'Time for your annual comprehensive health checkup',
    dueDate: new Date(today.getFullYear() + 1, today.getMonth(), today.getDate()),
    category: 'general'
  });

  return alerts;
}

// Emergency contacts and nearest facilities
app.get('/api/emergency/contacts', (req, res) => {
  const emergencyContacts = [
    {
      service: 'National Emergency',
      number: '108',
      description: 'Free emergency ambulance service'
    },
    {
      service: 'Police Emergency',
      number: '100',
      description: 'Police emergency helpline'
    },
    {
      service: 'Fire Emergency',
      number: '101',
      description: 'Fire brigade emergency'
    },
    {
      service: 'Women Helpline',
      number: '1091',
      description: '24x7 women safety helpline'
    }
  ];

  res.json(emergencyContacts);
});

// Start server
async function startServer() {
  try {
    // Initialize database
    await Database.init();
    db = Database;
    
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`🏥 Healthcare API ready for connections`);
      console.log(`🔗 Test endpoint: http://localhost:${PORT}/api/test`);
      console.log(`📱 Multi-language support: English, Telugu, Hindi`);
      console.log(`🚨 Emergency features: Active`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

module.exports = app;
