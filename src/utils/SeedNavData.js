const Navigation =
    require('../models/navigation.model');

const seedNavigationData =
    async () => {

        const navigationItems = [

            {
                label: 'Dashboard',

                route: 'dashboard',

                roleCodes: ['ADM'],

                order: 1,
            },

            {
                label: 'Employees',

                route: 'employees',

                roleCodes: ['ADM'],

                order: 2,
            },

            {
                label: 'Doctors',

                route: 'doctors',

                roleCodes: ['ADM'],

                order: 3,
            },

            {
                label: 'Patients',

                route: 'patients',

                roleCodes: ['ADM', 'REC'],

                order: 1,
            },
            {
                label: 'Approvals',

                route: 'approvals',

                roleCodes: ['ADM'],

                order: 4,
            },
            {
                label: 'Appointments',

                route: 'appointments',

                roleCodes: ['ADM'],

                order: 4,
            },
            {
                label: 'Health Records',

                route: 'healthrecords',

                roleCodes: ['ADM'],

                order: 4,
            },
        ];

        await Navigation.deleteMany();

        await Navigation.insertMany(
            navigationItems
        );

        console.log(
            'Navigation seeded successfully'
        );

    };

module.exports = {

    seedNavigationData

};