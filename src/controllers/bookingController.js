import {
  checkRoomAvailability as checkRoomAvailabilityService,
  calculateBookingPrice as calculateBookingPriceService,
  createBooking as createBookingService,
  getMyBookings as getMyBookingsService,
  getBookingById as getBookingByIdService,
  cancelBooking as cancelBookingService,
  completeBooking as completeBookingService,
  getManagerBookings as getManagerBookingsService,
  rejectBooking as rejectBookingService,
} from "../services/bookingService.js";
import AppError from "../utils/AppError.js";

// check room availability
export const checkRoomAvailability = async (req, res) => {
  const result = await checkRoomAvailabilityService({
    roomId: req.body.roomId,
    checkIn: req.body.checkIn,
    checkOut: req.body.checkOut,
    guests: req.body.guests,
  });

  res.status(200).json({
    success: true,
    message: "Room is available for the selected dates",
    date: result,
  });
};

export const calculateBookingPrice = async (req, res) => {
  const result = await calculateBookingPriceService({
    roomId: req.body.roomId,
    checkIn: req.body.checkIn,
    checkOut: req.body.checkOut,
    guests: req.body.guests,
  });

  res.status(200).json({
    success: true,
    message: "Booking price calculated successfully",
    data: result,
  });
};

// Create a booking
export const createBooking = async (req, res) => {
  const booking = await createBookingService(req.body, req.user.id);

  res.status(201).json({
    success: true,
    message: "Booking created successfully",
    data: booking,
  });
};

// Get logged-in customer's bookings
export const getMyBookings = async (req, res) => {
  console.log("Logged-in user ID:", req.user.id);
  const bookings = await getMyBookingsService(req.user.id);
  console.log("Bookings found:", bookings.length);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    results: bookings.length,
    data: bookings,
  });
};

// Get a single booking by ID
export const getBookingById = async (req, res) => {
  const booking = await getBookingByIdService(
    req.params.bookingId,
    req.user.id,
    req.user.role,
  );

  res.status(200).json({
    success: true,
    message: "Booking retrieved successfully",
    data: booking,
  });
};

// Cancel a booking
export const cancelBooking = async (req, res) => {
  const booking = await cancelBookingService(
    req.params.bookingId,
    req.user.id,
    req.user.role,
  );

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

// Complete booking
export const completeBooking = async (req, res) => {
  const { bookingId } = req.params;

  const booking = await completeBookingService(
    bookingId,
    req.user.id,
    req.user.role,
  );

  return res.status(200).json({
    success: true,
    message: "Booking completed successfully",
    data: {
      booking,
    },
  });
};

// Get manager bookings
export const getManagerBookings = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);

  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const allowedStatuses = [
    "PENDING",
    "CONFIRMED",
    "CANCELLED",
    "COMPLETED",
    "REJECTED",
    "EXPIRED",
  ];

  const status = req.query.status?.toUpperCase();

  if (status && !allowedStatuses.includes(status)) {
    throw new AppError("Invalid booking status", 400);
  }

  const result = await getManagerBookingsService(
    req.user.id,
    req.user.role,
    page,
    limit,
    status,
  );

  return res.status(200).json({
    success: true,
    message: "Manager bookings retrieved successfully",
    data: result,
  });
};

export const rejectBooking = async (req, res) => {
  const { bookingId } = req.params;

  const booking = await rejectBookingService(
    bookingId,
    req.user.id,
    req.user.role,
  );

  return res.status(200).json({
    success: true,
    message: "Booking rejected successfully",
    data: { booking },
  });
};
