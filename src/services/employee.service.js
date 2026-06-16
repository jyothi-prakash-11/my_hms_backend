const Employee = require('../models/employee.model');
const { checkUserExistsByEmail, createAuthUser, createEmployee } = require('../services/user.service');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const generateId = require('../utils/idGenerator');
const { generatePassword } = require('../utils/passwordGenerator');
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
const getEmployeeCount = async () => {
    const count = await Employee.countDocuments();
    return count;
}
const checkEmployeeExistStatus = async (email) => {
    console.log(email);
    const employee = await checkUserExistsByEmail(email);
    console.log('doctor ', employee);
    return { exist: !!employee };
}
const addNewEmployee = async (employeeData) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        roleName,
        department,
        designation,
        joiningDate
    } = employeeData;
    const role = await Role.findOne({ name: roleName });
    console.log("ROle : ", role);
    const roleId = role._id;
    const password = generatePassword();
    const user = await createAuthUser({ firstName, lastName, email, password, phone, roleId })
    console.log('created user', user);
    const EMPID = await generateId(role.roleCode);
    const userId = user._id;
    const employeeDoc = await createEmployee({ userId, EMPID, department, designation })
    const matchedResponse = await Employee.findById(employeeDoc._id)
        .populate({
            path: 'userId',
            populate: {
                path: 'roleId',
                select: 'name'
            }
        });
    return matchedResponse;
}
module.exports = {
    getAllEmployees,
    updateEmployeeById,
    getEmployeeCount,
    checkEmployeeExistStatus,
    addNewEmployee
}