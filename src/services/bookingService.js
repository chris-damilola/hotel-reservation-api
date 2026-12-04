import prisma from "../config/database.js";
import AppError from "../utils/AppError.js";

// Check room availability
export const checkRoomAvailability = async ({
  roomId,
  checkIn,
  checkOut,
  guests,
}) => {
  // Find the room
  const room = await prisma.room.findUnique({
    where: {
      id: roomId,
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

  if (!room) {
    throw new AppError("Room not found", 404);
  }

  // Check room status
  if (room.status !== "AVAILABLE") {
    throw new AppError("This room is currently unavailable", 400);
  }

  // Check guest capacity
  if (guests > room.capacity) {
    throw new AppError(
      `This room can accommodate a maximum of ${room.capacity} guests`,
      400,
    );
  }

  // Validate booking dates
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const normalizedCheckIn = new Date(checkIn);
  normalizedCheckIn.setUTCHours(0, 0, 0, 0);

  if (normalizedCheckIn < today) {
    throw new AppError("Check-in date cannot be in the past", 400);
  }

  if (checkOut <= checkIn) {
    throw new AppError("Check-out date must be after check-in date", 400);
  }

  // Find conflicting bookings
  const conflictingBooking = await prisma.booking.findFirst({
    where: {
      roomId,
      status: {
        in: ["PENDING", "CONFIRMED"],
      },
      checkIn: {
        lt: checkOut,
      },
      checkOut: {
        gt: checkIn,
      },
    },
  });

  if (conflictingBooking) {
    throw new AppError(
      "This room is already booked for the selected dates",
      409,
    );
  }

  return {
    available: true,
    room,
    checkIn,
    checkOut,
    guests,
  };
};

// Calculate booking price
export const calculateBookingPrice = async ({
  roomId,
  checkIn,
  checkOut,
  guests,
}) => {
  // First, confirm that the room is available
  const availability = await checkRoomAvailability({
    roomId,
    checkIn,
    checkOut,
    guests,
  });

  const room = availability.room;

  // Calculate the number of nights using UTC calendar dates
  const checkInDate = Date.UTC(
    checkIn.getUTCFullYear(),
    checkIn.getUTCMonth(),
    checkIn.getUTCDate(),
  );

  const checkOutDate = Date.UTC(
    checkOut.getUTCFullYear(),
    checkOut.getUTCMonth(),
    checkOut.getUTCDate(),
  );

  const millisecondsPerDay = 24 * 60 * 60 * 1000;

  const nights = (checkOutDate - checkInDate) / millisecondsPerDay;

  if (!Number.isInteger(nights) || nights <= 0) {
    throw new AppError("Invalid booking duration", 400);
  }

  // Calculate total using Prisma Decimal arithmetic
  const totalAmount = room.pricePerNight.mul(nights);

  return {
    roomId,
    roomType: room.roomType,
    pricePerNight: room.pricePerNight.toString(),
    nights,
    totalAmount: totalAmount.toFixed(2),
    currency: "NGN",
    checkIn,
    checkOut,
    guests,
  };
};

// Create a booking with double-booking protection
export const createBooking = async (bookingData, userId) => {
  const maxRetries = 3;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          // Lock the selected room
          const lockedRooms = await tx.$queryRaw`
        SELECT id
        FROM "Room"
        WHERE id = ${bookingData.roomId}
        FOR UPDATE
      `;

          if (lockedRooms.length === 0) {
            throw new AppError("Room not found", 404);
          }

          // Get the room details
          const room = await tx.room.findUnique({
            where: {
              id: bookingData.roomId,
            },
          });

          if (!room) {
            throw new AppError("Room not found", 404);
          }

          if (room.status !== "AVAILABLE") {
            throw new AppError("This room is currently unavailable", 400);
          }

          if (bookingData.guests > room.capacity) {
            throw new AppError(
              `This room can accommodate a maximum of ${room.capacity} guests`,
              400,
            );
          }

          // Validate booking dates
          const { checkIn, checkOut } = bookingData;

          if (checkIn < new Date()) {
            throw new AppError("Check-in date cannot be in the past", 400);
          }

          if (checkOut <= checkIn) {
            throw new AppError(
              "Check-out date must be after check-in date",
              400,
            );
          }

          // Check for conflicting bookings inside the transaction
          const conflictingBooking = await tx.booking.findFirst({
            where: {
              roomId: bookingData.roomId,
              status: {
                in: ["PENDING", "CONFIRMED"],
              },
              checkIn: {
                lt: checkOut,
              },
              checkOut: {
                gt: checkIn,
              },
            },
          });

          if (conflictingBooking) {
            throw new AppError(
              "This room is already booked for the selected dates",
              409,
            );
          }

          // Calculate number of nights
          const startDate = Date.UTC(
            checkIn.getUTCFullYear(),
            checkIn.getUTCMonth(),
            checkIn.getUTCDate(),
          );

          const endDate = Date.UTC(
            checkOut.getUTCFullYear(),
            checkOut.getUTCMonth(),
            checkOut.getUTCDate(),
          );

          const nights = (endDate - startDate) / (24 * 60 * 60 * 1000);

          if (!Number.isInteger(nights) || nights <= 0) {
            throw new AppError("Invalid booking duration", 400);
          }

          // Calculate total amount
          const totalAmount = room.pricePerNight.mul(nights);

          // Generate booking number
          const bookingNumber = `BK-${Date.now()}-${Math.floor(
            1000 + Math.random() * 9000,
          )}`;

          // Create booking
          const booking = await tx.booking.create({
            data: {
              bookingNumber,
              checkIn,
              checkOut,
              numberOfGuests: bookingData.guests,
              totalAmount,
              currency: "NGN",
              expiresAt: new Date(Date.now() + 30 * 60 * 1000),
              userId,
              roomId: bookingData.roomId,
            },
            include: {
              room: {
                select: {
                  roomNumber: true,
                  roomType: true,
                  pricePerNight: true,
                },
              },
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          });

          return booking;
        },
        {
          maxWait: 5000,
          timeout: 10000,
          isolationLevel: "Serializable",
        },
      );
    } catch (error) {
      if (error.code === "P2034" && attempt < maxRetries) {
        continue;
      }

      if (error.code === "P2034") {
        throw new AppError(
          "The booking could not be completed due to a temporary conflict. Please try again.",
          409,
        );
      }

      throw error;
    }
  }
};

