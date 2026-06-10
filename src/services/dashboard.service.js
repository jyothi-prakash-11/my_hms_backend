const patientService = require('../services/patient.service');
const employeeService = require('../services/employee.service');
const doctorService = require('../services/doctor.service');
const approvalService = require('../services/approval.service');
const getDashboardSummary = async () => {

    const [
        totalPatients,
        totalDoctors,
        totalEmployees,
        pendingApprovals
    ] = await Promise.all([

        patientService.getPatientCount(),

        doctorService.getDoctorCount(),

        employeeService.getEmployeeCount(),

        approvalService.getPendingApprovalCount()

    ]);

    return {
        totalPatients,
        totalDoctors,
        totalEmployees,
        pendingApprovals
    };

};
module.exports = {
    getDashboardSummary
}