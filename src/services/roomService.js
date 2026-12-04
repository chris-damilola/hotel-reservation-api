import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";

// CREATE ROOM
export const createRoom = async (roomData, hotelId, user) => {
  // check whether  the hotel exists
  const hotel = await prisma.hotel.findUnique({
    where: {
      id: hotelId,
    },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  // check hotel ownershipt
  if (user.role === "MANAGER" && hotel.managerId !== user.id) {
    throw new AppError(
      "You are not authorized to add rooms to this hotel",
      403,
    );
  }

  // check whether the room number already exists
  const existingRoom = await prisma.room.findUnique({
    where: {
      hotelId_roomNumber: {
        hotelId,
        roomNumber: roomData.roomNumber,
      },
    },
  });

  if (existingRoom) {
    throw new AppError("This room number already exists in this hotel", 409);
  }

  // create room
  const room = await prisma.room.create({
    data: {
      ...roomData,
      hotelId,
    },
  });

  return room;
};

// GET ALL ROOMS IN A HOTEL
export const getHotelRooms = async (hotelId, filters) => {
  const {
    roomType,
    status,
    minPrice,
    maxPrice,
    page = 1,
    limit = 10,
  } = filters;

  // check whether hotel exists
  const hotel = await prisma.hotel.findUnique({
    where: { id: hotelId },
    select: { id: true },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  const skip = (page - 1) * limit;

  // Build filters
  const where = {
    hotelId,

    ...(roomType && {
      roomType: {
        equals: roomType,
      },
    }),

    ...(status && { status }),

    ...((minPrice !== undefined || maxPrice !== undefined) && {
      pricePerNight: {
        ...(minPrice !== undefined && { gte: minPrice }),
        ...(maxPrice !== undefined && { lte: maxPrice }),
      },
    }),
  };

  const [rooms, totalRooms] = await prisma.$transaction([
    prisma.room.findMany({
      where,
      skip,
      take: limit,
      orderBy: {
        createdAt: "desc",
      },
    }),

    prisma.room.count({ where }),
  ]);

  return {
    rooms,
    totalRooms,
    totalPages: Math.ceil(totalRooms / limit),
    currentPage: page,
  };
};

// GET SINGLE ROOM
export const getSingleRoom = async (roomId, hotelId) => {
  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      hotelId,
    },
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
  });

  return room;
};

// UPDATE A ROOM
export const updateRoom = async (roomId, hotelId, roomData, user) => {
  // Check if the hotel exists
  const hotel = await prisma.hotel.findUnique({
    where: { id: hotelId },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  // Check manager ownership
  if (user.role !== "ADMIN" && hotel.managerId !== user.id) {
    throw new AppError(
      "You are not authorized to manage rooms in this hotel",
      403,
    );
  }

  // Check if the room exists in this hotel
  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      hotelId,
    },
  });

  if (!room) {
    throw new AppError("Room not found", 404);
  }

  // Update the room
  return await prisma.room.update({
    where: { id: roomId },
    data: roomData,
  });
};

// DELETE A ROOM
export const deleteRoom = async (roomId, hotelId, user) => {
  // Check if the hotel exists
  const hotel = await prisma.hotel.findUnique({
    where: { id: hotelId },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  // Check manager ownership
  if (user.role !== "ADMIN" && hotel.managerId !== user.id) {
    throw new AppError(
      "You are not authorized to manage rooms in this hotel",
      403,
    );
  }

  // Check if the room exists in this hotel
  const room = await prisma.room.findFirst({
    where: {
      id: roomId,
      hotelId,
    },
  });

  if (!room) {
    throw new AppError("Room not found", 404);
  }

  // Check whether the room has bookings
  const bookingCount = await prisma.booking.count({
    where: {
      roomId,
    },
  });

  if (bookingCount > 0) {
    throw new AppError(
      "This room cannot be deleted because it has existing bookings",
      409,
    );
  }

  await prisma.room.delete({
    where: { id: roomId },
  });

  return { message: "Room deleted successfully" };
};
