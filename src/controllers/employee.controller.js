const asyncHandler = require('express-async-handler');
const EmployeeService = require('../services/employee.service');
const ApiResponse = require('../utils/ApiResponse');
const getEmployees = asyncHandler(async (req, res) => {
    const employees = await EmployeeService.getAllEmployees();
    res.status(200).json(new ApiResponse(200, employees));
});
const updateEmployee = asyncHandler(async (req, res) => {
    const id = req.params.id;
    const updatedEmployee = EmployeeService.updateEmployeeById(id, req.body);
    res.status(200).json(new ApiResponse(200, updatedEmployee));
});
const employeeExistStatus = asyncHandler(async (req, res) => {
    const email = req.params.email;
    const employeeStatus = await EmployeeService.checkEmployeeExistStatus(email);
    res.status(200).json(new ApiResponse(200, employeeStatus));
});
const createEmployee = asyncHandler(async (req, res) => {
    const employeeData = req.body;
    const createdEmployee = await EmployeeService.addNewEmployee(employeeData);
    res.status(201).json(new ApiResponse(201, createdEmployee));
})
module.exports = {
    getEmployees,
    updateEmployee,
    employeeExistStatus,
    createEmployee
}