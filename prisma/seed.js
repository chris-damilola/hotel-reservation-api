import "dotenv/config";
import bcrypt from "bcryptjs";
import prisma from "../src/config/database.js";

const createAdmin = async () => {
  const firstName = process.env.ADMIN_FIRST_NAME;
  const lastName = process.env.ADMIN_LAST_NAME;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const phone = process.env.ADMIN_PHONE;

  if (password.length < 8) {
    throw new Error("Admin password must contain at least 8 characters");
  }

  // Check that required environment variables exist
  if (!firstName || !lastName || !email || !password) {
    throw new Error("Missing admin credentials in .env file");
  }

  // Check whether the email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    if (existingUser.role === "ADMIN") {
      console.log("Admin account already exists.");
      return;
    }

    throw new Error(
      "This email already belongs to a non-admin user. Use a different ADMIN_EMAIL.",
    );
  }

  // Hash the admin password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create the administrator
  const admin = await prisma.user.create({
    data: {
      firstName,
      lastName,
      email,
      passwordHash,
      phone: phone || null,
      role: "ADMIN",
    },
  });

  console.log("Admin account created successfully!");
  console.log("Admin email:", admin.email);
};

try {
  await createAdmin();
} catch (error) {
  console.error("Admin creation failed:", error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
