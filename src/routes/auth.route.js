const express = require('express');
const router = express.Router();
const { verifyEmail, login, getMyInfo, patientLogin } = require('../controllers/auth.controller');
const jwtAuth = require('../middlewares/jwtAuth.middleware');
router.get('/verify', verifyEmail);
router.post('/login', login);
router.post('/login/patients', patientLogin);
router.get('/me', jwtAuth, getMyInfo);
module.exports = router;