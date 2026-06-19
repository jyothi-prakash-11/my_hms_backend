const { createAuthUser,
    createEmployee,
    generateVerificationToken,
    sendVerificationEmail,
    checkUserExistsByEmail
} = require('../services/user.service');
const Doctor = require('../models/doctor.model');
const Role = require('../models/role.model');
const Appointment = require('../models/appointment.model');
const User = require('../models/user.model');
const Employee = require('../models/employee.model');
const generateId = require('../utils/idGenerator');
const { generatePassword } = require('../utils/passwordGenerator');
const ApiError = require('../utils/ApiError');
const createDoctor = async (doctorData) => {
    const {
        firstName,
        lastName,
        email,
        phone,
        department,
        designation,
    } = doctorData;
    const role = await Role.findOne({ name: 'Doctor' });
    console.log("role", role);
    const roleId = role._id;
    const password = generatePassword();
    const user = await createAuthUser({ firstName, lastName, email, password, phone, roleId });
    const EMPID = await generateId(role.roleCode);
    const userId = user._id;
    const employee = await createEmployee({ userId, EMPID, department, designation })
    const token = generateVerificationToken(userId);
    await sendVerificationEmail(token);
    const {
        specialization,
        qualification,
        consultationFee,
        medicalRegistrationNo,
        availabilityStartTime,
        availabilityEndTime,
        experienceYears,
    } = doctorData;
    const doctor = await createDoc(employee._id, doctorData);
    return await Doctor.findById(doctor._id)
        .populate({
            path: 'employeeId',
            populate: {
                path: 'userId',
                populate: {
                    path: 'roleId',
                    select: 'name'
                }
            }
        });
}
const createDoc = async (employeeId, doctorData) => {
    const doctor = await Doctor.create({
        employeeId,
        specialization: doctorData.specialization,
        qualification: doctorData.qualification,
        consultationFee: doctorData.consultationFee,
        medicalRegistrationNo: doctorData.medicalRegistrationNo,
        availabilityStartTime: doctorData.availabilityStartTime,
        availabilityEndTime: doctorData.availabilityEndTime,
        experienceYears: doctorData.experienceYears
    });
    return doctor;
}
const getAllDoctors = async (page, limit, search) => {
    const skip = (page - 1) * limit;
    const pipeline = [];

    // 1. Join Doctor collection with Employee collection
    pipeline.push({
        $lookup: {
            from: 'employees',
            localField: 'employeeId',
            foreignField: '_id',
            as: 'employeeId'
        }
    }, { $unwind: '$employeeId' });

    // 2. Join newly flattened Employee with User collection
    pipeline.push({
        $lookup: {
            from: 'users',
            localField: 'employeeId.userId',
            foreignField: '_id',
            as: 'userId'
        }
    }, { $unwind: '$userId' });

    // 3. Apply Multi-Field Query Filter Matrix (if search string exists)
    if (search && search.trim()) {
        const searchRegex = new RegExp(search.trim(), 'i');
        pipeline.push({
            $match: {
                $or: [
                    { 'employeeId.department': searchRegex },
                    { 'employeeId.employeeCode': searchRegex },
                    { 'employeeId.designation': searchRegex },
                    { 'userId.firstName': searchRegex },
                    { 'userId.lastName': searchRegex },
                    { 'userId.email': searchRegex },
                    { specialization: searchRegex }
                ]
            }
        });
    }

    // 4. Concurrently slice, sort, and explicitly isolate requested fields
    pipeline.push({
        $facet: {
            metadata: [{ $count: 'total' }],
            data: [
                { $sort: { createdAt: -1 } },
                { $skip: skip },
                { $limit: limit },
                {
                    // Selects only the specific properties required by your layout card
                    $project: {
                        _id: 1,
                        consultationFee: 1,
                        availabilityStartTime: 1,
                        availabilityEndTime: 1,
                        'employeeId.employeeCode': 1,
                        'employeeId.department': 1,
                        'userId.firstName': 1,
                        'userId.lastName': 1,
                        'userId.email': 1,
                        'userId.phone': 1
                    }
                }
            ]
        }
    });

    const aggregationResult = await Doctor.aggregate(pipeline);

    const total = aggregationResult[0]?.metadata[0]?.total || 0;
    const doctors = aggregationResult[0]?.data || [];

    return {
        doctors,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
        }
    };
};
/*
* Fetches doctor details by emp id 
*/
const findDoctorByEmployeeCode = async (employeeCode) => {
    const pipeline = [
        // 1. Start by joining Doctor with Employee collection
        {
            $lookup: {
                from: 'employees', // Matches your lowercase plural collection name
                localField: 'employeeId',
                foreignField: '_id',
                as: 'employeeId'
            }
        },
        // Flatten the array asset layout back into a single object field
        { $unwind: '$employeeId' },

        // 2. Filter out records to match ONLY the chosen employeeCode param
        {
            $match: {
                'employeeId.employeeCode': employeeCode
            }
        },

        // 3. Chain lookups into the Users model collection using the flattened employee reference key
        {
            $lookup: {
                from: 'users',
                localField: 'employeeId.userId',
                foreignField: '_id',
                as: 'userId'
            }
        },
        // Flatten the array user record into a single node object layout
        { $unwind: '$userId' }
    ];

    const results = await Doctor.aggregate(pipeline);

    // If array evaluates empty, gracefully handle early fallback breaks
    if (!results || results.length === 0) {
        return null;
    }

    // Return the single completed nested structure object match
    return results[0];
};
const checkDoctorExistByEmail = async (email) => {
    console.log(email);
    const doctor = await checkUserExistsByEmail(email);
    console.log('doctor ', doctor);
    return { exist: !!doctor };
}
const getDoctorCount = async () => {
    const count = await Doctor.countDocuments();
    return count;
}
const findAvailableSlotsByDoctor = async (doctorId, date) => {
    // 1. Fetch the doctor's specific shift boundaries
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
        throw new ApiError(404, 'Doctor not found');
    }

    const startTime = doctor.availabilityStartTime;
    const endTime = doctor.availabilityEndTime;

    // Fallback safety if the doctor's availability fields aren't populated yet
    if (!startTime || !endTime) {
        return [];
    }

    // 2. Generate all potential 30-minute time blocks inside the shift
    const totalPossibleSlots = [];
    let currentMinutes = parseTimeToMinutes(startTime);
    const endMinutes = parseTimeToMinutes(endTime);

    while (currentMinutes + 30 <= endMinutes) {
        totalPossibleSlots.push(convertMinutesToTimeStr(currentMinutes));
        currentMinutes += 30; // Step forward in 30-minute intervals
    }

    // 3. Find existing active appointments for this doctor on the selected date
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const bookedAppointments = await Appointment.find({
        doctorId,
        appointmentDate: { $gte: startDate, $lt: endDate },
        status: { $ne: 'CANCELLED' } // Cancelled slots become open again
    }).select('appointmentTime');

    // Map them into a flat array of strings, e.g., ["09:00", "14:30"]
    const bookedTimes = bookedAppointments.map(app => app.appointmentTime);

    // 4. Filter out booked slots
    let availableSlots = totalPossibleSlots.filter(slot => !bookedTimes.includes(slot));

    // 5. --- NEW REAL-TIME FILTER ---
    const today = new Date();
    const isToday = startDate.toDateString() === today.toDateString();

    if (isToday) {
        // Calculate the current absolute minutes right now
        const currentHours = today.getHours();
        const currentMins = today.getMinutes();
        const absoluteMinutesNow = (currentHours * 60) + currentMins;

        // Only keep slots where the slot start time is greater than right now
        availableSlots = availableSlots.filter(slot => {
            const slotMinutes = parseTimeToMinutes(slot);
            return slotMinutes > absoluteMinutesNow;
        });
    }

    return availableSlots;
}

