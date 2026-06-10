const express = require('express');
const router = express.Router();
const { createAppointment, getAppointments} = require('../controllers/appointment.controller');
router.post('/', createAppointment);
router.get('/', getAppointments);
module.exports = router;