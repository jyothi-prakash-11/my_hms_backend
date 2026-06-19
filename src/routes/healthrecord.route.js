const express = require('express');
const router = express.Router();
const {
    createHealthrecord,
    getAllHealthRecords,
    getHealthRecord,
    getRecordByAppointmentId
} = require('../controllers/healthrecord.controller');

router.post('/', createHealthrecord); // creates a health record
router.get('/', getAllHealthRecords); // fetches all health records in pages and allows search filter
// dynamic route
router.get('/:healthrecordId', getHealthRecord); // fetches complete health record by HRID
router.get('/appointment/:appointmentId', getRecordByAppointmentId);// fetches complete health record by appointment Id
module.exports = router