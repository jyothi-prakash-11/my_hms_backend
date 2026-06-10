const Role = require('../models/role.model');
const Employee = require('../models/employee.model');
const Navigation = require('../models/navigation.model');
const getRoles = async () => {
    const roles = await Role.find(
        {
            name: { $nin: ['Administrator', 'Owner','Patient'] }
        },
        'name -_id'
    );

    return roles;
}
const getDepartments = async () => {
    const departments = await Employee.schema.path('department').enumValues;
    return departments;
}
const getNavigationByRole = async(roleCode)=>{
    const navigationItems =
        await Navigation.find({

            roleCodes: roleCode,

            isVisible: true

        })
            .sort({ order: 1 });

    return navigationItems;

};

module.exports = {
    getRoles,
    getDepartments,
    getNavigationByRole,
}