import express from "express";
import {
  createRoom,
  getHotelRooms,
  getSingleRoom,
  updateRoom,
  deleteRoom,
} from "../controllers/roomController.js";
import authMiddleware from "../middleware/authMiddleware.js";
import authorizeRoles from "../middleware/authorizeRoles.js";
import { uploadImages } from "../middleware/uploadMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import {
  createRoomSchema,
  updateRoomSchema,
} from "../validators/roomValidator.js";

const router = express.Router();

// create hotel room
/**
 * @swagger
 * /api/hotels/{hotelId}/rooms:
 *   post:
 *     summary: Create a room in a hotel
 *     tags: [Rooms]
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
 *             required:
 *               - roomNumber
 *               - roomType
 *               - pricePerNight
 *               - capacity
 *             properties:
 *               roomNumber:
 *                 type: string
 *                 example: "101"
 *               roomType:
 *                 type: string
 *                 example: Deluxe
 *               description:
 *                 type: string
 *                 example: Spacious room with a city view
 *               pricePerNight:
 *                 type: number
 *                 example: 75000
 *               capacity:
 *                 type: integer
 *                 example: 2
 *               status:
 *                 type: string
 *                 enum: [AVAILABLE, MAINTENANCE, INACTIVE]
 *                 example: AVAILABLE
 *               amenities:
 *                 type: array
 *                 items:
 *                   type: string
 *               imagesToKeep:
 *                 type: array
 *                 description: Existing image URLs to retain. Omit to keep all current images or pass an empty array to remove all.
 *                 items:
 *                   type: string
 *                 example: [WiFi, Air Conditioning, TV]
 *     responses:
 *       201:
 *         description: Room created successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Manager or admin access required
 *       404:
 *         description: Hotel not found
 */
router.post(
  "/:hotelId/rooms",
  authMiddleware,
  authorizeRoles("ADMIN", "MANAGER"),
  uploadImages,
  validate(createRoomSchema),
  createRoom,
);

// Get all rooms in hotel
/**
 * @swagger
 * /api/hotels/{hotelId}/rooms:
 *   get:
 *     summary: Get all rooms belonging to a hotel
 *     tags: [Rooms]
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
 *         description: Rooms retrieved successfully
 *       404:
 *         description: Hotel not found
 */
router.get("/:hotelId/rooms", getHotelRooms);

// Get single hotel room
/**
 * @swagger
 * /api/hotels/{hotelId}/rooms/{roomId}:
 *   get:
 *     summary: Get room details by ID
 *     tags: [Rooms]
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: roomId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Room retrieved successfully
 *       404:
 *         description: Room not found
 */
router.get("/:hotelId/rooms/:roomId", getSingleRoom);

// Update room
/**
 * @swagger
 * /api/hotels/{hotelId}/rooms/{roomId}:
 *   patch:
 *     summary: Update room details
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: roomId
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
 *               roomNumber:
 *                 type: string
 *               roomType:
 *                 type: string
 *               description:
 *                 type: string
 *               pricePerNight:
 *                 type: number
 *               capacity:
 *                 type: integer
 *               status:
 *                 type: string
 *                 enum: [AVAILABLE, MAINTENANCE, INACTIVE]
 *               amenities:
 *                 type: array
 *                 items:
 *                   type: string
 *     responses:
 *       200:
 *         description: Room updated successfully
 *       400:
 *         description: Validation error
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to manage this room
 *       404:
 *         description: Room not found
 */
router.patch(
  "/:hotelId/rooms/:roomId",
  authMiddleware,
  authorizeRoles("ADMIN", "MANAGER"),
  uploadImages,
  validate(updateRoomSchema),
  updateRoom,
);

//delete room
/**
 * @swagger
 * /api/hotels/{hotelId}/rooms/{roomId}:
 *   delete:
 *     summary: Delete a room
 *     tags: [Rooms]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: hotelId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: path
 *         name: roomId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Room deleted successfully
 *       400:
 *         description: Room cannot be deleted because it has bookings
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to manage this room
 *       404:
 *         description: Room not found
 */
router.delete(
  "/:hotelId/rooms/:roomId",
  authMiddleware,
  authorizeRoles("ADMIN", "MANAGER"),
  deleteRoom,
);

export default router;
