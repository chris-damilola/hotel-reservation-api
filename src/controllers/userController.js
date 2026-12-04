import {
  getMyProfile as getMyProfileService,
  updateMyProfile as updateMyProfileService,
  changeMyPassword as changeMyPasswordService,
  getAllUsers as getAllUsersService,
  updateUserRole as updateUserRoleService,
  getUserById as getUserByIdService,
  deleteUser as deleteUserService,
} from "../services/userService.js";
import AppError from "../utils/AppError.js";

// Get my profile
export const getMyProfile = async (req, res) => {
  const user = await getMyProfileService(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Profile retrieved successfully",
    data: { user },
  });
};

// update my profile
export const updateMyProfile = async (req, res) => {
  const user = await updateMyProfileService(req.user.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: { user },
  });
};

// Change my password
export const changeMyPassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  await changeMyPasswordService(req.user.id, currentPassword, newPassword);

  return res.status(200).json({
    success: true,
    message: "Password changed successfully",
  });
};

// Get all users (Admin)
export const getAllUsers = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const search = req.query.search?.trim();
  const role = req.query.role?.toUpperCase();

  const allowedRoles = ["CUSTOMER", "MANAGER", "ADMIN"];

  if (role && !allowedRoles.includes(role)) {
    throw new AppError("Invalid user role", 400);
  }

  const result = await getAllUsersService(page, limit, search, role);

  return res.status(200).json({
    success: true,
    message: "Users retrieved successfully",
    data: result,
  });
};

// Update user role (Admin)
export const updateUserRole = async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;

  const user = await updateUserRoleService(userId, role);

  return res.status(200).json({
    success: true,
    message: "User role updated successfully",
    data: { user },
  });
};

// Get user by ID (Admin)
export const getUserById = async (req, res) => {
  const { userId } = req.params;

  const user = await getUserByIdService(userId);

  return res.status(200).json({
    success: true,
    message: "User retrieved successfully",
    data: { user },
  });
};

// Delete user (Admin)
export const deleteUser = async (req, res) => {
  const { userId } = req.params;

  await deleteUserService(userId, req.user.id);

  return res.status(200).json({
    success: true,
    message: "User deleted successfully",
  });
};
