const asyncHandler = require('express-async-handler');
const approvalService = require('../services/approval.service');
const ApiResponse = require('../utils/ApiResponse');
const createApproval = asyncHandler(async (req, res) => {
    console.log('in create approval controller');
    const responseData = await approvalService.createEmployeeApproval(req.body);
    console.log('got response', responseData);
    res.status(201).json(new ApiResponse(201, responseData));
});
const verifyApproval = asyncHandler(async (req, res) => {
    const token = req.query.token;
    const responseData = await approvalService.verifyApproval(token);
    res.status(200).json(new ApiResponse(200, responseData));
});

const checkApprovalStatus = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const responseData = await approvalService.checkApprovalStatus(email);
    res.status(200).json(new ApiResponse(200, responseData));
});
const getApprovals = asyncHandler(async (req, res) => {
    const responseData = await approvalService.getVerifiedApprovals();
    res.status(200).json(new ApiResponse(200, responseData));
})
const rejectApproval = asyncHandler(async (req, res) => {
    const approvalId = req.params.id;
    const deletedApproval = approvalService.rejectApprovalById(approvalId);
    res.status(200).json(new ApiResponse(200, 'approval is rejected'));
});
const approveApproval = asyncHandler(async (req, res) => {
    const approvalId = req.params.id;
    const createdUser = await approvalService.approveById(approvalId);
    res.status(201).json(new ApiResponse(201, createdUser));
});
module.exports = {
    createApproval,
    verifyApproval,
    checkApprovalStatus,
    getApprovals,
    rejectApproval,
    approveApproval
}