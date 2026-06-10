const Patient = require('../models/patient.model');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const generateId = require('../utils/idGenerator');
const { createAuthUser } = require('./user.service');
const userService = require('./user.service');
const createPatient = async (patientData) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        password,
        gender,
        dob,
        bloodGroup,
        address,
        emergencyContactName,
        emergencyContactPhone
    } = patientData;
    console.log(' parsed data ');
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new ApiError(409, 'patient already exists with this mail');
    }

    const patientRole = await Role.findOne({ name: 'Patient' });
    if (!patientRole) {
        throw new ApiError(500, 'Patient role not configured');
    }
    console.log(' found existing user and patient  ');
    const patientRoleId = patientRole._id;
    let tempPassword = password;
    if (!password) {
        tempPassword = crypto.randomBytes(4).toString('hex');
    }
    console.log("email ", email, "password ", tempPassword);
    const savedUser = await createAuthUser({ firstName, lastName, email, password: tempPassword, phone, roleId: patientRoleId });
    const UHID = await generateId('PAT');
    const patient = await Patient.create({
        userId: savedUser._id,
        UHID,
        gender,
        dob,
        bloodGroup,
        address,
        emergencyContactName,
        emergencyContactPhone,
    });
    console.log('createed patient');
    return savedUser;
}
const registerPatientUser = async (patientData) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        password,
        gender,
        dob,
        bloodGroup,
        address,
        emergencyContactName,
        emergencyContactPhone
    } = patientData;
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new ApiError(409, 'patient already exists with this mail');
    }
    const patientRole = await Role.findOne({ name: 'Patient' });
    if (!patientRole) {
        throw new ApiError(500, 'Patient role not configured');
    }
    const patientRoleId = patientRole._id;
    console.log("email ", email, "password ", password);
    const savedUser = await createAuthUser({ firstName, lastName, email, password, phone, roleId: patientRoleId });
    const UHID = await generateId('PAT');
    const patient = await Patient.create({
        userId: savedUser._id,
        UHID,
        gender,
        dob,
        bloodGroup,
        address,
        emergencyContactName,
        emergencyContactPhone,
    });
    console.log('createed patient');
    return patient;
}
const getPatientByUhid = async (uhid) => {

    const existingPatient = await Patient.findOne({ UHID: uhid })
        .select('-_id -createdAt -updatedAt -__v')
        .populate({
            path: 'userId',
            select: 'firstName lastName email phone -_id'
        });
    if (!existingPatient) {
        throw new ApiError(404, 'Patient not found with UHID');
    }
    return existingPatient;
}
const getPatientsSummary = async () => {
    const role = await Role.findOne({ name: 'Patient' });
    console.log(role._id);
    const patients = await User.find({ roleId: role._id })
        .select('-_id -roleId');
    console.log("patients : ", patients);
    return patients;
}
const getPatientByEmail = async (email) => {

    const patient = await Patient.findOne()
        .populate({
            path: 'userId',
            match: { email: email.toLowerCase() },
            select: 'firstName lastName email phone -_id'
        })
        .select('-_id -createdAt -updatedAt -__v');
    if (!patient) {
        throw new ApiError(404, 'Patient not found with email');
    }
    return patient;
}
const getPatientDetails = async (UHID, email) => {
    if (!UHID && !email) {
        return await getPatientsSummary();
    }
    if (UHID) {
        console.log('executing...');
        return await getPatientByUhid(UHID);
    }
    if (email) {
        return await getPatientByEmail(email);
    }
}



const checkPatientExistByEmail = async (email) => {
    console.log(email);
    const patient = await userService.checkUserExistsByEmail(email);
    console.log('patient ', patient);
    return { exist: !!patient };
}
const getPatientCount = async () => {
    const count = await Patient.countDocuments();
    return count;
}
const findAllPatients = async (search) => {
    let query = {};

    // Fixed: Changed searchString to match the 'search' parameter
    if (search) {
        const regex = new RegExp(search.trim(), 'i');
        query = {
            $or: [
                { UHID: regex },
                { 'userId.firstName': regex },
                { 'userId.lastName': regex }
            ]
        };
    }
    console.log("query : ", query);
    return await Patient.find(query)
        // Fixed: Included quotes, and explicitly selected 'userId' so populate can bind to it
        .select('UHID userId')
        .populate({
            path: 'userId',
            select: 'firstName lastName email phone'
        })
        .sort({ createdAt: -1 });
};
module.exports = {
    createPatient, registerPatientUser, getPatientByUhid, getPatientsSummary, getPatientDetails,
    checkPatientExistByEmail, getPatientCount, findAllPatients
};