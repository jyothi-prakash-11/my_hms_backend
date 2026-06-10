const express = require('express');
const { getRole, getDepartments, getNavigation } = require('../controllers/metadata.controller');
const jwtAuth = require('../middlewares/jwtAuth.middleware');
const router = express.Router();

router.get('/roles', getRole);
router.get('/departments', getDepartments);
router.get('/nav', jwtAuth ,getNavigation)
module.exports = router;