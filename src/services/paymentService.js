import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";
import crypto from "node:crypto";

export const createPayment = async (bookingId, userId, paymentMethod) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      user: true,
      payments: true,
    },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (booking.userId !== userId) {
    throw new AppError("Unauthorized payment request", 403);
  }

  if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
    throw new AppError("Payment cannot be made for this booking", 400);
  }

  // Prevent duplicate successful payments
  if (booking.payments.some((p) => p.status === "SUCCESSFUL")) {
    throw new AppError("This booking has already been paid for", 400);
  }

  // Expire pending payments older than 30 minutes
  const expirationTime = new Date(Date.now() - 30 * 60 * 1000);

  await prisma.payment.updateMany({
    where: {
      bookingId,
      status: "PENDING",
      createdAt: {
        lt: expirationTime,
      },
    },
    data: {
      status: "FAILED",
    },
  });

  // Check whether a pending payment already exists
  const pendingPayment = booking.payments.find(
    (payment) => payment.status === "PENDING",
  );

  if (pendingPayment) {
    throw new AppError(
      "A payment is already pending for this booking. Please verify the existing payment first.",
      409,
    );
  }

  if (!["CARD", "BANK_TRANSFER"].includes(paymentMethod)) {
    throw new AppError(
      "Online payment currently supports CARD and BANK_TRANSFER only",
      400,
    );
  }

  if (!process.env.PAYSTACK_SECRET_KEY) {
    throw new AppError("Payment provider is not configured", 500);
  }

  // Convert naira to kobo
  const amountInKobo = Number(booking.totalAmount) * 100;

  if (!Number.isSafeInteger(amountInKobo) || amountInKobo <= 0) {
    throw new AppError("Invalid payment amount", 400);
  }

  // Generate a unique transaction reference
  const reference = `PAY-${crypto.randomUUID()}`;

  // Create pending payment record
  const payment = await prisma.payment.create({
    data: {
      amount: booking.totalAmount,
      currency: booking.currency,
      paymentMethod,
      bookingId,
      status: "PENDING",
      transactionReference: reference,
    },
  });

  try {
    // Initialize transaction with Paystack
    const response = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: booking.user.email,
          amount: amountInKobo,
          currency: booking.currency,
          reference,
          channels:
            paymentMethod === "CARD" ? ["card"] : ["bank", "bank_transfer"],
        }),
      },
    );

    const result = await response.json();

    if (!response.ok || !result.status) {
      throw new Error(result.message || "Paystack initialization failed");
    }

    return {
      payment,
      authorizationUrl: result.data.authorization_url,
      accessCode: result.data.access_code,
      reference: result.data.reference,
    };
  } catch (error) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });

    console.error("Paystack initialization error:", error.message);

    throw new AppError("Unable to initialize payment. Please try again.", 502);
  }
};

