import express from "express";
import {
  createHotel,
  getAllHotels,
  getSingleHotel,
  updateHotel,
  deleteHotel,
} from "../controllers/hotelController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import validate from "../middleware/validateMiddleware.js";
import { uploadImages } from "../middleware/uploadMiddleware.js";
import {
  createHotelSchema,
  updateHotelSchema,
} from "../validators/hotelValidator.js";

const router = express.Router();

// create hotel
/**
 * @swagger
 * /api/hotels:
 *   post:
 *     summary: Create a new hotel
 *     tags: [Hotels]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - description
 *               - address
 *               - city
 *               - country
 *             properties:
 *               name:
 *                 type: string
 *                 example: Grand Palace Hotel
 *               description:
 *                 type: string
 *                 example: A luxury hotel with modern facilities
 *               address:
 *                 type: string
 *                 example: 12 Allen Avenue
 *               city:
 *                 type: string
 *                 example: Lagos
 *               country:
 *                 type: string
 *                 example: Nigeria
 *               amenities:
 *                 type: array
 *                 items:
 *                   type: string
 *               imagesToKeep:
 *                 type: array
 *                 description: Existing image URLs to retain. Omit to keep all current images or pass an empty array to remove all.
 *                 items:
 *                   type: string
 *                 example: [WiFi, Swimming Pool, Restaurant]
 *     responses:
 *       201:
 *         description: Hotel created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Manager or admin access required
 */
router.post(
  "/",
  authMiddleware,
  authorizeRoles("MANAGER", "ADMIN"),
  uploadImages,
  validate(createHotelSchema),
  createHotel,
);

// Get all Hotels
/**
 * @swagger
 * /api/hotels:
 *   get:
 *     summary: Get all hotels
 *     tags: [Hotels]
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
 *         name: search
 *         schema:
 *           type: string
 *         description: Search hotels by name or location
 *       - in: query
 *         name: city
 *         schema:
 *           type: string
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Hotels retrieved successfully
 */
router.get("/", getAllHotels);

// Get single Hotel
/**
 * @swagger
 * /api/hotels/{hotelId}:
 *   get:
 *     summary: Get hotel details
 *     tags: [Hotels]
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Hotel retrieved successfully
 *       404:
 *         description: Hotel not found
 */
router.get("/:id", getSingleHotel);

// Update Hotel
/**
 * @swagger
 * /api/hotels/{hotelId}:
 *   patch:
 *     summary: Update hotel details
 *     tags: [Hotels]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: hotelId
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
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               address:
 *                 type: string
 *               city:
 *                 type: string
 *               country:
 *                 type: string
 *               amenities:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Hotel updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to manage this hotel
 *       404:
 *         description: Hotel not found
 */
router.patch(
  "/:id",
  authMiddleware,
  authorizeRoles("ADMIN", "MANAGER"),
  uploadImages,
  validate(updateHotelSchema),
  updateHotel,
);

// delete hotel
/**
 * @swagger
 * /api/hotels/{hotelId}:
 *   delete:
 *     summary: Delete a hotel
 *     tags: [Hotels]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Hotel deleted successfully
 *       400:
 *         description: Hotel cannot be deleted because it has bookings
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to manage this hotel
 *       404:
 *         description: Hotel not found
 */
router.delete(
  "/:id",
  authMiddleware,
  authorizeRoles("ADMIN", "MANAGER"),
  deleteHotel,
);

export default router;
