import { z } from "zod";

export const createRoomSchema = z.object({
  roomNumber: z.string().trim().min(1, "Room number is required"),

  roomType: z
    .string()
    .trim()
    .min(2, "Room type must contain at least 2 characters"),

  description: z.string().trim().optional(),

  pricePerNight: z.number().positive("Price must be greater than zero"),

  capacity: z.number().int().positive("Capacity must be at least 1"),

  amenities: z.array(z.string().trim().min(1)).optional(),

  status: z.enum(["AVAILABLE", "MAINTENANCE", "INACTIVE"]).optional(),
});

export const updateRoomSchema = createRoomSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
