const mongoose =
    require('mongoose');

const navigationSchema =
    mongoose.Schema({

        label: {
            type: String,
            required: true,
        },

        route: {
            type: String,
        },

        roleCodes: [{
            type: String,
        }],

        order: {
            type: Number,
            default: 0,
        },

        isVisible: {
            type: Boolean,
            default: true,
        }

    },
        {
            timestamps: true,
        });

module.exports =
    mongoose.model(
        'Navigation',
        navigationSchema
    );