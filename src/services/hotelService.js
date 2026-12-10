import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";
import cloudinary from "../config/cloudinary.js";
import { uploadMultipleToCloudinary } from "../utils/cloudinaryUpload.js";
import { reconcileImages, removeCloudinaryImages } from "../utils/cloudinaryImages.js";

// Create Hotel
export const createHotel = async (hotelData, managerId, files = []) => {
  // Upload hotel images to Cloudinary
  const uploadedImages = await uploadMultipleToCloudinary(files, "hotels");

  try {
    const hotel = await prisma.hotel.create({
      data: {
        ...hotelData,
        images: uploadedImages.map((image) => image.url),
        imagePublicIds: uploadedImages.map((image) => image.publicId),
        managerId,
      },
    });

    return hotel;
  } catch (error) {
    // Delete uploaded images if database creation fails
    await Promise.allSettled(
      uploadedImages.map((image) =>
        cloudinary.uploader.destroy(image.publicId),
      ),
    );

    throw error;
  }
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

  const reviewStats = hotels.length
    ? await prisma.review.groupBy({
        by: ["hotelId"],
        where: {
          hotelId: {
            in: hotels.map((hotel) => hotel.id),
          },
        },
        _avg: {
          rating: true,
        },
        _count: {
          rating: true,
        },
      })
    : [];
  const reviewStatsByHotelId = new Map(
    reviewStats.map((stats) => [stats.hotelId, stats]),
  );

  return {
    hotels: hotels.map((hotel) => {
      const stats = reviewStatsByHotelId.get(hotel.id);

      return {
        ...hotel,
        averageRating: stats?._avg.rating
          ? Number(stats._avg.rating.toFixed(1))
          : 0,
        totalReviews: stats?._count.rating || 0,
      };
    }),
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
export const updateHotel = async (hotelId, hotelData, user, files = []) => {
  // Find hotel
  const existingHotel = await prisma.hotel.findUnique({
    where: {
      id: hotelId,
    },
  });

  if (!existingHotel) {
    throw new AppError("Hotel not found", 404);
  }

  // Prevent more than 5 images per hotel
  if (existingHotel.images.length + (files?.length || 0) > 5) {
    throw new AppError("A hotel can have a maximum of 5 images", 400);
  }

  // Check ownership
  if (user.role === "MANAGER" && existingHotel.managerId !== user.id) {
    throw new AppError("You are not authorized to update this hotel", 403);
  }

  const { imagesToKeep, ...hotelFields } = hotelData;
  const retainedImages = reconcileImages(
    existingHotel.images,
    existingHotel.imagePublicIds,
    imagesToKeep,
  );

  // Upload new images
  if (retainedImages.images.length + files.length > 5) {
    throw new AppError("A hotel can have a maximum of 5 images", 400);
  }

  const uploadedImages = await uploadMultipleToCloudinary(files, "hotels");
  let updatedHotel;
  try {
    updatedHotel = await prisma.hotel.update({
      where: {
        id: hotelId,
      },
      data: {
        ...hotelFields,
        images: [
          ...retainedImages.images,
          ...uploadedImages.map((image) => image.url),
        ],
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

  await removeCloudinaryImages(retainedImages.removedPublicIds, "hotel");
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
