const express = require('express');
const router = express.Router();
const { createPatient, registerPatient, getPatientDetails, getPatientsSummary, fetchPatientDetails,
    checkPatientExists, 
    getAllPatients, fetchPatientProfile, searchPatientProfile, 
    getPatient
} = require('../controllers/patient.controller');
const jwtAuth = require('../middlewares/jwtAuth.middleware');
const authorize = require('../middlewares/authorize.middleware');
const { patientSignUpValidator } = require('../middlewares/validator.middleware');
const { validate } = require('../middlewares/validate.middleware');
router.post('/', jwtAuth, patientSignUpValidator, validate, authorize('CREATE_PATIENT'), createPatient);
router.post('/register', registerPatient);
router.get('/', jwtAuth, getPatientsSummary); // returns all patients & searching patient

router.get('/search', jwtAuth, searchPatientProfile);// patient lookups
router.get('/email/:email', jwtAuth, checkPatientExists);
router.get('/profile', jwtAuth, fetchPatientProfile);
/*
* Dynamic routes
*/
router.get('/:id', jwtAuth, getPatient); // fethes  patient by UHID
module.exports = router; 