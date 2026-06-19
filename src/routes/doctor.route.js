const express = require('express');
const { createDoctorUser, getDoctors, doctorExistStatus, getAvailableSlots, searchDoctor, getDoctorById } = require('../controllers/doctor.controller');
const router = express.Router();
const authorize = require('../middlewares/authorize.middleware');
router.post('/', authorize('CREATE_USER'), createDoctorUser);
router.get('/', getDoctors); // fetches all doctors and search filter 
router.get('/email/:email', doctorExistStatus);
router.get('/:doctorId/slots', getAvailableSlots);
router.get('/search', searchDoctor);

router.get('/:id', getDoctorById);
module.exports = router;