const asyncHandler = require('express-async-handler');
const dashboardService = require('../services/dashboard.service');
const ApiResponse = require('../utils/ApiResponse');
const getAdminDashboard = asyncHandler(async (req, res) => {
    const responseData = await dashboardService.getDashboardSummary();
    res.status(200).json(new ApiResponse(200, responseData));
});

module.exports = {
    getAdminDashboard
}