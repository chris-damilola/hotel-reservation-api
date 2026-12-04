import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import prisma from "../config/database.js";

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    {
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    process.env.JWT_SECRET,
    {
      subject: user.id,
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    },
  );
};

// Register User
export const registerUser = async (req, res) => {
  try {
    const { firstName, lastName, email, password, phone } = req.body;

    // Normalize email
    const normalizedEmail = email.toLowerCase();

    // check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // Hash Password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create User
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email: normalizedEmail,
        passwordHash,
        phone: phone || null,

        // Role defaults to CUSTOMER in the database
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

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      data: {
        user,
      },
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong during registration",
    });
  }
};

// Login User
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const normalizedEmail = email.toLowerCase();

    //  Find User
    const user = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // compare password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Generate JWT
    const token = generateToken(user);

    // Remove password hash from response
    const { passwordHash, ...safeUser } = user;

    return res.status(200).json({
      success: true,
      message: "Login successfully",
      data: {
        user: safeUser,
        token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong during login",
    });
  }
};

// Get user profile

export const getCurrentUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    message: "User profile retrieved successfully",
    data: {
      user: req.user,
    },
  });
};

// Logout user
export const logoutUser = async (req, res) => {
  await prisma.user.update({
    where: {
      id: req.user.id,
    },
    data: {
      tokenVersion: {
        increment: 1,
      },
    },
  });

  return res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};
