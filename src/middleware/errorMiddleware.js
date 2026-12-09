import { Prisma } from "../../generated/prisma/client.ts";
import multer from "multer";

const errorMiddleware = (err, req, res, next) => {
  console.error("Error:", err);

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal Server Error";

  // Handle Multer file upload errors
  if (err instanceof multer.MulterError) {
    statusCode = 400;

    switch (err.code) {
      case "LIMIT_FILE_SIZE":
        message = "Each image must not exceed 5 MB";
        break;

      case "LIMIT_FILE_COUNT":
        message = "You can upload a maximum of 5 images";
        break;

      case "LIMIT_UNEXPECTED_FILE":
        message =
          "Invalid file field. Use the field name 'images' and upload a maximum of 5 images";
        break;

      default:
        message = "File upload failed. Please check your uploaded files.";
    }
  }

  // Handle Prisma errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        statusCode = 409;
        message = "A record with this information already exists.";
        break;

      case "P2025":
        statusCode = 404;
        message = "Requested record was not found.";
        break;

      case "P2003":
        statusCode = 400;
        message = "This operation violates a database relationship.";
        break;

      default:
        statusCode = 400;
        message = "A database operation failed.";
    }
  }

  // Hide internal errors in production
  if (statusCode >= 500 && process.env.NODE_ENV === "production") {
    message = "Internal Server Error";
  }

  const response = {
    success: false,
    message,
  };

  // Only expose stack traces during development
  if (process.env.NODE_ENV !== "production") {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
};

export default errorMiddleware;
