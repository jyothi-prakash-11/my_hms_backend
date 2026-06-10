const mongoose = require('mongoose');

const joinus = mongoose.Schema(
    {
        firstName: {
            type: String,
            required: true,
            trim: true,
        },

        lastName: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        phone: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },

        passwordHash: {
            type: String,
            required: true,
            select: false,
        },

        roleId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Role",
            required: true,
        },

        isVerified: {
            type: Boolean,
            default: false,
        },
        department: {
            type: String,
            enum: [
                'OPD',
                'IPD',
                'LAB',  
                'PHARMACY',
                'ADMIN'
            ],
            required: true,
        },
        designation: {
            type: String,
        },
        joiningDate: {
            type: Date,
        },
        specialization: {
            type: String,
        },
        qualification: {
            type: String,
        },
        consultationFee: {
            type: Number,
        },
        medicalRegistrationNo: {
            type: String,
            unique: true,
            sparse:true,
        },
        experienceYears: {
            type: Number,
        },
        approvalStatus: {
            type: String,
            enum: [
                'APPROVED',
                'PENDING',
                'REJECTED'
            ],
            required: true,
            default: 'PENDING'
        }
    },
    {
        timestamps: true,
    }
)
module.exports = mongoose.model('Joinus', joinus);