const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/connection');
const { authenticateToken } = require('../middleware/auth');
const AdvancedSymptomAnalyzer = require('../../ai-models/symptom-analyzer');

const router = express.Router();

// Initialize AI analyzer
const aiAnalyzer = new AdvancedSymptomAnalyzer();

/**
 * @swagger
 * /api/symptoms:
 *   get:
 *     summary: Get all available symptoms
 *     tags: [Symptoms]
 *     responses:
 *       200:
 *         description: List of symptoms
 */
router.get('/', async (req, res) => {
  try {
    const symptoms = await db.all(
      'SELECT * FROM symptoms ORDER BY category, name'
    );

    res.json({ symptoms });
  } catch (error) {
    console.error('Get symptoms error:', error);
    res.status(500).json({ message: 'Server error fetching symptoms' });
  }
});

/**
 * @swagger
 * /api/symptoms/analyze:
 *   post:
 *     summary: Analyze symptoms and get AI recommendations
 *     tags: [Symptoms]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               symptoms:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     symptom_id:
 *                       type: integer
 *                     severity:
 *                       type: string
 *                     duration:
 *                       type: string
 *                     notes:
 *                       type: string
 *               additional_info:
 *                 type: string
 */
// Optional authentication middleware
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (token) {
    // If token is provided, verify it
    const jwt = require('jsonwebtoken');
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (!err) {
        req.user = user;
      }
      next();
    });
  } else {
    // If no token, continue without authentication
    next();
  }
};

