import { z } from "zod";

// Create payment validation
export const createPaymentSchema = z.object({
  bookingId: z.string().uuid("Invalid booking ID"),

  paymentMethod: z.enum(["CARD", "BANK_TRANSFER", "CASH"], {
    error: "Please select a valid payment method",
  }),
});
