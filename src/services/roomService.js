import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";
import cloudinary from "../config/cloudinary.js";
import { uploadMultipleToCloudinary } from "../utils/cloudinaryUpload.js";
import { reconcileImages, removeCloudinaryImages } from "../utils/cloudinaryImages.js";

// CREATE ROOM
export const createRoom = async (roomData, hotelId, user, files = []) => {
  // Check whether the hotel exists
  const hotel = await prisma.hotel.findUnique({
    where: {
      id: hotelId,
    },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  // Check hotel ownership
  if (user.role === "MANAGER" && hotel.managerId !== user.id) {
    throw new AppError(
      "You are not authorized to add rooms to this hotel",
      403,
    );
  }

  // Check whether the room number already exists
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

  // Upload room images to Cloudinary
  const uploadedImages = await uploadMultipleToCloudinary(files, "rooms");

  try {
    // Create room
    const room = await prisma.room.create({
      data: {
        ...roomData,
        images: uploadedImages.map((image) => image.url),
        imagePublicIds: uploadedImages.map((image) => image.publicId),
        hotelId,
      },
    });

    return room;
  } catch (error) {
    // Clean up uploaded images if database creation fails
    await Promise.allSettled(
      uploadedImages.map((image) =>
        cloudinary.uploader.destroy(image.publicId),
      ),
    );

    throw error;
  }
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
export const updateRoom = async (
  roomId,
  hotelId,
  roomData,
  user,
  files = [],
) => {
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

  const { imagesToKeep, ...roomFields } = roomData;
  const retainedImages = reconcileImages(
    room.images,
    room.imagePublicIds,
    imagesToKeep,
  );

  // Prevent more than 5 images per room
  if (retainedImages.images.length + (files?.length || 0) > 5) {
    throw new AppError("A room can have a maximum of 5 images", 400);
  }

  // Upload new images
  const uploadedImages = await uploadMultipleToCloudinary(files, "rooms");

  let updatedRoom;
  try {
    updatedRoom = await prisma.room.update({
      where: { id: roomId },
      data: {
        ...roomFields,
        images: [...retainedImages.images, ...uploadedImages.map((image) => image.url)],
        imagePublicIds: [
          ...retainedImages.imagePublicIds,
          ...uploadedImages.map((image) => image.publicId),
        ],
      },
    });
  } catch (error) {
    // Clean up newly uploaded images if database update fails
    await Promise.allSettled(
      uploadedImages.map((image) =>
        cloudinary.uploader.destroy(image.publicId),
      ),
    );

    throw error;
  }

  await removeCloudinaryImages(retainedImages.removedPublicIds, "room");
  return updatedRoom;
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
