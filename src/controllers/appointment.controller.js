const asyncHandler = require('express-async-handler');
const ApiResponse = require('../utils/ApiResponse');
const appointmentSevice = require('../services/appointment.service');

const createAppointment = asyncHandler(async (req, res) => {
    const user = req.user;
    const createdAppointment = await appointmentSevice.createAppointment(req.body, user);
    res.status(201).json(new ApiResponse(201, createdAppointment));
});
const getAppointments = asyncHandler(async (req, res) => {
    const doctorId = req.query.doctorId;
    const date = req.query.date;
    const status = req.query.status;
    const appointmentsData = await appointmentSevice.getAppointmentForDoctorByDate(doctorId, date, status);
    console.log(appointmentsData);
    res.status(200).json(new ApiResponse(200, appointmentsData));
});
const updateAppointmentStatus = asyncHandler(async(req,res)=>{
    const appointmentId = req.params.appointmentId;
    const {status} = req.body;
    const updatedAppointment = await appointmentSevice.updateAppoinementStatusById(appointmentId,status);
    res.status(200).json(new ApiResponse(200,updatedAppointment))
});
module.exports = {
    createAppointment,
    getAppointments,
    updateAppointmentStatus
}