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
// fetches all the patients or search by text 
const getPatientsSummary = async (page = 1, search = "") => {
    const FIXED_LIMIT = 2; // Change this back to 10 or keep 1 for testing!
    const skip = (page - 1) * FIXED_LIMIT;

    // 1. Initialize an empty match filter object
    let query = {};

    // 2. If a search string exists, construct filter constraints
    if (search.trim()) {
        const searchRegex = new RegExp(search.trim(), 'i'); // Case-insensitive matching

        // First, locate any users whose names, email, or phone match the text
        const matchedUsers = await User.find({
            $or: [
                { firstName: searchRegex },
                { lastName: searchRegex },
                { email: searchRegex },
                { phone: searchRegex }
            ]
        }).select('_id');

        const userIds = matchedUsers.map(user => user._id);

        // Filter patients who match the UHID OR belong to any matched user accounts
        query = {
            $or: [
                { UHID: searchRegex },
                { userId: { $in: userIds } }
            ]
        };
    }

    // 3. Your parallel engine now processes matching criteria cleanly for free!
    const [patients, totalRecords] = await Promise.all([
        Patient.find(query) // Pass query filters here
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(FIXED_LIMIT)
            .populate({
                path: 'userId',
                select: 'firstName lastName email phone'
            })
            .select('_id UHID userId'),
        Patient.countDocuments(query) // Pass same query filters here to fix page counts
    ]);

    const patientData = patients.map(patient => ({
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

    const totalPages = Math.ceil(totalRecords / FIXED_LIMIT) || 1;

    return {
        patientData,
        pagination: {
            totalRecords,
            currentPage: page,
            fixedLimit: FIXED_LIMIT,
            totalPages
        }
    };
};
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
const getPatientDetails = async (UHID, email, name) => {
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
const fetchPatientProflie = async (userId) => {
    const user = await userService.fetchUserByUserId(userId);
    const patient = await Patient.findOne({ userId });
    if (!patient) {
        throw new ApiError(404, 'Patient not found');
    }
    return {
        user,
        patient
    };
}
const searchPatient = async (page = 1, search = "") => {
    const FIXED_LIMIT = 10;
    const skip = (page - 1) * FIXED_LIMIT;

    const pipeline = [];
    pipeline.push({
        $lookup: {
            from: "users",
            localField: "userId",
            foreignField: "_id",
            as: "user"
        }
    });

    pipeline.push({ $unwind: { path: "$user", preserveNullAndEmptyArrays: true } });
    if (search.trim()) {
        const searchRegex = new RegExp(search.trim(), 'i');
        pipeline.push({
            $match: {
                $or: [
                    { "UHID": searchRegex },
                    { "user.firstName": searchRegex },
                    { "user.lastName": searchRegex },
                    { "user.email": searchRegex },
                    { "user.phone": searchRegex }
                ]
            }
        });
    }
    pipeline.push({
        $facet: {
            metadata: [{ $count: "total" }],
            data: [
                { $sort: { createdAt: -1 } },
                { $skip: skip },
                { $limit: FIXED_LIMIT }
            ]
        }
    });

    const [facetResult] = await Patient.aggregate(pipeline);

    const totalRecords = facetResult?.metadata[0]?.total || 0;
    const rawPatients = facetResult?.data || [];

    const patientData = rawPatients.map(patient => ({
        _id: patient._id.toString(),
        UHID: patient.UHID,
        userId: {
            _id: patient.user?._id?.toString() || '',
            firstName: patient.user?.firstName || '',
            lastName: patient.user?.lastName || '',
            email: patient.user?.email || '',
            phone: patient.user?.phone || ''
        }
    }));

    return {
        patientData,
        pagination: {
            totalRecords,
            currentPage: page,
            fixedLimit: FIXED_LIMIT,
            totalPages: Math.ceil(totalRecords / FIXED_LIMIT) || 1
        }
    };
};
module.exports = {
    createPatient, registerPatientUser, getPatientByUhid, getPatientsSummary, getPatientDetails,
    checkPatientExistByEmail, getPatientCount, findAllPatients, fetchPatientProflie, searchPatient
};