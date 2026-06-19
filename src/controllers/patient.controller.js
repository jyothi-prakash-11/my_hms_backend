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
    const { UHID, email, name } = req.query;
    console.log("UHID : ", UHID);
    console.log("email : ", email);
    console.log("first name & last name ", name);
    const responseData = await patientService.getPatientDetails(UHID, email, name);
    res.status(200).json(new ApiResponse(201, responseData));
});
/*
* Fetches basic patient details 
* Allows search firstname , lastname , email and phone 
* returns pages
*/
const getPatientsSummary = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const patientData = await patientService.getPatientsSummary(page, limit,search);
    console.log("Patient Data : ", patientData);
    return res.status(200).json(new ApiResponse(200, patientData));
});
/*
* get complete patient details by UHID
*/
const getPatient = asyncHandler(async (req, res) => {
    const id = req.params.id;
    console.log('here ia ')
    const fetchedPatient = await patientService.findPatientByUhid(id);
    res.status(200).json(new ApiResponse(200, fetchedPatient));
});
/*
* An helper , help to find weather patient exists or not 
*/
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
//  patient lookups using name , emai/, uhid
const searchPatientProfile = asyncHandler(async (req, res) => {
    const search = req.query.search;
    console.log('search query ...', search);
    const searchResults = await patientService.searchPatient(search);
    res.status(200).json(new ApiResponse(200, searchResults));
})
// mobile app 
const fetchPatientProfile = asyncHandler(async (req, res) => {
    const { userId } = req.user;
    const patientProfile = await patientService.fetchPatientProflie(userId);
    res.status(200).json(new ApiResponse(200, patientProfile));

})
module.exports = {
    createPatient, registerPatient, getPatientsSummary, fetchPatientDetails,
    checkPatientExists, getAllPatients, fetchPatientProfile, searchPatientProfile, getPatient
}