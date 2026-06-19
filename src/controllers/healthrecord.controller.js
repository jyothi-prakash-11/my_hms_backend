const asyncHandler = require('express-async-handler');
const HealthrecordService = require('../services/healthrecord.service');
const ApiResponse = require('../utils/ApiResponse');

/* 
* Creates a health record  
*/
const createHealthrecord = asyncHandler(async(req,res)=>{
    const healthrecordData = req.body;
    const createdBy = req.user.userId;
    const savedData = await HealthrecordService.saveHealthrecord(healthrecordData,createdBy);
    res.status(201).json(new ApiResponse(201,savedData));
});
/* 
* Fetches all records in pages and allows search 
*/
const getAllHealthRecords = asyncHandler(async(req,res)=>{
    const filters = {
        patientId: req.query.patientId,
        doctorId: req.query.doctorId,
        healthrecordId: req.query.healthrecordId,
        fromDate: req.query.fromDate,
        toDate: req.query.toDate
    };
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const data = await HealthrecordService.fetchHealthRecords(filters, page, limit);
    res.status(200).json(new ApiResponse(200,data));
}); 
/*
* gets all the detials of the health record Id
*/
const getHealthRecord = asyncHandler(async(req,res)=>{
    const { healthrecordId } = req.params;
    const healthRecord = await HealthrecordService.fetchRecordByHealthrecordId(healthrecordId);
    res.status(200).json(new ApiResponse(200, healthRecord));
})
const getRecordByAppointmentId = asyncHandler(async (req, res) => {
    const { appointmentId } = req.params;
    const healthRecord = await HealthrecordService.fetchRecordByAppointmentId(appointmentId);
    res.status(200).json(new ApiResponse(200, healthRecord));
});
module.exports = {
    createHealthrecord,
    getAllHealthRecords,
    getHealthRecord,
    getRecordByAppointmentId
}