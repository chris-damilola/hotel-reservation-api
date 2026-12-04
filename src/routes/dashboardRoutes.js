import express from "express";
import {
  getAdminDashboardStats,
  getManagerDashboardStats,
} from "../controllers/dashboardController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";

const router = express.Router();

// Get admin dashboard statistics
/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Get admin dashboard statistics
 *     description: Retrieves overall hotel reservation statistics. Admin access only.
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin dashboard statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin access required
 */
router.get(
  "/",
  authMiddleware,
  authorizeRoles("ADMIN"),
  getAdminDashboardStats,
);

// Get manager dashboard statistics
/**
 * @swagger
 * /api/dashboard/manager:
 *   get:
 *     summary: Get manager dashboard statistics
 *     description: Retrieves statistics for hotels managed by the authenticated manager.
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Manager dashboard statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Manager access required
 */
router.get(
  "/manager",
  authMiddleware,
  authorizeRoles("MANAGER"),
  getManagerDashboardStats,
);

export default router;
