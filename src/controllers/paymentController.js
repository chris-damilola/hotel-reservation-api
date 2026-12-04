import {
  createPayment as createPaymentService,
  getPaymentById as getPaymentByIdService,
  verifyPayment as verifyPaymentService,
  getMyPayments as getMyPaymentsService,
} from "../services/paymentService.js";
import crypto from "node:crypto";
import prisma from "../config/database.js";

// create payment
export const createPayment = async (req, res) => {
  const { bookingId, paymentMethod } = req.body;

  const result = await createPaymentService(
    bookingId,
    req.user.id,
    paymentMethod,
  );

  return res.status(201).json({
    success: true,
    message: "Payment initialized successfully",
    data: {
      payment: result.payment,
      authorizationUrl: result.authorizationUrl,
      accessCode: result.accessCode,
      reference: result.reference,
    },
  });
};

// get payment details
export const getPaymentById = async (req, res) => {
  const { paymentId } = req.params;

  const payment = await getPaymentByIdService(
    paymentId,
    req.user.id,
    req.user.role,
  );

  return res.status(200).json({
    success: true,
    message: "Payment retrieved successfully",
    data: {
      payment,
    },
  });
};

// Verify payment
export const verifyPayment = async (req, res) => {
  const { paymentId } = req.params;

  const result = await verifyPaymentService(paymentId, req.user.id);

  return res.status(200).json({
    success: true,
    message: result.requiresManualRefund
      ? "Payment successful, but the associated booking requires manual refund processing."
      : "Payment verified successfully",
    data: {
      payment: result.payment,
      requiresManualRefund: result.requiresManualRefund,
    },
  });
};

// Paystack webhook
export const paystackWebhookController = async (req, res) => {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const signature = req.headers["x-paystack-signature"];

    // Validate webhook request
    if (!secret || !signature || !Buffer.isBuffer(req.body)) {
      return res.sendStatus(401);
    }

    // Generate expected signature
    const hash = crypto.createHmac("sha512", secret).update(req.body).digest();

    // Convert received signature to Buffer
    if (typeof signature !== "string" || !/^[a-f0-9]{128}$/i.test(signature)) {
      return res.sendStatus(401);
    }

    const receivedSignature = Buffer.from(signature, "hex");

    // Compare signatures securely
    if (
      receivedSignature.length !== hash.length ||
      !crypto.timingSafeEqual(hash, receivedSignature)
    ) {
      return res.sendStatus(401);
    }

    // Parse webhook event
    let event;

    try {
      event = JSON.parse(req.body.toString());
    } catch {
      return res.sendStatus(400);
    }

    // Validate event structure
    if (
      !event ||
      typeof event.event !== "string" ||
      !event.data ||
      typeof event.data.reference !== "string"
    ) {
      return res.sendStatus(400);
    }

    const reference = event.data.reference;

    // Handle failed payments
    if (event.event === "charge.failed") {
      await prisma.$transaction(async (tx) => {
        const lockedPayments = await tx.$queryRaw`
          SELECT id
          FROM "Payment"
          WHERE "transactionReference" = ${reference}
          FOR UPDATE
        `;

        if (lockedPayments.length === 0) {
          return;
        }

        await tx.payment.updateMany({
          where: {
            transactionReference: reference,
            status: "PENDING",
          },
          data: {
            status: "FAILED",
          },
        });
      });

      return res.sendStatus(200);
    }

    // Ignore events we don't handle
    if (event.event !== "charge.success") {
      return res.sendStatus(200);
    }

    // Find payment using transaction reference
    const payment = await prisma.payment.findUnique({
      where: {
        transactionReference: reference,
      },
      include: {
        booking: true,
      },
    });

    if (!payment) {
      console.error("Payment not found for Paystack reference:", reference);

      // Acknowledge unknown references to prevent unnecessary retries
      return res.sendStatus(200);
    }

    // Verify transaction directly with Paystack
    const verificationResult = await verifyPaymentService(
      payment.id,
      payment.booking.userId,
    );

    // Log payments requiring manual refund
    if (verificationResult.requiresManualRefund) {
      console.error(
        `MANUAL REFUND REQUIRED: Payment ${payment.id}, Booking ${payment.bookingId}`,
      );
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error("Paystack webhook error:", error);

    // Paystack can retry failed webhook deliveries
    return res.sendStatus(500);
  }
};

// Get my payment history
export const getMyPayments = async (req, res) => {
  const payments = await getMyPaymentsService(req.user.id);

  return res.status(200).json({
    success: true,
    message: "Payment history retrieved successfully",
    results: payments.length,
    data: {
      payments,
    },
  });
};
