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
    // 1. Fetch the patients and populate the nested user details
    const patients = await Patient.find()
        .populate({
            path: 'userId',
            select: 'firstName lastName email phone' // Only select the fields the frontend needs
        })
        .select('_id UHID userId'); // Include the top-level _id and UHID

    // 2. Format the response to strictly match your PatientSummary frontend interface
    const formattedSummary = patients.map(patient => ({
        _id: patient._id.toString(),
        UHID: patient.UHID,
        userId: {
            _id: patient.userId?._id?.toString() || '',
            firstName: patient.userId?.firstName || '',
            lastName: patient.userId?.lastName || '',
            email: patient.userId?.email || '',
            phone: patient.userId?.phone || ''
        }
    }));

    console.log("Patients Summary Sent to Frontend: ", formattedSummary);
    return formattedSummary;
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
const getPatientDetails = async (UHID, email,name) => {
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
const fetchPatientProflie = async(userId)=>{
    const user = await userService.fetchUserByUserId(userId);
    const patient = await Patient.findOne({userId});
    if(!patient){
        throw new ApiError(404,'Patient not found');
    }
    return {
        user,
        patient
    };
}
const searchPatient = async (searchQuery) => {
    // 1. Safe-guard: If the search box is empty, return an empty array instantly
    if (!searchQuery) {
        return [];
    }

    const pipeline = [];

    // 2. Left Outer Join the Patient table with the User table
    pipeline.push({
        $lookup: {
            from: 'users',         // The database collection name of your User model
            localField: 'userId',  // Key on your Patient schema
            foreignField: '_id',   // Key on your User schema
            as: 'userId'
        }
    });

    // 3. Flatten the generated array into an Object
    pipeline.push({
        $unwind: '$userId'
    });

    // 4. Construct a unified OR search matrix against the single search term
    pipeline.push({
        $match: {
            $or: [
                // Option A: Check if it matches the Patient's UHID
                { UHID: { $regex: searchQuery, $options: 'i' } },

                // Option B: Check if it matches the User's Email
                { 'userId.email': { $regex: searchQuery, $options: 'i' } },

                // Option C: Check if it matches the User's First Name
                { 'userId.firstName': { $regex: searchQuery, $options: 'i' } },

                // Option D: Check if it matches the User's Last Name
                { 'userId.lastName': { $regex: searchQuery, $options: 'i' } }
            ]
        }
    });

    // 5. Project explicitly into the structural blueprint defined by PatientDetails
    pipeline.push({
        $project: {
            _id: 0, // Exclude root _id if not requested by your current PatientDetails model
            UHID: 1,
            gender: 1,
            dob: 1,
            bloodGroup: 1,
            address: 1,
            emergencyContactName: 1,
            emergencyContactPhone: 1,
            userId: {
                firstName: '$userId.firstName',
                lastName: '$userId.lastName',
                email: '$userId.email',
                phone: '$userId.phone'
            }
        }
    });

    // 6. Run aggregation pipeline
    const results = await Patient.aggregate(pipeline);
    console.log("Search Results matching PatientDetails matrix: ", results);
    return results;
};
module.exports = {
    createPatient, registerPatientUser, getPatientByUhid, getPatientsSummary, getPatientDetails,
    checkPatientExistByEmail, getPatientCount, findAllPatients, fetchPatientProflie, searchPatient
};