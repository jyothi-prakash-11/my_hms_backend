const express = require('express');
const router = express.Router();
const { getEmployees, updateEmployee, employeeExistStatus, createEmployee } = require('../controllers/employee.controller');
router.post('/', createEmployee)
router.get('/', getEmployees);
router.put('/:id', updateEmployee);
router.get('/email/:email', employeeExistStatus);
module.exports = router;