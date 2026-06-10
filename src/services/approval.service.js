const bcrypt = require('bcrypt');
const jwt = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const User = require('../models/user.model');
const Role = require('../models/role.model');
const Joinus = require('../models/joinus.model');
const UserService = require('./user.service');
const DoctorService = require('./doctor.service');
const mongoose = require('mongoose');
const generateId = require('../utils/idGenerator');
const employeeModel = require('../models/employee.model');
const createEmployeeApproval = async (approvalData) => {
    console.log('in aproval service');
    const {
        firstname,
        lastname,
        email,
        phone,
        password,
        roleCode,
        department,
        designation,
        joiningDate,
        specialization,
        qualification,
        consultationFee,
        medicalRegistrationNo,
        experienceYears,
    } = approvalData;
    console.log(approvalData);
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new ApiError(409, 'User already exists with email');
    }
    const existingApproval = await Joinus.findOne({ email });
    if (existingApproval) {
        throw new ApiError(409, 'approval already exists with this email');
    }
    const role = await Role.findOne({ name: roleCode });
    const roleId = role._id;
    console.log('role id', roleId);
    console.log("role : ", role);
    let savedApproval = null
    if (role.name === 'Doctor') {
        savedApproval = await Joinus.create({
            firstName: firstname,
            lastName: lastname,
            email,
            phone,
            passwordHash: password,
            isVerified: false,
            roleId,
            department,
            designation,
            joiningDate,
            specialization,
            qualification,
            consultationFee,
            medicalRegistrationNo,
            experienceYears
        });
    }
    else {
        savedApproval = await Joinus.create({
            firstName: firstname,
            lastName: lastname,
            email,
            phone,
            passwordHash: password,
            isVerified: false,
            roleId,
            department,
            designation,
            joiningDate,
        });
    }
    console.log('created approval');
    const verificationToken = UserService.generateVerificationToken(email);
    await UserService.sendVerificationEmail(verificationToken, email, 'http://localhost:3000/api/approvals/verify');
    return savedApproval;
}
const verifyApproval = async (token) => {
    if (!token) {
        throw new ApiError(400, 'Token required');
    }
    const decoded = jwt.verifyToken({ token, type: jwt.tokenType.VERIFY_EMAIL })
    console.log("decoded", decoded);
    const email = decoded.userId;
    const existingApproval = await Joinus.findOne({ email });
    existingApproval.isVerified = true;
    existingApproval.save();
    return {
        isVerified: existingApproval.isVerified,
        email
    }
}
const checkApprovalStatus = async (email) => {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new ApiError(409, 'User already exists with this email');
    }
    const existingApproval = await Joinus.findOne({ email });
    if (!existingApproval) {
        return {
            approvalExists: false,
            verified: false,
            status: null
        };
    }
    return {
        approvalExists: true,
        verified: existingApproval.isVerified,
        status: existingApproval.approvalStatus
    }
}
const getVerifiedApprovals = async () => {
    const verifiedApprovals = await Joinus.find({
        approvalStatus: 'PENDING',
        isVerified: true
    })
        .populate({

            path: 'roleId',

            select: 'name -_id'

        });

    return verifiedApprovals;
}
const rejectApprovalById = async (approvalId) => {
    if (!mongoose.Types.ObjectId.isValid(approvalId)) {
        throw new ApiError(400, 'Invalid approval ID');
    }
    const existingApproval = await Joinus.findById(approvalId);
    if (!existingApproval) {
        throw new ApiError(409, 'Approval not found');
    }
    await existingApproval.deleteOne();
    return;
}
const approveById = async (approvalId) => {
    if (!mongoose.Types.ObjectId.isValid(approvalId)) {
        throw new ApiError(400, 'Invalid approval ID');
    }
    const existingApproval = await Joinus.findById(approvalId).select("+passwordHash");
    existingApproval.approvalStatus = 'APPROVED';
    await existingApproval.save();
    const userAuthData = {
        firstName: existingApproval.firstName,
        lastName: existingApproval.lastName,
        email: existingApproval.email,
        password: existingApproval.passwordHash,
        phone: existingApproval.phone,
        roleId: existingApproval.roleId,
    }
    const createdUser = await UserService.createAuthUser(userAuthData);
    createdUser.isVerified = true;
    await createdUser.save();
    console.log('created user ', createdUser);
    const role = await Role.findById(createdUser.roleId);

    console.log("role", role);
    const EMPID = await generateId(role.roleCode);
    const empployeeData = {
        userId: createdUser._id,
        EMPID,
        department: existingApproval.department,
        designation: existingApproval.designation,
    }
    const createdEmployee = await UserService.createEmployee(empployeeData);
    if (role.roleCode === 'DOC') {
        console.log("doc");
        const doctorData = {
            specialization: existingApproval.specialization,
            qualification: existingApproval.qualification,
            consultationFee: existingApproval.consultationFee,
            medicalRegistrationNo: existingApproval.medicalRegistrationNo,
            availabilityStartTime: null,
            availabilityEndTime: null,
            experienceYears: existingApproval.experienceYears,
        };
        const createdDoctor = await DoctorService.createDoc(createdEmployee._id, doctorData);
        return { createdUser, createdEmployee, createdDoctor };
    }
    return { createdUser, createdEmployee };
}
const getPendingApprovalCount = async()=>{
    const count = await Joinus.countDocuments();
    return count;
}
module.exports = {
    createEmployeeApproval,
    verifyApproval,
    checkApprovalStatus,
    getVerifiedApprovals,
    rejectApprovalById,
    approveById,
    getPendingApprovalCount
}