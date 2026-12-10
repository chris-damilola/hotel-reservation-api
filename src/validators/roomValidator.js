import { z } from "zod";
import { imagesToKeepSchema } from "./imageValidator.js";

// Convert amenities into an array
const amenitiesSchema = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // Treat non-JSON strings as comma-separated amenities
      }

      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return value;
  },
  z.array(z.string().trim().min(1)).optional(),
);

// Convert numeric values
const priceSchema = z.preprocess((value) => {
  if (value === "" || value === undefined || value === null) {
    return undefined;
  }

  return value;
}, z.coerce.number().positive("Price must be greater than zero"));

const capacitySchema = z.preprocess((value) => {
  if (value === "" || value === undefined || value === null) {
    return undefined;
  }

  return value;
}, z.coerce.number().int().positive("Capacity must be at least 1"));

export const createRoomSchema = z.object({
  roomNumber: z.string().trim().min(1, "Room number is required"),

  roomType: z
    .string()
    .trim()
    .min(2, "Room type must contain at least 2 characters"),

  description: z.string().trim().optional(),

  pricePerNight: priceSchema,

  capacity: capacitySchema,

  amenities: amenitiesSchema,

  status: z.enum(["AVAILABLE", "MAINTENANCE", "INACTIVE"]).optional(),
});

export const updateRoomSchema = createRoomSchema
  .partial()
  .extend({ imagesToKeep: imagesToKeepSchema })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });
