import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";

// Create Hotel
export const createHotel = async (hotelData, managerId) => {
  const hotel = await prisma.hotel.create({
    data: {
      ...hotelData,
      managerId,
    },
  });

  return hotel;
};

// GET ALL HOTELS
export const getAllHotels = async (filters) => {
  const { city, search, page = 1, limit = 10 } = filters;

  const skip = (page - 1) * limit;

  const where = {
    ...(city && {
      city: {
        contains: city,
        mode: "insensitive",
      },
    }),

    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive",
          },
        },
        {
          description: {
            contains: search,
            mode: "insensitive",
          },
        },
      ],
    }),
  };

  const [hotels, totalHotels] = await prisma.$transaction([
    prisma.hotel.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.hotel.count({ where }),
  ]);

  return {
    hotels,
    totalHotels,
    totalPages: Math.ceil(totalHotels / limit),
    currentPage: page,
  };
};

// GET SINGLE HOTEL

export const getSingleHotel = async (hotelId) => {
  const hotel = await prisma.hotel.findUnique({
    where: {
      id: hotelId,
    },
    include: {
      rooms: true,
    },
  });

  return hotel;
};

// UPDATE HOTEL
export const updateHotel = async (hotelId, hotelData, user) => {
  // find hotel
  const existingHotel = await prisma.hotel.findUnique({
    where: {
      id: hotelId,
    },
  });

  if (!existingHotel) {
    throw new AppError("Hotel not found", 404);
  }

  // check ownership
  if (user.role === "MANAGER" && existingHotel.managerId !== user.id) {
    throw new AppError("You are not authorized to update this hotel", 403);
  }

  // Update the hotel
  const updatedHotel = await prisma.hotel.update({
    where: {
      id: hotelId,
    },
    data: hotelData,
  });

  return updatedHotel;
};

// DELETE HOTEL
export const deleteHotel = async (hotelId, user) => {
  // find hotel
  const existingHotel = await prisma.hotel.findUnique({
    where: {
      id: hotelId,
    },
  });

  if (!existingHotel) {
    throw new AppError("Hotel not found", 404);
  }

  // check ownership
  if (user.role === "MANAGER" && existingHotel.managerId !== user.id) {
    throw new AppError("You are not authorized to delete this hotel", 403);
  }

  // Check whether the hotel has existing bookings
  const existingBookings = await prisma.booking.count({
    where: {
      room: {
        hotelId: hotelId,
      },
    },
  });

  if (existingBookings > 0) {
    throw new AppError(
      "This hotel cannot be deleted because it has existing bookings",
      409,
    );
  }

  // Delete the hotel
  await prisma.hotel.delete({
    where: {
      id: hotelId,
    },
  });

  return true;
};
