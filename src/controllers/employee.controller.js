const asyncHandler = require('express-async-handler');
const EmployeeService = require('../services/employee.service');
const ApiResponse = require('../utils/ApiResponse');
const getEmployees = asyncHandler(async (req, res) => {
    const employees = await EmployeeService.getAllEmployees();
    res.status(200).json(new ApiResponse(200, employees));
});
const updateEmployee = asyncHandler( async(req,res)=>{
    const id = req.params.id;
    const updatedEmployee = EmployeeService.updateEmployeeById(id,req.body);
    res.status(200).json(new ApiResponse(200, updatedEmployee));
});
module.exports = {
    getEmployees,
    updateEmployee
}