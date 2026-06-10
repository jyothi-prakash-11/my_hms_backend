const mongoose = require('mongoose');

const appointmentSchema = mongoose.Schema(
    {
        appointmentId: {
            type: String,
            unique: [true, 'appointmentId must be unique'],
            required: [true, 'appointmentId is required']
        },

        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Patient',
            required: [
                true,
                'patient id is required to book appointment'
            ]
        },

        doctorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Doctor',
            required: [
                true,
                'doctor id is required to book appointment'
            ]
        },

        appointmentDate: {
            type: Date,
            required: [
                true,
                'Appointment date is required'
            ]
        },

        appointmentTime: {
            type: String,
            required: [
                true,
                'Appointment time is required'
            ]
        },

        status: {
            type: String,
            enum: [
                'SCHEDULED',
                'COMPLETED',
                'CANCELLED',
            ],
            default: 'SCHEDULED'
        },

        cancellationReason: {
            type: String
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model(
    'Appointment',
    appointmentSchema
);