router.post('/analyze', optionalAuth, [
  body('symptoms').isString().notEmpty().withMessage('Symptoms description is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { symptoms, language = 'en', patientId } = req.body;

    // Get patient ID if user is authenticated
    let patient = null;
    if (req.user) {
      patient = await db.get(
        'SELECT id FROM patients WHERE user_id = ?',
        [req.user.id]
      );
    }

    // Use AI analyzer to analyze the symptoms text
    console.log('🔍 Analyzing symptoms:', symptoms);
    
    // Initialize AI analyzer if not already done
    const FallbackAIAnalyzer = require('../../ai-models/fallback-ai-analyzer');
    const analyzer = new FallbackAIAnalyzer();
    
    // Perform AI analysis
    const analysisResult = await analyzer.analyzeSymptoms(symptoms, {
      language: language,
      patientId: patient?.id
    });

    console.log('✅ AI Analysis completed:', analysisResult);

    // Store consultation if user is authenticated
    let consultationId = null;
    if (patient) {
      const consultation = await db.run(
        `INSERT INTO consultations (
          patient_id, symptoms, ai_analysis, recommendations, 
          severity_score, urgency_level, follow_up_required
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          patient.id,
          symptoms,
          JSON.stringify(analysisResult),
          JSON.stringify(analysisResult.recommendations || []),
          analysisResult.severity_score || 5,
          analysisResult.urgency_level || 'MEDIUM',
          analysisResult.follow_up_required ? 1 : 0
        ]
      );
      consultationId = consultation.lastID;
    }

    res.json({
      message: 'Symptoms analyzed successfully with AI',
      consultation_id: consultationId,
      analysis: analysisResult.analysis || analysisResult.recommendation,
      recommendations: analysisResult.recommendations || [],
      severity: analysisResult.urgency_level || 'MEDIUM',
      severity_score: analysisResult.severity_score || 5,
      urgency_level: analysisResult.urgency_level || 'MEDIUM',
      follow_up_required: analysisResult.follow_up_required || false,
      confidence_score: analysisResult.confidence || 0.8,
      emergency_protocol: analysisResult.emergency_protocol || false,
      localized_message: analysisResult.localized_message
    });
  } catch (error) {
    console.error('Symptom analysis error:', error);
    res.status(500).json({ message: 'Server error analyzing symptoms' });
  }
});

// AI Analysis Function (Rule-based system for prototype)
async function performSymptomAnalysis(symptoms, additional_info) {
  const startTime = Date.now();
  
  // Calculate severity score based on symptoms
  let severityScore = 0;
  let urgencyLevel = 'low';
  let followUpRequired = false;
  
  const analysis = {
    primary_symptoms: [],
    secondary_symptoms: [],
    possible_conditions: [],
    risk_factors: []
  };

  const recommendations = {
    immediate_actions: [],
    lifestyle_recommendations: [],
    when_to_seek_help: [],
    medications: []
  };

  // Analyze each symptom
  for (const symptom of symptoms) {
    const severity = symptom.severity;
    let symptomScore = 0;

    // Assign scores based on symptom type and severity
    switch (symptom.category) {
      case 'Cardiovascular':
        if (symptom.name === 'Chest Pain') {
          symptomScore = severity === 'Severe' || parseInt(severity) >= 8 ? 9 : 
                       severity === 'Moderate' || parseInt(severity) >= 5 ? 6 : 3;
          if (symptomScore >= 6) {
            urgencyLevel = 'high';
            followUpRequired = true;
            recommendations.immediate_actions.push('Seek immediate medical attention for chest pain');
            recommendations.when_to_seek_help.push('Call emergency services if chest pain is severe or accompanied by shortness of breath');
          }
        }
        break;
      
      case 'Respiratory':
        if (symptom.name === 'Shortness of Breath') {
          symptomScore = severity === 'Severe' ? 8 : severity === 'Moderate' ? 5 : 2;
          if (symptomScore >= 5) {
            urgencyLevel = urgencyLevel === 'low' ? 'medium' : urgencyLevel;
            followUpRequired = true;
          }
        }
        if (symptom.name === 'Cough') {
          symptomScore = severity === 'Severe' ? 4 : severity === 'Moderate' ? 2 : 1;
        }
        break;
      
      case 'General':
        if (symptom.name === 'Fever') {
          const temp = parseInt(severity);
          symptomScore = temp >= 39 ? 6 : temp >= 38 ? 4 : 2;
          if (symptomScore >= 4) {
            recommendations.immediate_actions.push('Monitor temperature regularly and stay hydrated');
            recommendations.medications.push('Consider fever-reducing medication as appropriate');
          }
        }
        break;
      
      case 'Neurological':
        if (symptom.name === 'Headache') {
          symptomScore = parseInt(severity) >= 8 ? 6 : parseInt(severity) >= 5 ? 4 : 2;
          if (symptomScore >= 4) {
            followUpRequired = true;
          }
        }
        break;
      
      case 'Gastrointestinal':
        symptomScore = severity === 'Severe' ? 4 : severity === 'Moderate' ? 2 : 1;
        break;
    }

    severityScore += symptomScore;

    // Categorize symptoms
    if (symptomScore >= 6) {
      analysis.primary_symptoms.push(symptom.name);
    } else {
      analysis.secondary_symptoms.push(symptom.name);
    }
  }

  // Determine urgency level based on total severity
  if (severityScore >= 15) {
    urgencyLevel = 'high';
    followUpRequired = true;
  } else if (severityScore >= 8) {
    urgencyLevel = 'medium';
    followUpRequired = true;
  }

  // Generate possible conditions based on symptom combinations
  const symptomNames = symptoms.map(s => s.name);
  
  if (symptomNames.includes('Fever') && symptomNames.includes('Cough')) {
    analysis.possible_conditions.push('Upper respiratory infection');
    analysis.possible_conditions.push('Common cold');
    recommendations.lifestyle_recommendations.push('Rest and adequate fluid intake');
    recommendations.lifestyle_recommendations.push('Isolate if symptoms persist');
  }

  if (symptomNames.includes('Chest Pain') && symptomNames.includes('Shortness of Breath')) {
    analysis.possible_conditions.push('Cardiac condition (requires immediate evaluation)');
    urgencyLevel = 'high';
    followUpRequired = true;
  }

  if (symptomNames.includes('Nausea') && symptomNames.includes('Vomiting')) {
    analysis.possible_conditions.push('Gastroenteritis');
    recommendations.immediate_actions.push('Stay hydrated with small, frequent sips of fluids');
  }

  // Add general recommendations
  recommendations.lifestyle_recommendations.push('Maintain adequate rest');
  recommendations.lifestyle_recommendations.push('Stay hydrated');
  recommendations.when_to_seek_help.push('Contact healthcare provider if symptoms worsen');
  recommendations.when_to_seek_help.push('Seek immediate care for severe or concerning symptoms');

  // Calculate confidence score
  const confidenceScore = Math.min(0.85, 0.6 + (symptoms.length * 0.05));
  
  const processingTime = Date.now() - startTime;

  return {
    analysis,
    recommendations,
    severity_score: severityScore,
    urgency_level: urgencyLevel,
    follow_up_required: followUpRequired,
    confidence_score: confidenceScore,
    processing_time: processingTime
  };
}

/**
 * @swagger
 * /api/symptoms/categories:
 *   get:
 *     summary: Get symptom categories
 *     tags: [Symptoms]
 */
router.get('/categories', async (req, res) => {
  try {
    const categories = await db.all(
      'SELECT DISTINCT category FROM symptoms ORDER BY category'
    );

    res.json({ 
      categories: categories.map(c => c.category)
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ message: 'Server error fetching categories' });
  }
});

module.exports = router;
