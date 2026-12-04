import { z } from "zod";

export const createHotelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Hotel name must contain at least 2 characters"),

  description: z.string().trim().optional(),

  address: z.string().trim().min(5, "Address is required"),

  city: z.string().trim().min(2, "City is required"),

  state: z.string().trim().optional(),

  country: z.string().trim().min(2, "Country is required"),

  starRating: z.number().int().min(1).max(5).optional(),

  amenities: z.array(z.string().trim().min(1)).optional(),

  contactEmail: z.string().email().optional(),

  contactPhone: z.string().trim().optional(),
});

export const updateHotelSchema = createHotelSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for an update",
  });