// --- HELPER UTILITIES ---

/**
 * Converts a time string like "09:30" or "14:00" to absolute minutes (e.g., 570)
 */
function parseTimeToMinutes(timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return (hours * 60) + minutes;
}

/**
 * Converts absolute minutes back into a standard "HH:mm" 24hr format string
 */
function convertMinutesToTimeStr(totalMinutes) {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
/*
* search doctors using name specillization and employee code 
*/
const searchDoctor = async (search) => {
    // 1. Guard rail: If the search input is empty, return an empty array instantly
    if (!search || !search.trim()) {
        return [];
    }

    const searchTerm = search.trim();

    // 2. Step 1: Search the User table for matches (Name or Email)
    const matchingUsers = await User.find({
        $or: [
            { firstName: { $regex: searchTerm, $options: 'i' } },
            { lastName: { $regex: searchTerm, $options: 'i' } },
            { email: { $regex: searchTerm, $options: 'i' } }
        ]
    }).select('_id');

    const userIds = matchingUsers.map(user => user._id);

    // 3. Step 2: Search the Employee table using found userIds OR employeeCode
    const matchingEmployees = await Employee.find({
        $or: [
            { userId: { $in: userIds } },
            { employeeCode: { $regex: searchTerm, $options: 'i' } }
        ]
    }).select('_id');

    const employeeIds = matchingEmployees.map(emp => emp._id);

    // 4. Step 3: Run final query on Doctor table using employeeIds OR doctor fields
    const doctorResults = await Doctor.find({
        $or: [
            // Look up via any matching employee profiles we discovered
            { employeeId: { $in: employeeIds } },
            // Look up via fields sitting directly inside the Doctor table
            { specialization: { $regex: searchTerm, $options: 'i' } },
            { qualification: { $regex: searchTerm, $options: 'i' } }
        ]
    }).populate({
        path: 'employeeId',
        populate: {
            path: 'userId' // Deep populate the user details nested inside employee
        }
    });

    return doctorResults;
};
module.exports = {
    createDoctor, createDoc, getAllDoctors, checkDoctorExistByEmail,
    getDoctorCount, findAvailableSlotsByDoctor, searchDoctor, findDoctorByEmployeeCode
};