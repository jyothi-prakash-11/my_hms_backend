const Employee = require('../models/employee.model');
const User = require('../models/user.model');
const getAllEmployees = async () => {
    const employees =
        await Employee.find()
            .populate({
                path: 'userId',
                populate: {
                    path: 'roleId',
                    select: 'name'
                }
            });
    return employees;
}
const updateEmployeeById = async (id, employeeData) => {
    const {
        // Employee fields
        department,
        designation,
        status,
        joiningDate,
        // User fields
        firstName,
        lastName,
        email,
        phone,
    } = employeeData;
    const employee = await Employee.findByIdAndUpdate(
        id,
        { department, designation, status, joiningDate },
        { new: true, runValidators: true }
    );
    if (!employee) {
        return res.status(404).json({ statusCode: 404, success: false, message: 'Employee not found' });
    }
    await User.findByIdAndUpdate(
        employee.userId,
        { firstName, lastName, email, phone },
        { new: true, runValidators: true }
    );
    const updated = await Employee.findById(id).populate({
        path: 'userId',
        populate: { path: 'roleId' }
    });
    return updated;
}
const getEmployeeCount = async()=>{
    const count = await Employee.countDocuments();
    return count;
}
module.exports = {
    getAllEmployees,
    updateEmployeeById,
    getEmployeeCount
}