// Get payment details
export const getPaymentById = async (paymentId, userId, userRole) => {
  const payment = await prisma.payment.findUnique({
    where: {
      id: paymentId,
    },
    include: {
      booking: {
        include: {
          room: {
            include: {
              hotel: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                  country: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!payment) {
    throw new AppError("Payment not found", 404);
  }

  // Customers can only view their own payments
  if (userRole === "CUSTOMER" && payment.booking.userId !== userId) {
    throw new AppError("You are not authorized to view this payment", 403);
  }

  return payment;
};

// Verify payment
export const verifyPayment = async (paymentId, userId) => {
  // Find the payment
  const payment = await prisma.payment.findUnique({
    where: {
      id: paymentId,
    },
    include: {
      booking: true,
    },
  });

  if (!payment) {
    throw new AppError("Payment not found", 404);
  }

  // Check payment ownership
  if (payment.booking.userId !== userId) {
    throw new AppError("You are not authorized to verify this payment", 403);
  }

  if (payment.status === "SUCCESSFUL") {
    return payment;
  }

  if (payment.status !== "PENDING" && payment.status !== "FAILED") {
    throw new AppError("This payment cannot be verified", 400);
  }

  if (!payment.transactionReference) {
    throw new AppError("Payment transaction reference not found", 400);
  }

  if (!process.env.PAYSTACK_SECRET_KEY) {
    throw new AppError("Payment provider is not configured", 500);
  }

  // Ask Paystack to verify the transaction
  const response = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(payment.transactionReference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
    },
  );

  const result = await response.json();

  if (!response.ok || !result.status) {
    throw new AppError("Unable to verify payment with Paystack", 502);
  }

  const transaction = result.data;
  // Confirm transaction reference
  if (transaction.reference !== payment.transactionReference) {
    throw new AppError("Transaction reference does not match", 400);
  }

  // Confirm transaction amount
  if (Number(transaction.amount) !== Number(payment.amount) * 100) {
    throw new AppError("Transaction amount does not match", 400);
  }

  // Confirm transaction currency
  if (transaction.currency !== payment.currency) {
    throw new AppError("Transaction currency does not match", 400);
  }

  // Confirm transaction reference
  if (transaction.reference !== payment.transactionReference) {
    throw new AppError("Transaction reference mismatch", 400);
  }

  // Handle unsuccessful transactions
  if (["failed", "abandoned"].includes(transaction.status)) {
    await prisma.payment.update({
      where: {
        id: paymentId,
      },
      data: {
        status: "FAILED",
      },
    });

    throw new AppError(
      transaction.status === "abandoned"
        ? "Payment was abandoned"
        : "Payment failed",
      400,
    );
  }

  // Confirm successful transaction
  if (transaction.status !== "success") {
    throw new AppError("Payment has not been completed successfully", 400);
  }

  // Confirm transaction amount
  const expectedAmount = Number(payment.amount) * 100;

  if (transaction.amount !== expectedAmount) {
    throw new AppError("Payment amount mismatch", 400);
  }

  // Confirm currency
  if (transaction.currency !== payment.currency) {
    throw new AppError("Payment currency mismatch", 400);
  }

  // Update payment after successful verification
  const updatedPayment = await prisma.$transaction(
    async (tx) => {
      // Lock the payment record
      const lockedPayments = await tx.$queryRaw`
      SELECT id
      FROM "Payment"
      WHERE id = ${paymentId}
      FOR UPDATE
    `;

      if (lockedPayments.length === 0) {
        throw new AppError("Payment not found", 404);
      }

      // Get the latest payment status
      const currentPayment = await tx.payment.findUnique({
        where: {
          id: paymentId,
        },
      });

      // Another request may already have completed payment
      if (currentPayment.status === "SUCCESSFUL") {
        return currentPayment;
      }

      if (
        currentPayment.status !== "PENDING" &&
        currentPayment.status !== "FAILED"
      ) {
        throw new AppError("This payment can no longer be verified", 400);
      }

      // Update payment conditionally
      const paymentUpdate = await tx.payment.updateMany({
        where: {
          id: paymentId,
          status: currentPayment.status,
        },
        data: {
          status: "SUCCESSFUL",
          paidAt: new Date(),
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new AppError(
          "Payment could not be updated. Please try again.",
          409,
        );
      }

      // Confirm the booking
      await tx.booking.update({
        where: {
          id: payment.bookingId,
        },
        data: {
          status: "CONFIRMED",
        },
      });

      // Return updated payment
      return tx.payment.findUnique({
        where: {
          id: paymentId,
        },
      });
    },
    {
      maxWait: 5000,
      timeout: 10000,
      isolationLevel: "Serializable",
    },
  );

  return updatedPayment;
};

// Get all payments belonging to a customer
export const getMyPayments = async (userId) => {
  const payments = await prisma.payment.findMany({
    where: {
      booking: {
        userId,
      },
    },
    include: {
      booking: {
        include: {
          room: {
            include: {
              hotel: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return payments;
};
