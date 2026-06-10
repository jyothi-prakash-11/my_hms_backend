const express = require('express');
const { createDoctorUser, getDoctors, doctorExistStatus, getAvailableSlots } = require('../controllers/doctor.controller');
const router = express.Router();
const authorize = require('../middlewares/authorize.middleware');
router.post('/', authorize('CREATE_USER'), createDoctorUser);
router.get('/', getDoctors);
router.get('/email/:email', doctorExistStatus);
router.get('/:doctorId/slots', getAvailableSlots);
module.exports = router;