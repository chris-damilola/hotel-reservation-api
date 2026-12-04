import cron from "node-cron";
import prisma from "../config/database.js";

const bookingCompletionJob = () => {
  // Run every day at midnight
  cron.schedule("0 0 * * *", async () => {
    try {
      const result = await prisma.booking.updateMany({
        where: {
          status: "CONFIRMED",
          checkOut: {
            lte: new Date(),
          },
        },
        data: {
          status: "COMPLETED",
        },
      });

      console.log(
        `${result.count} booking(s) automatically marked as completed.`,
      );
    } catch (error) {
      console.error("Booking completion job failed:", error);
    }
  });

  console.log("Booking completion job scheduled.");
};

export default bookingCompletionJob;
