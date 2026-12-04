import { z } from "zod";

export const createBookingSchema = z
  .object({
    roomId: z.string().uuid("Invalid room ID"),

    checkIn: z.coerce.date({
      error: "A valid check-in date is required",
    }),

    checkOut: z.coerce.date({
      error: "A valid check-out date is required",
    }),

    guests: z.number().int().positive("Number of guests must be at least 1"),
  })
  .refine((data) => data.checkOut > data.checkIn, {
    message: "Check-out date must be after check-in date",
    path: ["checkOut"],
  });
