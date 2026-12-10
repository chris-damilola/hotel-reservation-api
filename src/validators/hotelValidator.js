import { z } from "zod";
import { imagesToKeepSchema } from "./imageValidator.js";

// Convert multipart amenities into an array
const amenitiesSchema = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      try {
        const parsed = JSON.parse(value);

        if (Array.isArray(parsed)) {
          return parsed;
        }
      } catch {
        // If it isn't JSON, treat it as comma-separated values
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

// Convert multipart numeric values
const optionalNumber = z.preprocess((value) => {
  if (value === "" || value === undefined || value === null) {
    return undefined;
  }

  return value;
}, z.coerce.number().int().min(1).max(5).optional());

// Convert empty email strings to undefined
const optionalEmail = z.preprocess((value) => {
  if (value === "") return undefined;
  return value;
}, z.string().email().optional());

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

  starRating: optionalNumber,

  amenities: amenitiesSchema,

  contactEmail: optionalEmail,

  contactPhone: z.string().trim().optional(),
});

export const updateHotelSchema = createHotelSchema
  .partial()
  .extend({ imagesToKeep: imagesToKeepSchema })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for an update",
  });
