import { z } from "zod";

export const imagesToKeepSchema = z.preprocess(
  (value) => {
    if (typeof value !== "string") return value;

    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  },
  z.array(z.string().trim().min(1)).max(5).optional(),
);
