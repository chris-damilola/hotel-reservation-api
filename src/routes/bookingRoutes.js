import express from "express";
import {
  checkRoomAvailability,
  calculateBookingPrice,
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  completeBooking,
  getManagerBookings,
  rejectBooking,
} from "../controllers/bookingController.js";
import { createBookingSchema } from "../validators/bookingValidator.js";
import validate from "../middleware/validateMiddleware.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";

const router = express.Router();

// check room availability
/**
 * @swagger
 * /api/bookings/check-availability:
 *   post:
 *     summary: Check whether a room is available
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - roomId
 *               - checkIn
 *               - checkOut
 *               - guests
 *             properties:
 *               roomId:
 *                 type: string
 *                 format: uuid
 *               checkIn:
 *                 type: string
 *                 format: date-time
 *                 example: "2027-01-10"
 *               checkOut:
 *                 type: string
 *                 format: date-time
 *                 example: "2027-01-15"
 *               guests:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       200:
 *         description: Availability checked successfully
 *       400:
 *         description: Invalid booking details
 *       404:
 *         description: Room not found
 *       409:
 *         description: Room is not available
 */
router.post(
  "/check-availability",
  validate(createBookingSchema),
  checkRoomAvailability,
);

// calculate price
/**
 * @swagger
 * /api/bookings/calculate-price:
 *   post:
 *     summary: Calculate the total price of a booking
 *     tags: [Bookings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - roomId
 *               - checkIn
 *               - checkOut
 *               - guests
 *             properties:
 *               roomId:
 *                 type: string
 *                 format: uuid
 *               checkIn:
 *                 type: string
 *                 format: date-time
 *               checkOut:
 *                 type: string
 *                 format: date-time
 *               guests:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       200:
 *         description: Booking price calculated successfully
 *       400:
 *         description: Invalid booking details
 *       409:
 *         description: Room is not available
 */
router.post(
  "/calculate-price",
  validate(createBookingSchema),
  calculateBookingPrice,
);

// create booking
/**
 * @swagger
 * /api/bookings:
 *   post:
 *     summary: Create a new booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - roomId
 *               - checkIn
 *               - checkOut
 *               - guests
 *             properties:
 *               roomId:
 *                 type: string
 *                 format: uuid
 *               checkIn:
 *                 type: string
 *                 format: date-time
 *               checkOut:
 *                 type: string
 *                 format: date-time
 *               guests:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       201:
 *         description: Booking created successfully
 *       400:
 *         description: Invalid booking details
 *       401:
 *         description: Unauthorized
 *       409:
 *         description: Room is not available
 */
router.post("/", authMiddleware, validate(createBookingSchema), createBooking);

// Get logged-in customer's bookings
/**
 * @swagger
 * /api/bookings/my-bookings:
 *   get:
 *     summary: Get all bookings belonging to the logged-in customer
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bookings retrieved successfully
 *       401:
 *         description: Unauthorized
 */
router.get("/my-bookings", authMiddleware, getMyBookings);

// Get a single booking by ID
/**
 * @swagger
 * /api/bookings/{bookingId}:
 *   get:
 *     summary: Get booking details
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Booking retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: You are not allowed to access this booking
 *       404:
 *         description: Booking not found
 */
router.get("/:bookingId", authMiddleware, getBookingById);

// Cancel a booking
/**
 * @swagger
 * /api/bookings/{bookingId}/cancel:
 *   patch:
 *     summary: Cancel a booking
 *     tags: [Bookings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Booking cancelled successfully
 *       400:
 *         description: Booking cannot be cancelled
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Booking not found
 */
router.patch("/:bookingId/cancel", authMiddleware, cancelBooking);

// Get bookings for manager's hotels
/**
 * @swagger
 * /api/bookings/manager/bookings:
 *   get:
 *     summary: Get bookings for hotels managed by the logged-in manager
 *     tags: [Booking Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, CONFIRMED, CANCELLED, COMPLETED, REJECTED, EXPIRED]
 *     responses:
 *       200:
 *         description: Manager bookings retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Manager or admin access required
 */
router.get(
  "/manager/bookings",
  authMiddleware,
  authorizeRoles("MANAGER", "ADMIN"),
  getManagerBookings,
);

// reject booking
/**
 * @swagger
 * /api/bookings/{bookingId}/reject:
 *   patch:
 *     summary: Reject a pending booking
 *     tags: [Booking Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Booking rejected successfully
 *       400:
 *         description: Booking cannot be rejected
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Manager or admin access required
 *       404:
 *         description: Booking not found
 */
router.patch(
  "/:bookingId/reject",
  authMiddleware,
  authorizeRoles("MANAGER", "ADMIN"),
  rejectBooking,
);

// Complete booking
/**
 * @swagger
 * /api/bookings/{bookingId}/complete:
 *   patch:
 *     summary: Mark a confirmed booking as completed
 *     tags: [Booking Management]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookingId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Booking completed successfully
 *       400:
 *         description: Booking cannot be completed
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Manager or admin access required
 *       404:
 *         description: Booking not found
 */
router.patch(
  "/:bookingId/complete",
  authMiddleware,
  authorizeRoles("MANAGER", "ADMIN"),
  completeBooking,
);

export default router;
