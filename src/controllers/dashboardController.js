import {
  getAdminDashboardStats as getAdminDashboardStatsService,
  getManagerDashboardStats as getManagerDashboardStatsService,
} from "../services/dashboardService.js";

// Get admin dashboard statistics
export const getAdminDashboardStats = async (req, res) => {
  const stats = await getAdminDashboardStatsService();

  return res.status(200).json({
    success: true,
    message: "Dashboard statistics retrieved successfully",
    data: stats,
  });
};

// Get manager dashboard statistics
export const getManagerDashboardStats = async (req, res) => {
  const stats = await getManagerDashboardStatsService(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Manager dashboard statistics retrieved successfully",
    data: stats,
  });
};
