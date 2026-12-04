import prisma from "../config/database.js";

export const checkHealth = async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    return res.status(200).json({
      success: true,
      message: "API is healthy",
      data: {
        server: "running",
        database: "connected",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: "API health check failed",
      data: {
        server: "running",
        database: "disconnected",
      },
    });
  }
};
