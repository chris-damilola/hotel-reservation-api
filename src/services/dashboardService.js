import prisma from "../config/database.js";

// Get admin dashboard statistics
export const getAdminDashboardStats = async () => {
  const [
    totalUsers,
    totalHotels,
    totalRooms,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    completedBookings,
    cancelledBookings,
    rejectedBookings,
    expiredBookings,
    successfulPayments,
    totalRevenue,
    recentBookings,
    recentPayments,
    monthlyBookings,
    monthlyRevenue,
    occupiedRooms,
    availableRooms,
    topHotels,
    topCustomers,
    topRatedHotels,
    recentReviews,
    totalReviews,
    averageRating,
  ] = await Promise.all([
    prisma.user.count(),

    prisma.hotel.count(),

    prisma.room.count(),

    prisma.booking.count(),

    prisma.booking.count({
      where: { status: "PENDING" },
    }),

    prisma.booking.count({
      where: { status: "CONFIRMED" },
    }),

    prisma.booking.count({
      where: { status: "COMPLETED" },
    }),

    prisma.booking.count({
      where: { status: "CANCELLED" },
    }),

    prisma.booking.count({
      where: { status: "REJECTED" },
    }),

    prisma.booking.count({
      where: { status: "EXPIRED" },
    }),

    prisma.payment.count({
      where: { status: "SUCCESSFUL" },
    }),

    prisma.payment.aggregate({
      where: { status: "SUCCESSFUL" },
      _sum: {
        amount: true,
      },
    }),

    prisma.booking.findMany({
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        room: {
          select: {
            id: true,
            roomNumber: true,
            roomType: true,
            hotel: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    }),

    prisma.payment.findMany({
      where: {
        status: "SUCCESSFUL",
      },
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            room: {
              select: {
                roomNumber: true,
                hotel: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    }),

    prisma.$queryRaw`
  SELECT
    TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month,
    COUNT(*)::int AS total
  FROM "Booking"
  WHERE "createdAt" >= NOW() - INTERVAL '6 months'
  GROUP BY DATE_TRUNC('month', "createdAt")
  ORDER BY DATE_TRUNC('month', "createdAt") ASC
`,

    prisma.$queryRaw`
  SELECT
    TO_CHAR(DATE_TRUNC('month', "createdAt"), 'YYYY-MM') AS month,
    SUM(amount)::numeric AS revenue
  FROM "Payment"
  WHERE
    status = 'SUCCESSFUL'
    AND "createdAt" >= NOW() - INTERVAL '6 months'
  GROUP BY DATE_TRUNC('month', "createdAt")
  ORDER BY DATE_TRUNC('month', "createdAt") ASC
`,

    prisma.room.count({
      where: {
        bookings: {
          some: {
            status: "CONFIRMED",
            checkIn: {
              lte: new Date(),
            },
            checkOut: {
              gt: new Date(),
            },
          },
        },
      },
    }),

    prisma.room.count({
      where: {
        status: "AVAILABLE",
      },
    }),

    prisma.$queryRaw`
  SELECT
    h.id,
    h.name,
    h.city,
    COUNT(b.id)::int AS "totalBookings"
  FROM "Hotel" h
  LEFT JOIN "Room" r ON r."hotelId" = h.id
  LEFT JOIN "Booking" b ON b."roomId" = r.id
  GROUP BY h.id, h.name, h.city
  ORDER BY COUNT(b.id) DESC
  LIMIT 5
`,

    prisma.$queryRaw`
  SELECT
    u.id,
    u."firstName",
    u."lastName",
    u.email,
    COUNT(b.id)::int AS "totalBookings"
  FROM "User" u
  INNER JOIN "Booking" b ON b."userId" = u.id
  GROUP BY u.id, u."firstName", u."lastName", u.email
  ORDER BY COUNT(b.id) DESC
  LIMIT 5
`,

    prisma.$queryRaw`
  SELECT
    h.id,
    h.name,
    h.city,
    ROUND(AVG(rv.rating)::numeric, 2) AS "averageRating",
    COUNT(rv.id)::int AS "totalReviews"
  FROM "Hotel" h
  INNER JOIN "Review" rv ON rv."hotelId" = h.id
  GROUP BY h.id, h.name, h.city
  ORDER BY AVG(rv.rating) DESC, COUNT(rv.id) DESC
  LIMIT 5
`,

    prisma.review.findMany({
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        hotel: {
          select: {
            id: true,
            name: true,
            city: true,
          },
        },
      },
    }),

    prisma.review.count(),

    prisma.review.aggregate({
      _avg: {
        rating: true,
      },
    }),
  ]);

  const bookingStatusDistribution = {
    pending: totalBookings
      ? Number(((pendingBookings / totalBookings) * 100).toFixed(2))
      : 0,

    confirmed: totalBookings
      ? Number(((confirmedBookings / totalBookings) * 100).toFixed(2))
      : 0,

    completed: totalBookings
      ? Number(((completedBookings / totalBookings) * 100).toFixed(2))
      : 0,

    cancelled: totalBookings
      ? Number(((cancelledBookings / totalBookings) * 100).toFixed(2))
      : 0,

    rejected: totalBookings
      ? Number(((rejectedBookings / totalBookings) * 100).toFixed(2))
      : 0,

    expired: totalBookings
      ? Number(((expiredBookings / totalBookings) * 100).toFixed(2))
      : 0,
  };

  const occupancyRate = totalRooms
    ? Number(((occupiedRooms / totalRooms) * 100).toFixed(2))
    : 0;

  const overallAverageRating = Number(
    (averageRating._avg.rating || 0).toFixed(2),
  );

  return {
    overview: {
      totalUsers,
      totalHotels,
      totalRooms,
      totalBookings,
    },

    bookings: {
      pending: pendingBookings,
      confirmed: confirmedBookings,
      completed: completedBookings,
      cancelled: cancelledBookings,
      rejected: rejectedBookings,
      expired: expiredBookings,
    },

    payments: {
      successfulPayments,
      totalRevenue: totalRevenue._sum.amount || 0,
    },

    recentBookings,
    recentPayments,
    monthlyBookings,
    monthlyRevenue,
    bookingStatusDistribution,
    occupancy: {
      occupiedRooms,
      availableRooms,
      occupancyRate,
    },
    topHotels,
    topCustomers,
    topRatedHotels,
    recentReviews,
    reviewStatistics: {
      totalReviews,
      averageRating: overallAverageRating,
    },
  };
};

// Get manager dashboard statistics
export const getManagerDashboardStats = async (managerId) => {
  const [
    totalHotels,
    totalRooms,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    completedBookings,
    cancelledBookings,
    rejectedBookings,
    expiredBookings,
    successfulPayments,
    totalRevenue,
    recentBookings,
    recentPayments,
    monthlyBookings,
    monthlyRevenue,
    occupiedRooms,
    availableRooms,
    topHotels,
    topCustomers,
    topRatedHotels,
    recentReviews,
    totalReviews,
    averageRating,
  ] = await Promise.all([
    prisma.hotel.count({
      where: { managerId },
    }),

    prisma.room.count({
      where: {
        hotel: { managerId },
      },
    }),

    prisma.booking.count({
      where: {
        room: {
          hotel: { managerId },
        },
      },
    }),

    prisma.booking.count({
      where: {
        status: "PENDING",
        room: { hotel: { managerId } },
      },
    }),

    prisma.booking.count({
      where: {
        status: "CONFIRMED",
        room: { hotel: { managerId } },
      },
    }),

    prisma.booking.count({
      where: {
        status: "COMPLETED",
        room: { hotel: { managerId } },
      },
    }),

    prisma.booking.count({
      where: {
        status: "CANCELLED",
        room: { hotel: { managerId } },
      },
    }),

    prisma.booking.count({
      where: {
        status: "REJECTED",
        room: { hotel: { managerId } },
      },
    }),

    prisma.booking.count({
      where: {
        status: "EXPIRED",
        room: {
          hotel: { managerId },
        },
      },
    }),

    prisma.payment.count({
      where: {
        status: "SUCCESSFUL",
        booking: {
          room: { hotel: { managerId } },
        },
      },
    }),

    prisma.payment.aggregate({
      where: {
        status: "SUCCESSFUL",
        booking: {
          room: { hotel: { managerId } },
        },
      },
      _sum: {
        amount: true,
      },
    }),

    prisma.booking.findMany({
      where: {
        room: {
          hotel: {
            managerId,
          },
        },
      },
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        room: {
          select: {
            id: true,
            roomNumber: true,
            roomType: true,
            hotel: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    }),

    prisma.payment.findMany({
      where: {
        status: "SUCCESSFUL",
        booking: {
          room: {
            hotel: {
              managerId,
            },
          },
        },
      },
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        booking: {
          select: {
            id: true,
            bookingNumber: true,
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
            room: {
              select: {
                roomNumber: true,
                hotel: {
                  select: {
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    }),

    prisma.$queryRaw`
  SELECT
    TO_CHAR(DATE_TRUNC('month', b."createdAt"), 'YYYY-MM') AS month,
    COUNT(*)::int AS total
  FROM "Booking" b
  INNER JOIN "Room" r ON b."roomId" = r.id
  INNER JOIN "Hotel" h ON r."hotelId" = h.id
  WHERE
    h."managerId" = ${managerId}
    AND b."createdAt" >= NOW() - INTERVAL '6 months'
  GROUP BY DATE_TRUNC('month', b."createdAt")
  ORDER BY DATE_TRUNC('month', b."createdAt") ASC
`,

    prisma.$queryRaw`
  SELECT
    TO_CHAR(DATE_TRUNC('month', p."createdAt"), 'YYYY-MM') AS month,
    SUM(p.amount)::numeric AS revenue
  FROM "Payment" p
  INNER JOIN "Booking" b ON p."bookingId" = b.id
  INNER JOIN "Room" r ON b."roomId" = r.id
  INNER JOIN "Hotel" h ON r."hotelId" = h.id
  WHERE
    p.status = 'SUCCESSFUL'
    AND h."managerId" = ${managerId}
    AND p."createdAt" >= NOW() - INTERVAL '6 months'
  GROUP BY DATE_TRUNC('month', p."createdAt")
  ORDER BY DATE_TRUNC('month', p."createdAt") ASC
`,

    prisma.room.count({
      where: {
        hotel: {
          managerId,
        },
        bookings: {
          some: {
            status: "CONFIRMED",
            checkIn: {
              lte: new Date(),
            },
            checkOut: {
              gt: new Date(),
            },
          },
        },
      },
    }),

    prisma.room.count({
      where: {
        hotel: {
          managerId,
        },
        status: "AVAILABLE",
      },
    }),

    prisma.$queryRaw`
  SELECT
    h.id,
    h.name,
    h.city,
    COUNT(b.id)::int AS "totalBookings"
  FROM "Hotel" h
  LEFT JOIN "Room" r ON r."hotelId" = h.id
  LEFT JOIN "Booking" b ON b."roomId" = r.id
  WHERE h."managerId" = ${managerId}
  GROUP BY h.id, h.name, h.city
  ORDER BY COUNT(b.id) DESC
  LIMIT 5
`,
    prisma.$queryRaw`
  SELECT
    u.id,
    u."firstName",
    u."lastName",
    u.email,
    COUNT(b.id)::int AS "totalBookings"
  FROM "User" u
  INNER JOIN "Booking" b ON b."userId" = u.id
  INNER JOIN "Room" r ON b."roomId" = r.id
  INNER JOIN "Hotel" h ON r."hotelId" = h.id
  WHERE h."managerId" = ${managerId}
  GROUP BY u.id, u."firstName", u."lastName", u.email
  ORDER BY COUNT(b.id) DESC
  LIMIT 5
`,

    prisma.$queryRaw`
  SELECT
    h.id,
    h.name,
    h.city,
    ROUND(AVG(rv.rating)::numeric, 2) AS "averageRating",
    COUNT(rv.id)::int AS "totalReviews"
  FROM "Hotel" h
  INNER JOIN "Review" rv ON rv."hotelId" = h.id
  WHERE h."managerId" = ${managerId}
  GROUP BY h.id, h.name, h.city
  ORDER BY AVG(rv.rating) DESC, COUNT(rv.id) DESC
  LIMIT 5
`,

    prisma.review.findMany({
      where: {
        hotel: {
          managerId,
        },
      },
      take: 10,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        hotel: {
          select: {
            id: true,
            name: true,
            city: true,
          },
        },
      },
    }),

    prisma.review.count({
      where: {
        hotel: {
          managerId,
        },
      },
    }),

    prisma.review.aggregate({
      where: {
        hotel: {
          managerId,
        },
      },
      _avg: {
        rating: true,
      },
    }),
  ]);

  const bookingStatusDistribution = {
    pending: totalBookings
      ? Number(((pendingBookings / totalBookings) * 100).toFixed(2))
      : 0,

    confirmed: totalBookings
      ? Number(((confirmedBookings / totalBookings) * 100).toFixed(2))
      : 0,

    completed: totalBookings
      ? Number(((completedBookings / totalBookings) * 100).toFixed(2))
      : 0,

    cancelled: totalBookings
      ? Number(((cancelledBookings / totalBookings) * 100).toFixed(2))
      : 0,

    rejected: totalBookings
      ? Number(((rejectedBookings / totalBookings) * 100).toFixed(2))
      : 0,

    expired: totalBookings
      ? Number(((expiredBookings / totalBookings) * 100).toFixed(2))
      : 0,
  };

  const occupancyRate = totalRooms
    ? Number(((occupiedRooms / totalRooms) * 100).toFixed(2))
    : 0;

  const overallAverageRating = Number(
    (averageRating._avg.rating || 0).toFixed(2),
  );

  return {
    overview: {
      totalHotels,
      totalRooms,
      totalBookings,
    },

    bookings: {
      pending: pendingBookings,
      confirmed: confirmedBookings,
      completed: completedBookings,
      cancelled: cancelledBookings,
      rejected: rejectedBookings,
      expired: expiredBookings,
    },

    payments: {
      successfulPayments,
      totalRevenue: totalRevenue._sum.amount || 0,
    },

    recentBookings,
    recentPayments,
    monthlyBookings,
    monthlyRevenue,
    bookingStatusDistribution,
    occupancy: {
      occupiedRooms,
      availableRooms,
      occupancyRate,
    },
    topHotels,
    topCustomers,
    topRatedHotels,
    recentReviews,
    reviewStatistics: {
      totalReviews,
      averageRating: overallAverageRating,
    },
  };
};
