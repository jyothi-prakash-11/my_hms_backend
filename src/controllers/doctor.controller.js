const doctorService = require('../services/doctor.service');
const asyncHandler = require('express-async-handler');
const ApiResponse = require('../utils/ApiResponse');
const createDoctorUser = asyncHandler(async (req, res) => {
    console.log('in controller');

    const response = await doctorService.createDoctor(req.body);
    res.status(201).json(new ApiResponse(201, response));
});
/*
* Returns pages and implements filter 
*/
const getDoctors = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search;
    const doctors = await doctorService.getAllDoctors(page,limit,search);
    res.status(200).json(new ApiResponse(200, doctors));
});
const getDoctorById  = asyncHandler(async(req,res)=>{
    const id = req.params.id;
    const doctorData  = await doctorService.findDoctorByEmployeeCode(id);
    res.status(200).json(new ApiResponse(200,doctorData));
})
const doctorExistStatus = asyncHandler(async (req, res) => {
    const email = req.params.email;
    const response = await doctorService.checkDoctorExistByEmail(email);
    res.status(200).json(new ApiResponse(200, response));
});
const getAvailableSlots = asyncHandler(async (req, res) => {
    const { doctorId } = req.params;
    const { date } = req.query;
    const availabilitySlots = await doctorService.findAvailableSlotsByDoctor(doctorId, date);
    console.log("availble slots : ", availabilitySlots);
    res.status(200).json(new ApiResponse(200, availabilitySlots));
});
const searchDoctor = asyncHandler(async(req,res)=>{
    const {query} = req.query;
    const searchedDoctors = await doctorService.searchDoctor(query);
    res.status(200).json(new ApiResponse(200,searchedDoctors));
})
module.exports = { createDoctorUser, getDoctors, doctorExistStatus, getAvailableSlots, searchDoctor, getDoctorById };