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
const getAllDoctors = async (search) => {
    let query = {};

    // If search exists, locate matching child references first
    if (search) {
        const regex = new RegExp(search.trim(), 'i');

        // 1. Find matching User IDs by name
        const matchedUsers = await User.find({
            $or: [{ firstName: regex }, { lastName: regex }]
        }).select('_id');

        // 2. Find matching Employee IDs by employeeCode OR user reference matching
        const matchedEmployees = await Employee.find({
            $or: [
                { employeeCode: regex },
                { userId: { $in: matchedUsers.map(u => u._id) } }
            ]
        }).select('_id');

        // 3. Constrain final Doctor query to target only matching employees or direct specialization fields
        query = {
            $or: [
                { employeeId: { $in: matchedEmployees.map(e => e._id) } },
                { specialization: regex }
            ]
        };
    }

    // This exact block runs if search is empty OR filters down criteria accurately if text is typed
    return await Doctor.find(query)
        .populate({
            path: 'employeeId',
            populate: {
                path: 'userId',
                populate: {
                    path: 'roleId',
                    select: 'name'
                }
            }
        })
        .sort({ createdAt: -1 }); // Retains default timeline chronological order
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
    getDoctorCount, findAvailableSlotsByDoctor, searchDoctor
};