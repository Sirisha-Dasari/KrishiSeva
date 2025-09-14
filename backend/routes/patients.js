const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../database/connection');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Patient:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         user_id:
 *           type: integer
 *         first_name:
 *           type: string
 *         last_name:
 *           type: string
 *         date_of_birth:
 *           type: string
 *           format: date
 *         gender:
 *           type: string
 *         phone:
 *           type: string
 *         address:
 *           type: string
 *         emergency_contact:
 *           type: string
 *         medical_history:
 *           type: string
 *         allergies:
 *           type: string
 *         current_medications:
 *           type: string
 */

/**
 * @swagger
 * /api/patients/profile:
 *   post:
 *     summary: Create or update patient profile
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               first_name:
 *                 type: string
 *               last_name:
 *                 type: string
 *               date_of_birth:
 *                 type: string
 *                 format: date
 *               gender:
 *                 type: string
 *               phone:
 *                 type: string
 *               address:
 *                 type: string
 *               emergency_contact:
 *                 type: string
 *               medical_history:
 *                 type: string
 *               allergies:
 *                 type: string
 *               current_medications:
 *                 type: string
 */
router.post('/profile', authenticateToken, [
  body('first_name').notEmpty().withMessage('First name is required'),
  body('last_name').notEmpty().withMessage('Last name is required'),
  body('date_of_birth').isISO8601().withMessage('Valid date of birth is required'),
  body('gender').isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      first_name,
      last_name,
      date_of_birth,
      gender,
      phone,
      address,
      emergency_contact,
      medical_history,
      allergies,
      current_medications
    } = req.body;

    // Check if patient profile already exists
    const existingPatient = await db.get(
      'SELECT id FROM patients WHERE user_id = ?',
      [req.user.id]
    );

    let result;
    if (existingPatient) {
      // Update existing profile
      result = await db.run(
        `UPDATE patients SET 
         first_name = ?, last_name = ?, date_of_birth = ?, gender = ?,
         phone = ?, address = ?, emergency_contact = ?, medical_history = ?,
         allergies = ?, current_medications = ?, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = ?`,
        [
          first_name, last_name, date_of_birth, gender,
          phone, address, emergency_contact, medical_history,
          allergies, current_medications, req.user.id
        ]
      );
      result.id = existingPatient.id;
    } else {
      // Create new profile
      result = await db.run(
        `INSERT INTO patients (
          user_id, first_name, last_name, date_of_birth, gender,
          phone, address, emergency_contact, medical_history,
          allergies, current_medications
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id, first_name, last_name, date_of_birth, gender,
          phone, address, emergency_contact, medical_history,
          allergies, current_medications
        ]
      );
    }

    const patient = await db.get(
      'SELECT * FROM patients WHERE id = ?',
      [result.id]
    );

    res.json({
      message: existingPatient ? 'Profile updated successfully' : 'Profile created successfully',
      patient
    });
  } catch (error) {
    console.error('Profile creation error:', error);
    res.status(500).json({ message: 'Server error creating profile' });
  }
});

/**
 * @swagger
 * /api/patients/profile:
 *   get:
 *     summary: Get patient profile
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const patient = await db.get(
      'SELECT * FROM patients WHERE user_id = ?',
      [req.user.id]
    );

    if (!patient) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }

    res.json({ patient });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error fetching profile' });
  }
});

/**
 * @swagger
 * /api/patients/consultations:
 *   get:
 *     summary: Get patient consultation history
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 */
router.get('/consultations', authenticateToken, async (req, res) => {
  try {
    const patient = await db.get(
      'SELECT id FROM patients WHERE user_id = ?',
      [req.user.id]
    );

    if (!patient) {
      return res.status(404).json({ message: 'Patient profile not found' });
    }

    const consultations = await db.all(
      'SELECT * FROM consultations WHERE patient_id = ? ORDER BY created_at DESC',
      [patient.id]
    );

    res.json({ consultations });
  } catch (error) {
    console.error('Get consultations error:', error);
    res.status(500).json({ message: 'Server error fetching consultations' });
  }
});

/**
 * @swagger
 * /api/patients/{id}:
 *   get:
 *     summary: Get patient by ID (for providers)
 *     tags: [Patients]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 */
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    // Only providers and admins can access other patients' data
    if (req.user.role !== 'provider' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    const patient = await db.get(
      `SELECT p.*, u.username, u.email 
       FROM patients p 
       JOIN users u ON p.user_id = u.id 
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (!patient) {
      return res.status(404).json({ message: 'Patient not found' });
    }

    res.json({ patient });
  } catch (error) {
    console.error('Get patient error:', error);
    res.status(500).json({ message: 'Server error fetching patient' });
  }
});

module.exports = router;
