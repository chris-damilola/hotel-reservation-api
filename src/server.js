import "dotenv/config";
import app from "./app.js";
import prisma from "./config/database.js";
import bookingCompletionJob from "./jobs/bookingCompletionJob.js";
import env from "./config/env.js";
import bookingExpirationJob from "./jobs/bookingExpirationJob.js";

const PORT = env.PORT;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  bookingCompletionJob();
  bookingExpirationJob();
});

// Graceful shutdown
const shutdown = async (signal) => {
  console.log(`${signal} received. Shutting down server...`);

  server.close(async () => {
    try {
      await prisma.$disconnect();

      console.log("Database disconnected successfully.");
      process.exit(0);
    } catch (error) {
      console.error("Error during shutdown:", error);
      process.exit(1);
    }
  });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
