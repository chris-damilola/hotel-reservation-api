import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";

// Create review
export const createReview = async (reviewData, userId) => {
  const { bookingId, rating, comment } = reviewData;

  // Find booking
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      room: true,
      review: true,
    },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  // Ensure booking belongs to user
  if (booking.userId !== userId) {
    throw new AppError("You can only review your own bookings", 403);
  }

  // Only completed bookings can be reviewed
  if (booking.status !== "COMPLETED") {
    throw new AppError("You can only review completed bookings", 400);
  }

  // Prevent duplicate reviews
  if (booking.review) {
    throw new AppError("You have already reviewed this booking", 409);
  }

  // Create review
  const review = await prisma.review.create({
    data: {
      rating,
      comment,
      userId,
      hotelId: booking.room.hotelId,
      bookingId,
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      hotel: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return review;
};

// Get reviews for a hotel
export const getHotelReviews = async (hotelId, page = 1, limit = 10) => {
  const hotel = await prisma.hotel.findUnique({
    where: { id: hotelId },
    select: { id: true, name: true },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  const skip = (page - 1) * limit;

  const [reviews, totalReviews, ratingStats] = await Promise.all([
    prisma.review.findMany({
      where: { hotelId },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.review.count({
      where: { hotelId },
    }),

    prisma.review.aggregate({
      where: { hotelId },
      _avg: { rating: true },
    }),
  ]);

  return {
    hotel,
    reviews,
    pagination: {
      totalReviews,
      currentPage: page,
      totalPages: Math.ceil(totalReviews / limit),
      limit,
    },
    averageRating: ratingStats._avg.rating
      ? Number(ratingStats._avg.rating.toFixed(1))
      : 0,
  };
};

// Get review by ID
export const getReviewById = async (reviewId) => {
  const review = await prisma.review.findUnique({
    where: {
      id: reviewId,
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      hotel: {
        select: {
          id: true,
          name: true,
          city: true,
        },
      },
      booking: {
        select: {
          id: true,
          bookingNumber: true,
          checkIn: true,
          checkOut: true,
        },
      },
    },
  });

  if (!review) {
    throw new AppError("Review not found", 404);
  }

  return review;
};

// Update review
export const updateReview = async (reviewId, userId, updateData) => {
  const review = await prisma.review.findUnique({
    where: {
      id: reviewId,
    },
  });

  if (!review) {
    throw new AppError("Review not found", 404);
  }

  // Ensure review belongs to the logged-in user
  if (review.userId !== userId) {
    throw new AppError("You can only update your own reviews", 403);
  }

  const updatedReview = await prisma.review.update({
    where: {
      id: reviewId,
    },
    data: updateData,
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      hotel: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return updatedReview;
};

// Delete review
export const deleteReview = async (reviewId, userId) => {
  const review = await prisma.review.findUnique({
    where: {
      id: reviewId,
    },
  });

  if (!review) {
    throw new AppError("Review not found", 404);
  }

  // Ensure review belongs to the logged-in user
  if (review.userId !== userId) {
    throw new AppError("You can only delete your own reviews", 403);
  }

  await prisma.review.delete({
    where: {
      id: reviewId,
    },
  });

  return true;
};

// Get hotel rating statistics
export const getHotelRatingStats = async (hotelId) => {
  const hotel = await prisma.hotel.findUnique({
    where: { id: hotelId },
    select: {
      id: true,
      name: true,
    },
  });

  if (!hotel) {
    throw new AppError("Hotel not found", 404);
  }

  const [stats, ratingGroups] = await Promise.all([
    prisma.review.aggregate({
      where: { hotelId },
      _avg: {
        rating: true,
      },
      _count: {
        rating: true,
      },
    }),

    prisma.review.groupBy({
      by: ["rating"],
      where: { hotelId },
      _count: {
        rating: true,
      },
    }),
  ]);

  const ratingBreakdown = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };

  for (const group of ratingGroups) {
    ratingBreakdown[group.rating] = group._count.rating;
  }

  return {
    hotel,
    totalReviews: stats._count.rating,
    averageRating: stats._avg.rating ? Number(stats._avg.rating.toFixed(1)) : 0,
    ratingBreakdown,
  };
};