// Get bookings belonging to a customer
export const getMyBookings = async (userId) => {
  const bookings = await prisma.booking.findMany({
    where: {
      userId,
    },
    include: {
      room: {
        select: {
          roomNumber: true,
          roomType: true,
          pricePerNight: true,
          hotel: {
            select: {
              name: true,
              city: true,
              country: true,
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return bookings;
};

// Get a single booking by ID
export const getBookingById = async (bookingId, userId, userRole) => {
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },
    include: {
      room: {
        include: {
          hotel: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
              country: true,
              managerId: true,
            },
          },
        },
      },
      payments: true,
      review: true,
    },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  // Customers can only view their own bookings
  if (userRole === "CUSTOMER" && booking.userId !== userId) {
    throw new AppError("You are not authorized to view this booking", 403);
  }

  if (userRole === "MANAGER" && booking.room.hotel.managerId !== userId) {
    throw new AppError("You are not authorized to view this booking", 403);
  }

  return booking;
};

// Cancel a booking
export const cancelBooking = async (bookingId, userId, userRole) => {
  const updatedBooking = await prisma.$transaction(
    async (tx) => {
      // Lock the booking record first
      const lockedBookings = await tx.$queryRaw`
        SELECT id
        FROM "Booking"
        WHERE id = ${bookingId}
        FOR UPDATE
      `;

      if (lockedBookings.length === 0) {
        throw new AppError("Booking not found", 404);
      }

      // Get the latest booking and payment information
      const booking = await tx.booking.findUnique({
        where: {
          id: bookingId,
        },
        include: {
          payments: true,
        },
      });

      if (!booking) {
        throw new AppError("Booking not found", 404);
      }

      // Customers can only cancel their own bookings
      if (userRole === "CUSTOMER" && booking.userId !== userId) {
        throw new AppError(
          "You are not authorized to cancel this booking",
          403,
        );
      }

      // Only pending or confirmed bookings can be cancelled
      if (!["PENDING", "CONFIRMED"].includes(booking.status)) {
        throw new AppError("This booking cannot be cancelled", 400);
      }

      // Check for successful payments
      const successfulPayment = booking.payments.some(
        (payment) => payment.status === "SUCCESSFUL",
      );

      if (successfulPayment) {
        throw new AppError(
          "This booking has been paid for. Cancellation requires refund processing.",
          400,
        );
      }

      // Prevent cancellation on or after check-in
      if (new Date(booking.checkIn) <= new Date()) {
        throw new AppError(
          "Bookings cannot be cancelled on or after the check-in date",
          400,
        );
      }

      // Update booking status
      return await tx.booking.update({
        where: {
          id: bookingId,
        },
        data: {
          status: "CANCELLED",
        },
      });
    },
    {
      maxWait: 5000,
      timeout: 10000,
      isolationLevel: "Serializable",
    },
  );

  return updatedBooking;
};

// Complete booking
export const completeBooking = async (bookingId, userId, userRole) => {
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },
    include: {
      room: {
        include: {
          hotel: true,
        },
      },
    },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  // Only admins and the hotel's manager can complete bookings
  if (userRole !== "ADMIN" && booking.room.hotel.managerId !== userId) {
    throw new AppError("You are not authorized to complete this booking", 403);
  }

  // Only confirmed bookings can be completed
  if (booking.status !== "CONFIRMED") {
    throw new AppError("Only confirmed bookings can be completed", 400);
  }

  // Ensure checkout date has passed
  if (new Date(booking.checkOut) > new Date()) {
    throw new AppError("Booking cannot be completed before checkout", 400);
  }

  const completedBooking = await prisma.booking.update({
    where: {
      id: bookingId,
    },
    data: {
      status: "COMPLETED",
    },
  });

  return completedBooking;
};

// Get bookings for hotels managed by a manager
export const getManagerBookings = async (
  userId,
  userRole,
  page = 1,
  limit = 10,
  status,
) => {
  const skip = (page - 1) * limit;

  const where = {
    ...(userRole === "ADMIN"
      ? {}
      : {
          room: {
            hotel: {
              managerId: userId,
            },
          },
        }),
    ...(status ? { status } : {}),
  };

  const [bookings, totalBookings] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        room: {
          include: {
            hotel: {
              select: {
                id: true,
                name: true,
                city: true,
              },
            },
          },
        },
        payments: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      skip,
      take: limit,
    }),

    prisma.booking.count({ where }),
  ]);

  return {
    bookings,
    pagination: {
      totalBookings,
      currentPage: page,
      totalPages: Math.ceil(totalBookings / limit),
      limit,
    },
  };
};

export const rejectBooking = async (bookingId, userId, userRole) => {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      room: {
        include: {
          hotel: true,
        },
      },
    },
  });

  if (!booking) {
    throw new AppError("Booking not found", 404);
  }

  if (userRole !== "ADMIN" && booking.room.hotel.managerId !== userId) {
    throw new AppError("You are not authorized to reject this booking", 403);
  }

  if (booking.status !== "PENDING") {
    throw new AppError("Only pending bookings can be rejected", 400);
  }

  return await prisma.booking.update({
    where: { id: bookingId },
    data: { status: "REJECTED" },
  });
};
