const express = require('express');
const router = express.Router();
const { createPatient, registerPatient, getPatientDetails, getPatientsSummary, fetchPatientDetails, checkPatientExists, 
    getAllPatients, fetchPatientProfile, searchPatientProfile } = require('../controllers/patient.controller');
const jwtAuth = require('../middlewares/jwtAuth.middleware');
const authorize = require('../middlewares/authorize.middleware');
const { patientSignUpValidator } = require('../middlewares/validator.middleware');
const { validate } = require('../middlewares/validate.middleware');
router.post('/', jwtAuth, patientSignUpValidator, validate, authorize('CREATE_PATIENT'), createPatient);
router.post('/register', registerPatient);
// returns all patients
router.get('/', jwtAuth, getPatientsSummary);
router.get('/search', jwtAuth, searchPatientProfile);
router.get('/email/:email', jwtAuth, checkPatientExists);
router.get('/profile', jwtAuth, fetchPatientProfile);
module.exports = router; 