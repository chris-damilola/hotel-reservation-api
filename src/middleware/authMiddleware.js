import jwt from "jsonwebtoken";
import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";

const authMiddleware = async (req, res, next) => {
  try {
    // Check authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new AppError(
        "Authentication required. Please provide a token.",
        401,
      );
    }

    // Validate Bearer token format
    const match = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      throw new AppError(
        "Invalid authorization format. Use Bearer <token>.",
        401,
      );
    }

    const token = match[1];

    // Check JWT secret configuration
    if (!process.env.JWT_SECRET) {
      throw new AppError("Authentication configuration error.", 500);
    }

    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });

    // Find authenticated user
    const user = await prisma.user.findUnique({
      where: {
        id: decoded.sub,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        tokenVersion: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError("User account no longer exists.", 401);
    }

    // Check token version
    if (decoded.tokenVersion !== user.tokenVersion) {
      throw new AppError("Your session has expired. Please log in again.", 401);
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (error) {
    // Expired JWT
    if (error.name === "TokenExpiredError") {
      return next(
        new AppError("Your session has expired. Please log in again.", 401),
      );
    }

    // Invalid JWT
    if (error.name === "JsonWebTokenError" || error.name === "NotBeforeError") {
      return next(new AppError("Invalid authentication token.", 401));
    }

    // Forward other errors to centralized error middleware
    next(error);
  }
};

export default authMiddleware;
