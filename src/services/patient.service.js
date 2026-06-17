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

// fetches all the patients or search by text 
const getPatientsSummary = async (page = 1, search = "") => {
    const FIXED_LIMIT = 2;
    const skip = (page - 1) * FIXED_LIMIT;

    let query = {};
    if (search.trim()) {
        const searchRegex = new RegExp(search.trim(), 'i');
        const matchedUsers = await User.find({
            $or: [
                { firstName: searchRegex },
                { lastName: searchRegex },
                { email: searchRegex },
                { phone: searchRegex }
            ]
        }).select('_id');

        const userIds = matchedUsers.map(user => user._id);
        query = {
            $or: [
                { UHID: searchRegex },
                { userId: { $in: userIds } }
            ]
        };
    }
    const [patients, totalRecords] = await Promise.all([
        Patient.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(FIXED_LIMIT)
            .populate({
                path: 'userId',
                select: 'firstName lastName email phone'
            })
            .select('_id UHID userId'),
        Patient.countDocuments(query)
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
const findPatientByUhid = async (uhid) => {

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
const searchPatient = async (search = "") => {
    const cleanedSearch = (search || "").trim();
    if (!cleanedSearch) return [];

    const searchRegex = new RegExp(cleanedSearch, 'i');

    return await Patient.aggregate([
        // 1. Core Lookup Pipeline with internal optimization filter
        {
            $lookup: {
                from: "users",
                let: { patientUserId: "$userId" },
                pipeline: [
                    {
                        $match: {
                            $expr: { $eq: ["$_id", "$$patientUserId"] },
                            $or: [
                                { firstName: searchRegex },
                                { lastName: searchRegex },
                                { email: searchRegex },
                                { phone: searchRegex }
                            ]
                        }
                    },
                    { $project: { firstName: 1, lastName: 1, email: 1, phone: 1 } }
                ],
                as: "user"
            }
        },
        { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },

        // 2. Identity evaluation match blocks
        {
            $match: {
                $or: [
                    { UHID: searchRegex },
                    { user: { $exists: true, $ne: null } }
                ]
            }
        },
        { $sort: { createdAt: -1 } },
        { $limit: 15 },

        // 3. MAP-FREE SOLUTION: Structure the response contract natively in MongoDB
        {
            $project: {
                _id: { $toString: "$_id" }, // Cast core Patient ObjectId to string
                UHID: 1,
                userId: {
                    _id: { $toString: "$user._id" }, // Cast child User ObjectId to string
                    firstName: "$user.firstName",
                    lastName: "$user.lastName",
                    email: "$user.email",
                    phone: "$user.phone"
                }
            }
        }
    ]);
};
module.exports = {
    createPatient, registerPatientUser, findPatientByUhid, getPatientsSummary, getPatientDetails,
    checkPatientExistByEmail, getPatientCount, findAllPatients, fetchPatientProflie, searchPatient
};