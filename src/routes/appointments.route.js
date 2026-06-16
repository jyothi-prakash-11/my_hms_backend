const express = require('express');
const router = express.Router();
const { createAppointment, getAppointments, updateAppointmentStatus } = require('../controllers/appointment.controller');
router.post('/', createAppointment);
router.get('/', getAppointments);
router.patch('/:appointmentId/status', updateAppointmentStatus);
module.exports = router;