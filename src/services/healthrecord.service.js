const Healthrecord = require('../models/healthrecord.model');
const Appointment = require('../models/appointment.model');
const ApiError = require('../utils/ApiError');
const healthrecordIdGenerator = require('../utils/HealthrecordIdGenerator');
/*
* creates a new health record 
*/
const saveHealthrecord = async (healthrecordData, createdBy) => {
    const {
        appointmentId,
        diagnosis,
        prescription,
        notes
    } = healthrecordData;
    const appointment = await Appointment.findOne({ appointmentId });
    if (!appointment) {
        throw new ApiError(404, 'Appointment not found');
    }
    if (appointment.status === 'COMPLETED') {
        throw new ApiError(400, 'This appointment has already been finalized and completed');
    }
    if (appointment.status === 'CANCELLED') {
        throw new ApiError(400, 'Cannot create health records for a cancelled appointment');
    }
    const existingHealthRecord = await Healthrecord.findOne({ appointmentId: appointment._id });
    if (existingHealthRecord) {
        throw new ApiError(409, 'Health record already exists for the appointment');
    }
    const HRID = healthrecordIdGenerator();
    console.log('creating health record');
    const healthrecord = await Healthrecord.create({
        healthrecordId: HRID,
        appointmentId: appointment._id,
        patientId: appointment.patientId,
        doctorId: appointment.doctorId,
        diagnosis,
        prescription,
        notes,
        createdBy
    })
    appointment.status = 'COMPLETED';
    await appointment.save();
    return healthrecord;
}
/*
* fethes and queries health records
*/
const fetchHealthRecords = async (filters, page, limit) => {
    const queryConditions = {};

    // 1. Exact string matches for custom structural identifiers
    if (filters.patientId) {
        queryConditions.patientId = filters.patientId;
    }
    if (filters.doctorId) {
        queryConditions.doctorId = filters.doctorId;
    }
    if (filters.healthrecordId) {
        // Match against your custom unique generated string token identifier (e.g., HR-10024)
        queryConditions.healthrecordId = filters.healthrecordId;
    }

    // 2. Date Range Boundary Scoping Matrix (Defaults to today if setup on frontend)
    if (filters.fromDate || filters.toDate) {
        queryConditions.createdAt = {};

        if (filters.fromDate) {
            // Set boundary to 00:00:00.000 hours of standard calendar day
            const start = new Date(filters.fromDate);
            start.setHours(0, 0, 0, 0);
            queryConditions.createdAt.$gte = start;
        }

        if (filters.toDate) {
            // Set boundary to 23:59:59.999 hours of standard calendar day
            const end = new Date(filters.toDate);
            end.setHours(23, 59, 59, 999);
            queryConditions.createdAt.$lte = end;
        }
    }

    // 3. Mathematical Skip Calculations Offset
    const skipOffset = (page - 1) * limit;

    // 4. Concurrent execution optimized via Promise structures for ultimate speed
    const [records, totalRecords] = await Promise.all([
        Healthrecord.find(queryConditions)
            .sort({ createdAt: -1 }) // Newest clinical documentation records first
            .skip(skipOffset)
            .limit(limit)
            .populate({
                path: 'patientId',
                // Deeply nest the user object to extract patient name parameters smoothly
                populate: {
                    path: 'userId',
                    select: 'firstName lastName email'
                }
            })
            .populate({
                path: 'doctorId',
                // Step into the employee record, then pull the user profile info for naming strings
                populate: {
                    path: 'employeeId',
                    select: 'department designation',
                    populate: {
                        path: 'userId',
                        select: 'firstName lastName'
                    }
                }
            })
            .lean(), // Convert to plain JS objects for lightning-fast frontend transmission handling

        Healthrecord.countDocuments(queryConditions)
    ]);

    // Calculate maximum pagination iteration thresholds mathematically
    const totalPages = Math.ceil(totalRecords / limit);

    // 5. Structure response to align elegantly with frontend pagination controls 
    return {
        records,
        pagination: {
            totalRecords,
            totalPages,
            currentPage: page,
            limit
        }
    };
};
/*
* Fetaches health record by health record id
*/
const fetchRecordByHealthrecordId = async (healthrecordId) => {
    if (!healthrecordId) {
        throw new ApiError(400, "Health record tracking identifier string is required.");
    }

    // Direct exact string-match field tracking lookup with deep populates
    const record = await Healthrecord.findOne({ healthrecordId })
        .populate({
            path: 'patientId',
            populate: {
                path: 'userId',
                select: 'firstName lastName email phone' // Added phone explicitly
            }
        })
        .populate({
            path: 'doctorId',
            // Stepping into employee documentation, then capturing the primary user info
            populate: [
                {
                    path: 'employeeId',
                    select: 'employeeCode department designation userId', // Added employeeCode
                    populate: {
                        path: 'userId',
                        select: 'firstName lastName'
                    }
                }
            ]
        })
        .populate({
            path: 'appointmentId',
            select: 'appointmentId appointmentDate appointmentTime status'
        })
        .lean(); // Strips Mongoose internal tracking overhead for speed

    // Throw standard API execution errors if no tracking match is found
    if (!record) {
        throw new ApiError(404, `No medical record found under registry string code: '${healthrecordId}'`);
    }

    return record;
};
/*
* Fetaches health record by appointment id
*/
const fetchRecordByAppointmentId = async (appointmentId) => {
    const record = await Healthrecord.findOne({ appointmentId })
        .populate({
            path: 'patientId',
            populate: { path: 'userId', select: 'firstName lastName email phone' }
        })
        .populate({
            path: 'doctorId',
            populate: {
                path: 'employeeId',
                populate: { path: 'userId', select: 'firstName lastName' }
            }
        })
        .populate({
            path: 'appointmentId',
            select: 'appointmentId appointmentDate appointmentTime status'
        })
        .lean();

    if (!record) {
        throw new ApiError(404, "No clinical health record document discovered for this appointment session");
    }
    return record;
};
module.exports = {
    saveHealthrecord,
    fetchHealthRecords,
    fetchRecordByHealthrecordId,
    fetchRecordByAppointmentId
}