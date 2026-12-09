import {
  createRoom as createRoomService,
  getHotelRooms as getHotelRoomsService,
  getSingleRoom as getSingleRoomService,
  updateRoom as updateRoomService,
  deleteRoom as deleteRoomService,
} from "../services/roomService.js";

// CREATE HOTEL ROOM
export const createRoom = async (req, res) => {
  const room = await createRoomService(
    req.body,
    req.params.hotelId,
    req.user,
    req.files || [],
  );

  return res.status(201).json({
    success: true,
    message: "Room created successfully",
    data: {
      room,
    },
  });
};

// GET ALL HOTEL ROOMS
export const getHotelRooms = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const minPrice =
    req.query.minPrice !== undefined ? Number(req.query.minPrice) : undefined;

  const maxPrice =
    req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : undefined;

  if (
    (minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
    (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0))
  ) {
    throw new AppError("Invalid price filter", 400);
  }

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new AppError("Minimum price cannot exceed maximum price", 400);
  }

  const status = req.query.status?.toUpperCase();

  if (status && !["AVAILABLE", "MAINTENANCE", "INACTIVE"].includes(status)) {
    throw new AppError("Invalid room status", 400);
  }

  const result = await getHotelRoomsService(req.params.hotelId, {
    roomType: req.query.roomType,
    status,
    minPrice,
    maxPrice,
    page,
    limit,
  });

  return res.status(200).json({
    success: true,
    message: "Hotel rooms retrived successfully",
    data: result,
  });
};

// GET SINGLE ROOM
export const getSingleRoom = async (req, res) => {
  const room = await getSingleRoomService(
    req.params.roomId,
    req.params.hotelId,
  );

  if (!room) {
    throw new AppError("Room not found", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Room retrieved successfully",
    data: {
      room,
    },
  });
};

// UPDATE A ROOM
export const updateRoom = async (req, res) => {
  const room = await updateRoomService(
    req.params.roomId,
    req.params.hotelId,
    req.body,
    req.user,
    req.files || [],
  );

  return res.status(200).json({
    success: true,
    message: "Room updated successfully",
    data: room,
  });
};

// DELETE A ROOM
export const deleteRoom = async (req, res) => {
  const room = await deleteRoomService(
    req.params.roomId,
    req.params.hotelId,
    req.user,
  );

  res.status(200).json({
    success: true,
    message: "Room deleted successfully",
  });
};
