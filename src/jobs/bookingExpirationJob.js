import cron from "node-cron";
import prisma from "../config/database.js";

const bookingExpirationJob = () => {
  // Check for expired bookings every minute
  cron.schedule("* * * * *", async () => {
    try {
      const now = new Date();

      // Find pending bookings whose expiration time has passed
      const expiredBookings = await prisma.booking.findMany({
        where: {
          status: "PENDING",
          expiresAt: {
            lte: now,
          },
        },
        select: {
          id: true,
        },
      });

      for (const booking of expiredBookings) {
        try {
          await prisma.$transaction(
            async (tx) => {
              // Lock the booking to prevent conflicting updates
              const lockedBookings = await tx.$queryRaw`
                SELECT id FROM "Booking"
                WHERE id = ${booking.id}
                FOR UPDATE
              `;

              if (lockedBookings.length === 0) return;

              // Recheck the booking's current status
              const currentBooking = await tx.booking.findUnique({
                where: { id: booking.id },
              });

              if (
                !currentBooking ||
                currentBooking.status !== "PENDING" ||
                !currentBooking.expiresAt ||
                currentBooking.expiresAt > now
              ) {
                return;
              }

              // Do not expire a booking that has a successful payment
              const successfulPayment = await tx.payment.findFirst({
                where: {
                  bookingId: booking.id,
                  status: "SUCCESSFUL",
                },
              });

              if (successfulPayment) return;

              // Mark the booking as expired
              await tx.booking.update({
                where: { id: booking.id },
                data: {
                  status: "EXPIRED",
                },
              });

              console.log(`Booking ${booking.id} has expired.`);
            },
            {
              maxWait: 5000,
              timeout: 10000,
              isolationLevel: "Serializable",
            },
          );
        } catch (error) {
          console.error(`Failed to expire booking ${booking.id}:`, error);
        }
      }
    } catch (error) {
      console.error("Booking expiration job failed:", error);
    }
  });

  console.log("Booking expiration job scheduled.");
};

export default bookingExpirationJob;
