const mongoose = require('mongoose');

const healthrecordSchema = mongoose.Schema(
    {
        appointmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            required: true,
            unique: true
        },
        healthrecordId: {
            type: String,
            unique: [true, 'healthrecordId must be unique'],
            required: [true, 'healthrecordId is required']
        },
        patientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Patient",
            required: true,
            index: true
        },
        doctorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Doctor",
            required: true,
            index: true
        },
        diagnosis: {
            type: String,
            required: true,
            trim: true
        },
        prescription: {
            type: String,
            trim: true
        },
        notes: {
            type: String,
            trim: true,
            default: ""
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    },
    {
        timestamps:true,
    }
)

module.exports = mongoose.model('Healthrecord', healthrecordSchema);