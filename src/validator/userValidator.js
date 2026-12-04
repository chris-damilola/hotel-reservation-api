import { z } from "zod";

// update profile
export const updateProfileSchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(2, "First name must contain at least 2 characters")
      .optional(),

    lastName: z
      .string()
      .trim()
      .min(2, "Last name must contain at least 2 characters")
      .optional(),

    phone: z.string().trim().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

// change password
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),

    newPassword: z
      .string()
      .min(8, "New password must contain at least 8 characters"),

    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from current password",
    path: ["newPassword"],
  });

// update role by admin
export const updateUserRoleSchema = z.object({
  role: z.enum(["CUSTOMER", "MANAGER", "ADMIN"], {
    error: "Please provide a valid user role",
  }),
});
