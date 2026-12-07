import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";
import crypto from "node:crypto";

// Create payment
export const createPayment = async (bookingId, userId, paymentMethod) => {
  if (!["CARD", "BANK_TRANSFER"].includes(paymentMethod)) {
    throw new AppError(
      "Online payment currently supports CARD and BANK_TRANSFER only",
      400,
    );
  }

  if (!process.env.PAYSTACK_SECRET_KEY) {
    throw new AppError("Payment provider is not configured", 500);
  }

  // Lock booking and safely create payment record
  const { booking, payment } = await prisma.$transaction(
    async (tx) => {
      const lockedBookings = await tx.$queryRaw`
        SELECT id
        FROM "Booking"
        WHERE id = ${bookingId}
        FOR UPDATE
      `;

      if (lockedBookings.length === 0) {
        throw new AppError("Booking not found", 404);
      }

      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { user: true },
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

      // Expire pending payments older than 30 minutes
      const expirationTime = new Date(Date.now() - 30 * 60 * 1000);

      await tx.payment.updateMany({
        where: {
          bookingId,
          status: "PENDING",
          createdAt: { lt: expirationTime },
        },
        data: { status: "FAILED" },
      });

      // Check for successful payment
      const successfulPayment = await tx.payment.findFirst({
        where: {
          bookingId,
          status: "SUCCESSFUL",
        },
      });

      if (successfulPayment) {
        throw new AppError("This booking has already been paid for", 400);
      }

      // Check for an existing pending payment
      const pendingPayment = await tx.payment.findFirst({
        where: {
          bookingId,
          status: "PENDING",
        },
      });

      if (pendingPayment) {
        throw new AppError(
          "A payment is already pending for this booking. Please verify the existing payment first.",
          409,
        );
      }

      // Validate payment amount
      const amountInKobo = Number(booking.totalAmount) * 100;

      if (!Number.isSafeInteger(amountInKobo) || amountInKobo <= 0) {
        throw new AppError("Invalid payment amount", 400);
      }

      // Generate unique transaction reference
      const reference = `PAY-${crypto.randomUUID()}`;

      // Create pending payment
      const payment = await tx.payment.create({
        data: {
          amount: booking.totalAmount,
          currency: booking.currency,
          paymentMethod,
          bookingId,
          status: "PENDING",
          transactionReference: reference,
        },
      });

      return { booking, payment };
    },
    {
      maxWait: 5000,
      timeout: 10000,
    },
  );

  const amountInKobo = Number(booking.totalAmount) * 100;

  try {
    // Initialize Paystack transaction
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
          reference: payment.transactionReference,
          callback_url:
            process.env.PAYMENT_CALLBACK_URL || "http://localhost:5173/",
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
    await prisma.payment.updateMany({
      where: {
        id: payment.id,
        status: "PENDING",
      },
      data: {
        status: "FAILED",
      },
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

  // Return consistent response if payment is already successful
  if (payment.status === "SUCCESSFUL") {
    return {
      payment,
      requiresManualRefund: ["CANCELLED", "REJECTED", "EXPIRED"].includes(
        payment.booking.status,
      ),
    };
  }

  if (!["PENDING", "FAILED"].includes(payment.status)) {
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
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(
      payment.transactionReference,
    )}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
      },
    },
  );

  const paystackResult = await response.json();

  if (!response.ok || !paystackResult.status) {
    throw new AppError("Unable to verify payment with Paystack", 502);
  }

  const transaction = paystackResult.data;

  // Confirm transaction reference
  if (transaction.reference !== payment.transactionReference) {
    throw new AppError("Transaction reference does not match", 400);
  }

  // Confirm transaction amount
  const expectedAmount = Number(payment.amount) * 100;

  if (
    !Number.isSafeInteger(expectedAmount) ||
    Number(transaction.amount) !== expectedAmount
  ) {
    throw new AppError("Payment amount does not match", 400);
  }

  // Confirm transaction currency
  if (transaction.currency !== payment.currency) {
    throw new AppError("Payment currency does not match", 400);
  }

  // Handle unsuccessful transactions
  if (["failed", "abandoned"].includes(transaction.status)) {
    await prisma.payment.updateMany({
      where: {
        id: paymentId,
        status: {
          in: ["PENDING", "FAILED"],
        },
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

  // Update payment after successful verification
  const verificationResult = await prisma.$transaction(
    async (tx) => {
      // Lock the booking record first
      const lockedBookings = await tx.$queryRaw`
  SELECT id
  FROM "Booking"
  WHERE id = ${payment.bookingId}
  FOR UPDATE
`;

      if (lockedBookings.length === 0) {
        throw new AppError("Booking not found", 404);
      }

      // Lock the payment record second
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

      if (!currentPayment) {
        throw new AppError("Payment not found", 404);
      }

      // Handle duplicate verification
      if (currentPayment.status === "SUCCESSFUL") {
        const currentBooking = await tx.booking.findUnique({
          where: {
            id: payment.bookingId,
          },
        });

        // Check whether another payment has already succeeded
        const anotherSuccessfulPayment = await tx.payment.findFirst({
          where: {
            bookingId: payment.bookingId,
            status: "SUCCESSFUL",
            id: {
              not: paymentId,
            },
          },
        });

        if (anotherSuccessfulPayment) {
          // Record this payment as successful because Paystack collected the money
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

          const updatedPayment = await tx.payment.findUnique({
            where: {
              id: paymentId,
            },
          });

          return {
            payment: updatedPayment,
            requiresManualRefund: true,
          };
        }

        return {
          payment: currentPayment,
          requiresManualRefund: ["CANCELLED", "REJECTED", "EXPIRED"].includes(
            currentBooking.status,
          ),
        };
      }

      if (!["PENDING", "FAILED"].includes(currentPayment.status)) {
        throw new AppError("This payment can no longer be verified", 400);
      }

      // Get the latest booking status
      const currentBooking = await tx.booking.findUnique({
        where: {
          id: payment.bookingId,
        },
      });

      if (!currentBooking) {
        throw new AppError("Booking not found", 404);
      }

      // Record the successful payment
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

      // Only confirm bookings that are still eligible
      if (["PENDING", "CONFIRMED"].includes(currentBooking.status)) {
        await tx.booking.update({
          where: {
            id: payment.bookingId,
          },
          data: {
            status: "CONFIRMED",
          },
        });
      }

      // Get the updated payment
      const updatedPayment = await tx.payment.findUnique({
        where: {
          id: paymentId,
        },
      });

      // Check whether manual refund processing is required
      const requiresManualRefund = [
        "CANCELLED",
        "REJECTED",
        "EXPIRED",
      ].includes(currentBooking.status);

      return {
        payment: updatedPayment,
        requiresManualRefund,
      };
    },
    {
      maxWait: 5000,
      timeout: 10000,
      isolationLevel: "Serializable",
    },
  );

  // Log payments that require manual refund processing
  if (verificationResult.requiresManualRefund) {
    console.error(
      `MANUAL REFUND REQUIRED: Successful payment ${paymentId} belongs to booking ${verificationResult.payment.bookingId}, which is cancelled, rejected or expired.`,
    );
  }

  return verificationResult;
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
