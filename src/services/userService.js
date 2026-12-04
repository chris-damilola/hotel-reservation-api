import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";
import bcrypt from "bcryptjs";

// Get user profile
export const getMyProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

// Update user profile
export const updateMyProfile = async (userId, updateData) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

// Change user password
export const changeMyPassword = async (
  userId,
  currentPassword,
  newPassword,
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Verify current password
  const isPasswordCorrect = await bcrypt.compare(
    currentPassword,
    user.passwordHash,
  );

  if (!isPasswordCorrect) {
    throw new AppError("Current password is incorrect", 400);
  }

  // Hash new password
  const passwordHash = await bcrypt.hash(newPassword, 12);

  // Update password
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash,
      tokenVersion: {
        increment: 1,
      },
    },
  });

  return true;
};

// Get all users (Admin)
export const getAllUsers = async (page = 1, limit = 10, search, role) => {
  const skip = (page - 1) * limit;

  const where = {
    ...(role ? { role } : {}),
    ...(search
      ? {
          OR: [
            {
              firstName: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              lastName: {
                contains: search,
                mode: "insensitive",
              },
            },
            {
              email: {
                contains: search,
                mode: "insensitive",
              },
            },
          ],
        }
      : {}),
  };

  const [users, totalUsers] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.user.count({ where }),
  ]);

  return {
    users,
    pagination: {
      totalUsers,
      currentPage: page,
      totalPages: Math.ceil(totalUsers / limit),
      limit,
    },
  };
};

// Update user role (Admin)
export const updateUserRole = async (userId, role) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: {
      role,
      tokenVersion: {
        increment: 1,
      },
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return updatedUser;
};

// Get user by ID (Admin)
export const getUserById = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          bookings: true,
          reviews: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

// Delete user (Admin)
export const deleteUser = async (userId, adminId) => {
  if (userId === adminId) {
    throw new AppError("You cannot delete your own administrator account", 400);
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      _count: {
        select: {
          bookings: true,
          reviews: true,
          managedHotels: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError("User not found", 404);
  }

  const { bookings, reviews, managedHotels } = user._count;

  if (bookings > 0 || reviews > 0 || managedHotels > 0) {
    throw new AppError(
      "This user cannot be deleted because they have existing bookings, reviews, or managed hotels",
      400,
    );
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  return true;
};
