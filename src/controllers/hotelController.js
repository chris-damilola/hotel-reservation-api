import {
  createHotel as createHotelService,
  getAllHotels as getAllHotelsService,
  getSingleHotel as getSingleHotelService,
  updateHotel as updateHotelService,
  deleteHotel as deleteHotelService,
} from "../services/hotelService.js";
import AppError from "../utils/AppError.js";

// CREATE HOTEL
export const createHotel = async (req, res) => {
  const hotel = await createHotelService(
    req.body,
    req.user.id,
    req.files || [],
  );

  return res.status(201).json({
    success: true,
    message: "Hotel created successfully",
    data: {
      hotel,
    },
  });
};

// GET ALL HOTELS
export const getAllHotels = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const result = await getAllHotelsService({
    city: req.query.city,
    search: req.query.search,
    page,
    limit,
  });

  return res.status(200).json({
    success: true,
    message: "Hotels retrieved successfully",
    data: result,
  });
};

// GET SINGLE HOTEL
export const getSingleHotel = async (req, res) => {
  const hotel = await getSingleHotelService(req.params.id);

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  return res.status(200).json({
    success: true,
    message: "Hotel retrieved successfully",
    data: {
      hotel,
    },
  });
};

// UPDATE HOTEL
export const updateHotel = async (req, res) => {
  const hotel = await updateHotelService(
    req.params.id,
    req.body,
    req.user,
    req.files || [],
  );

  return res.status(200).json({
    success: true,
    message: "Hotel updated successfully",
    data: {
      hotel,
    },
  });
};

// DELETE HOTEL
export const deleteHotel = async (req, res) => {
  await deleteHotelService(req.params.id, req.user);

  return res.status(200).json({
    success: true,
    message: "Hotel deleted successfully",
  });
};
