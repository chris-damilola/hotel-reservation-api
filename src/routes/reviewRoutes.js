import express from "express";
import {
  createReview,
  getHotelReviews,
  getReviewById,
  updateReview,
  deleteReview,
  getHotelRatingStats,
} from "../controllers/reviewController.js";

import authMiddleware from "../middleware/authMiddleware.js";
import validateMiddleware from "../middleware/validateMiddleware.js";

import {
  createReviewSchema,
  updateReviewSchema,
} from "../validators/reviewValidator.js";

const router = express.Router();

// Create a review
/**
 * @swagger
 * /api/reviews:
 *   post:
 *     summary: Create a review for a completed booking
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - bookingId
 *               - rating
 *             properties:
 *               bookingId:
 *                 type: string
 *                 format: uuid
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 5
 *               comment:
 *                 type: string
 *                 example: Excellent hotel with friendly staff.
 *     responses:
 *       201:
 *         description: Review created successfully
 *       400:
 *         description: Booking is not completed or review already exists
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Booking not found
 */
router.post(
  "/",
  authMiddleware,
  validateMiddleware(createReviewSchema),
  createReview,
);

// Get reviews for a hotel
/**
 * @swagger
 * /api/reviews/hotels/{hotelId}:
 *   get:
 *     summary: Get all reviews for a hotel
 *     tags: [Reviews]
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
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
 *     responses:
 *       200:
 *         description: Hotel reviews retrieved successfully
 *       404:
 *         description: Hotel not found
 */
router.get("/hotels/:hotelId", getHotelReviews);

// Get hotel rating statistics
/**
 * @swagger
 * /api/reviews/hotels/{hotelId}/stats:
 *   get:
 *     summary: Get hotel rating statistics
 *     tags: [Reviews]
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Hotel rating statistics retrieved successfully
 *       404:
 *         description: Hotel not found
 */
router.get("/hotels/:hotelId/stats", getHotelRatingStats);

// Get review by ID
/**
 * @swagger
 * /api/reviews/{reviewId}:
 *   get:
 *     summary: Get review details
 *     tags: [Reviews]
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Review retrieved successfully
 *       404:
 *         description: Review not found
 */
router.get("/:reviewId", getReviewById);

// Update review
/**
 * @swagger
 * /api/reviews/{reviewId}:
 *   patch:
 *     summary: Update a review
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 5
 *               comment:
 *                 type: string
 *     responses:
 *       200:
 *         description: Review updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Review not found
 */
router.patch(
  "/:reviewId",
  authMiddleware,
  validateMiddleware(updateReviewSchema),
  updateReview,
);

// Delete review
/**
 * @swagger
 * /api/reviews/{reviewId}:
 *   delete:
 *     summary: Delete a review
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Review deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Review not found
 */
router.delete("/:reviewId", authMiddleware, deleteReview);

export default router;
