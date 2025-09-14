const express = require('express');
const db = require('../database/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * /api/recommendations/{consultationId}:
 *   get:
 *     summary: Get recommendations for a specific consultation
 *     tags: [Recommendations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: consultationId
 *         required: true
 *         schema:
 *           type: integer
 */
router.get('/:consultationId', authenticateToken, async (req, res) => {
  try {
    const { consultationId } = req.params;

    // Get consultation details
    const consultation = await db.get(
      'SELECT * FROM consultations WHERE id = ?',
      [consultationId]
    );

    if (!consultation) {
      return res.status(404).json({ message: 'Consultation not found' });
    }

    // Verify patient ownership or provider access
    if (req.user.role === 'patient') {
      const patient = await db.get(
        'SELECT id FROM patients WHERE user_id = ?',
        [req.user.id]
      );
      
      if (!patient || consultation.patient_id !== patient.id) {
        return res.status(403).json({ message: 'Access denied' });
      }
    }

    // Parse recommendations
    const recommendations = JSON.parse(consultation.recommendations || '{}');
    const aiAnalysis = JSON.parse(consultation.ai_analysis || '{}');

    // Get AI prediction details
    const aiPrediction = await db.get(
      'SELECT * FROM ai_predictions WHERE consultation_id = ?',
      [consultationId]
    );

    res.json({
      consultation_id: consultationId,
      analysis: aiAnalysis,
      recommendations,
      severity_score: consultation.severity_score,
      urgency_level: consultation.urgency_level,
      follow_up_required: consultation.follow_up_required === 1,
      ai_prediction: aiPrediction ? {
        model_version: aiPrediction.model_version,
        confidence_score: aiPrediction.confidence_score,
        processing_time: aiPrediction.processing_time
      } : null,
      created_at: consultation.created_at
    });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ message: 'Server error fetching recommendations' });
  }
});

/**
 * @swagger
 * /api/recommendations/follow-up/{consultationId}:
 *   post:
 *     summary: Create follow-up recommendations
 *     tags: [Recommendations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: consultationId
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               follow_up_notes:
 *                 type: string
 *               provider_recommendations:
 *                 type: array
 *                 items:
 *                   type: string
 *               next_appointment_needed:
 *                 type: boolean
 */
router.post('/follow-up/:consultationId', authenticateToken, async (req, res) => {
  try {
    // Only providers can create follow-up recommendations
    if (req.user.role !== 'provider' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only healthcare providers can create follow-up recommendations' });
    }

    const { consultationId } = req.params;
    const { follow_up_notes, provider_recommendations, next_appointment_needed } = req.body;

    // Get consultation
    const consultation = await db.get(
      'SELECT * FROM consultations WHERE id = ?',
      [consultationId]
    );

    if (!consultation) {
      return res.status(404).json({ message: 'Consultation not found' });
    }

    // Update consultation with provider follow-up
    const currentRecommendations = JSON.parse(consultation.recommendations || '{}');
    const updatedRecommendations = {
      ...currentRecommendations,
      provider_follow_up: {
        notes: follow_up_notes,
        recommendations: provider_recommendations,
        next_appointment_needed,
        provider_id: req.user.id,
        created_at: new Date().toISOString()
      }
    };

    await db.run(
      'UPDATE consultations SET recommendations = ?, status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [JSON.stringify(updatedRecommendations), 'reviewed', consultationId]
    );

    res.json({
      message: 'Follow-up recommendations added successfully',
      recommendations: updatedRecommendations
    });
  } catch (error) {
    console.error('Follow-up recommendations error:', error);
    res.status(500).json({ message: 'Server error adding follow-up recommendations' });
  }
});

/**
 * @swagger
 * /api/recommendations/emergency-protocols:
 *   get:
 *     summary: Get emergency protocols and guidelines
 *     tags: [Recommendations]
 */
router.get('/emergency-protocols', async (req, res) => {
  try {
    const protocols = {
      chest_pain: {
        immediate_actions: [
          'Call emergency services immediately',
          'Have patient sit comfortably',
          'Loosen tight clothing',
          'Give aspirin if no allergies (and not contraindicated)',
          'Monitor vital signs'
        ],
        warning_signs: [
          'Severe chest pain or pressure',
          'Pain radiating to arm, jaw, or back',
          'Shortness of breath',
          'Nausea or sweating',
          'Loss of consciousness'
        ]
      },
      respiratory_distress: {
        immediate_actions: [
          'Ensure patient is in comfortable position',
          'Call emergency services if severe',
          'Check for obstructions',
          'Assist with prescribed inhaler if available',
          'Monitor breathing and pulse'
        ],
        warning_signs: [
          'Severe difficulty breathing',
          'Bluish lips or fingernails',
          'Inability to speak in full sentences',
          'Rapid breathing',
          'Confusion or drowsiness'
        ]
      },
      high_fever: {
        immediate_actions: [
          'Monitor temperature regularly',
          'Encourage fluid intake',
          'Use cooling measures (light clothing, cool cloth)',
          'Give fever reducer if appropriate',
          'Seek medical attention if very high'
        ],
        warning_signs: [
          'Temperature above 103°F (39.4°C)',
          'Persistent fever for more than 3 days',
          'Severe headache',
          'Difficulty breathing',
          'Signs of dehydration'
        ]
      },
      severe_allergic_reaction: {
        immediate_actions: [
          'Call emergency services immediately',
          'Use epinephrine if available',
          'Remove or avoid allergen',
          'Position patient comfortably',
          'Monitor breathing and consciousness'
        ],
        warning_signs: [
          'Difficulty breathing or wheezing',
          'Swelling of face, lips, or throat',
          'Rapid pulse',
          'Dizziness or fainting',
          'Severe whole-body reaction'
        ]
      }
    };

    res.json({ protocols });
  } catch (error) {
    console.error('Get emergency protocols error:', error);
    res.status(500).json({ message: 'Server error fetching emergency protocols' });
  }
});

/**
 * @swagger
 * /api/recommendations/health-tips:
 *   get:
 *     summary: Get general health tips and preventive care recommendations
 *     tags: [Recommendations]
 */
router.get('/health-tips', async (req, res) => {
  try {
    const healthTips = {
      general_wellness: [
        'Drink at least 8 glasses of water daily',
        'Get 7-9 hours of sleep each night',
        'Exercise for at least 30 minutes, 5 days a week',
        'Eat a balanced diet rich in fruits and vegetables',
        'Practice stress management techniques',
        'Avoid smoking and limit alcohol consumption'
      ],
      preventive_care: [
        'Schedule regular check-ups with your healthcare provider',
        'Keep vaccinations up to date',
        'Monitor blood pressure regularly',
        'Get recommended screenings based on age and risk factors',
        'Maintain good dental hygiene',
        'Protect skin from excessive sun exposure'
      ],
      rural_health_specific: [
        'Keep a well-stocked first aid kit',
        'Know the location of nearest healthcare facility',
        'Maintain emergency contact information',
        'Store medications properly',
        'Have backup plans for medical emergencies',
        'Stay connected with telehealth services when available'
      ],
      mental_health: [
        'Stay connected with family and friends',
        'Practice mindfulness or meditation',
        'Engage in hobbies and activities you enjoy',
        'Seek help when feeling overwhelmed',
        'Maintain a regular routine',
        'Limit negative news consumption'
      ]
    };

    res.json({ health_tips: healthTips });
  } catch (error) {
    console.error('Get health tips error:', error);
    res.status(500).json({ message: 'Server error fetching health tips' });
  }
});

module.exports = router;
