const express = require('express');
const router = express.Router();
const { getAdminDashboard } = require('../controllers/dashboard.controller');
router.get('/admin', getAdminDashboard);
module.exports = router;