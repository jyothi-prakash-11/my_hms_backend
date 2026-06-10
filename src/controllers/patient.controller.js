const asyncHandler = require('express-async-handler');
const ApiResponse = require('../utils/ApiResponse');
const patientService = require('../services/patient.service');
const createPatient = asyncHandler(async (req, res) => {
    const savedPatient = await patientService.createPatient(req.body);
    res.status(201).json(new ApiResponse(201, savedPatient));
});
const registerPatient = asyncHandler(async (req, res) => {
    const createdPatient = await patientService.registerPatientUser(req.body);
    res.status(201).json(new ApiResponse(201, createdPatient));
});
const fetchPatientDetails = asyncHandler(async (req, res) => {
    const { UHID, email } = req.query;
    console.log("IHID : ", UHID);
    console.log("email : ", email);
    const responseData = await patientService.getPatientDetails(UHID, email);
    res.status(200).json(new ApiResponse(201, responseData));
});
const getPatientsSummary = asyncHandler(async (req, res) => {
    const patientData = await patientService.getPatientsSummary();
    return res.status(200).json(new ApiResponse(200, patientData));
});
const checkPatientExists = asyncHandler(async (req, res) => {
    const email = req.params.email
    const response = await patientService.checkPatientExistByEmail(email);
    res.status(200).json(new ApiResponse(200, response));
});
const getAllPatients = asyncHandler(async (req, res) => {
    const search = req.query.search;
    const patientData = await patientService.findAllPatients(search);
    res.status(200).json(new ApiResponse(200, patientData));
});
module.exports = { createPatient, registerPatient, fetchPatientDetails, checkPatientExists, getAllPatients }