const Appointment = require('../models/appointment.model');
const Patient = require('../models/patient.model');
const Doctor = require('../models/doctor.model')
const ApiError = require('../utils/ApiError');
const appointmentIdGenerator = require('../utils/AppointmentIdGenerator');
const { populate } = require('dotenv');
const createAppointment = async (appointmentData, user) => {
    const {
        patientId,
        doctorId,
        appointmentDate,
        appointmentTime
    } = appointmentData;

    const patient = await Patient.findById(patientId);
    if (!patient) {
        throw new ApiError(404, 'Patient not found');
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
        throw new ApiError(404, 'Doctor not found');
    }

    if (doctor.availabilityStartTime > appointmentTime || doctor.availabilityEndTime <= appointmentTime) {
        throw new ApiError(400, 'Select time slot is outside doctor availability');
    }

    const existingAppointment = await Appointment.findOne({
        doctorId,
        appointmentDate,
        appointmentTime,
        status: 'SCHEDULED'
    });

    if (existingAppointment) {
        throw new ApiError(409, 'Appointment slot already booked');
    }

    const appointmentId = appointmentIdGenerator();

    // 1. Create the document record
    await Appointment.create({
        createdBy: user.userId,
        appointmentId,
        patientId,
        doctorId,
        appointmentDate,
        appointmentTime
    });

    // 2. Fetch and perform nested population to match AppointmentResponse exactly
    const appointment = await Appointment.findOne({ appointmentId })
        .populate({
            path: 'patientId',
            populate: {
                path: 'userId',
                select: 'firstName lastName email phone' // Added email and phone for the interface
            }
        })
        .populate({
            path: 'doctorId',
            populate: {
                path: 'employeeId',
                populate: {
                    path: 'userId',
                    select: 'firstName lastName'
                }
            }
        });

    // 3. Return the populated document structured to match your interface schema
    return {
        _id: appointment._id.toString(),
        appointmentId: appointment.appointmentId,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        status: appointment.status,
        patientId: {
            _id: appointment.patientId._id.toString(),
            UHID: appointment.patientId.UHID,
            userId: {
                firstName: appointment.patientId.userId.firstName,
                lastName: appointment.patientId.userId.lastName,
                email: appointment.patientId.userId.email || '',
                phone: appointment.patientId.userId.phone || ''
            }
        },
        doctorId: {
            _id: appointment.doctorId._id.toString(),
            specialization: appointment.doctorId.specialization,
            employeeId: {
                _id: appointment.doctorId.employeeId._id.toString(),
                employeeCode: appointment.doctorId.employeeId.employeeCode,
                designation: appointment.doctorId.employeeId.designation || '',
                userId: {
                    firstName: appointment.doctorId.employeeId.userId.firstName,
                    lastName: appointment.doctorId.employeeId.userId.lastName
                }
            }
        }
    };
};
const getAppointmentForDoctorByDate = async (doctorId = null, date = null, status = null) => {
    // 1. Validate doctor existence ONLY if doctorId is provided
    if (doctorId) {
        const doctorExists = await Doctor.exists({ _id: doctorId });
        if (!doctorExists) {
            throw new ApiError(404, 'Doctor not found');
        }
    }

    // 2. Build the query dynamically
    const query = {};

    // Apply doctor filter if provided
    if (doctorId) {
        query.doctorId = doctorId;
    }

    // Apply date filter (defaults to today if not provided)
    const startDate = date ? new Date(date) : new Date();
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    query.appointmentDate = { $gte: startDate, $lt: endDate };

    // Apply status filter if provided
    if (status) {
        query.status = status;
    }

    // 3. Fetch, populate, and sort appointments based on dynamic query
    return await Appointment.find(query)
        .populate({
            path: 'patientId',
            select: 'UHID',
            populate: {
                path: 'userId',
                select: 'firstName lastName email phone'
            }
        })
        .populate({
            path: 'doctorId',
            select: 'specialization',
            populate: {
                path: 'employeeId',
                select: 'employeeCode designation',
                populate: {
                    path: 'userId',
                    select: 'firstName lastName'
                }
            }
        })
        .populate({
            path: 'createdBy',
            select: 'firstName lastName email'
        })
        .sort({ appointmentTime: 1 })
        .lean();
};
const updateAppoinementStatusById = async(appointmentId,status)=>{
    const appointment = await Appointment.findById(appointmentId);
    if(!appointment){
        throw new ApiError(404,'Appointment not found');
    }
    const currentStatus = appointment.status;
    if (currentStatus === 'CANCELLED' || currentStatus === 'COMPLETED'){
        throw new ApiError(400,'Cannot update the d appointment');
    }
    const normalizedStatus = status.toUpperCase();
    appointment.status = normalizedStatus;
    await appointment.save();
    const fullyPopulatedAppointment = await appointment
        .populate([
            {
                path: 'patientId',
                select: 'UHID',
                populate: {
                    path: 'userId',
                    select: 'firstName lastName email phone'
                }
            },
            {
                path: 'doctorId',
                select: 'specialization',
                populate: {
                    path: 'employeeId',
                    select: 'employeeCode designation',
                    populate: {
                        path: 'userId',
                        select: 'firstName lastName'
                    }
                }
            },
            {
                path: 'createdBy',
                select: 'firstName lastName email'
            }
        ]);
    return fullyPopulatedAppointment.toObject();
}   
module.exports = {
    createAppointment,
    getAppointmentForDoctorByDate,
    updateAppoinementStatusById
}