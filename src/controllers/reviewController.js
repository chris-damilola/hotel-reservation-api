import {
  createReview as createReviewService,
  getHotelReviews as getHotelReviewsService,
  getReviewById as getReviewByIdService,
  updateReview as updateReviewService,
  deleteReview as deleteReviewService,
  getHotelRatingStats as getHotelRatingStatsService,
} from "../services/reviewService.js";

// Create review
export const createReview = async (req, res) => {
  const review = await createReviewService(req.body, req.user.id);

  return res.status(201).json({
    success: true,
    message: "Review created successfully",
    data: {
      review,
    },
  });
};

// Get hotel reviews
export const getHotelReviews = async (req, res) => {
  const { hotelId } = req.params;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));

  const result = await getHotelReviewsService(hotelId, page, limit);

  return res.status(200).json({
    success: true,
    message: "Hotel reviews retrieved successfully",
    data: result,
  });
};

// Get review by ID
export const getReviewById = async (req, res) => {
  const { reviewId } = req.params;

  const review = await getReviewByIdService(reviewId);

  return res.status(200).json({
    success: true,
    message: "Review retrieved successfully",
    data: {
      review,
    },
  });
};

// Update review
export const updateReview = async (req, res) => {
  const { reviewId } = req.params;

  const review = await updateReviewService(reviewId, req.user.id, req.body);

  return res.status(200).json({
    success: true,
    message: "Review updated successfully",
    data: {
      review,
    },
  });
};

// Delete review
export const deleteReview = async (req, res) => {
  const { reviewId } = req.params;

  await deleteReviewService(reviewId, req.user.id);

  return res.status(200).json({
    success: true,
    message: "Review deleted successfully",
  });
};

// Get hotel rating statistics
export const getHotelRatingStats = async (req, res) => {
  const { hotelId } = req.params;

  const stats = await getHotelRatingStatsService(hotelId);

  return res.status(200).json({
    success: true,
    message: "Hotel rating statistics retrieved successfully",
    data: {
      stats,
    },
  });
};
