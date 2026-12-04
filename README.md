# Hotel Reservation API

A robust, secure, and scalable RESTful API for managing hotel reservations, room availability, bookings, payments, and customer reviews.

Built with **Node.js, Express.js, PostgreSQL, and Prisma ORM**, this API provides a comprehensive backend solution for hotel reservation platforms. It supports role-based access control, secure authentication, online payments through Paystack, booking lifecycle management, and administrative operations.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Project Architecture](#project-architecture)
5. [Getting Started](#getting-started)
6. [Environment Variables](#environment-variables)
7. [Database Setup](#database-setup)
8. [Creating the Initial Admin Account](#creating-the-initial-admin-account)
9. [Running the Application](#running-the-application)
10. [API Documentation](#api-documentation)
11. [API Endpoints](#api-endpoints)
12. [Authentication and Authorization](#authentication-and-authorization)
13. [Booking and Availability Management](#booking-and-availability-management)
14. [Payment Integration](#payment-integration)
15. [Booking Lifecycle](#booking-lifecycle)
16. [Automated Booking Completion](#automated-booking-completion)
17. [Error Handling](#error-handling)
18. [Security Features](#security-features)
19. [Health Check](#health-check)
20. [Testing](#testing)
21. [Git and Deployment Considerations](#git-and-deployment-considerations)
22. [Future Improvements](#future-improvements)
23. [Contributing](#contributing)
24. [License](#license)

---

## Project Overview

The Hotel Reservation API provides the backend infrastructure for a hotel booking platform where customers can discover hotels, explore available rooms, make reservations, complete payments, and review their stays.

Hotel managers can manage their hotels and rooms, monitor reservations, and manage booking requests.

Administrators have access to broader management capabilities, including user management and platform-wide dashboard information.

The API is designed using a modular architecture that separates routes, controllers, services, middleware, validators, and configuration files.

It also incorporates security measures and database transaction handling to improve reliability and protect sensitive operations.

---

## Features

### 1. Authentication and User Management

- Customer registration.
- User login and logout.
- JWT-based authentication.
- Secure password hashing using bcrypt.
- User profile retrieval and updates.
- Password change functionality.
- Token versioning for session invalidation.
- Role-based authorization.
- Administrative user management.
- User role management.

### 2. Hotel Management

- Create hotels.
- Retrieve all hotels.
- Retrieve individual hotel details.
- Search and filter hotels.
- Pagination support.
- Update hotel information.
- Delete hotels.
- Hotel manager ownership verification.
- Hotel amenities management.

### 3. Room Management

- Create rooms under specific hotels.
- Retrieve hotel rooms.
- Retrieve individual room details.
- Update room information.
- Delete rooms.
- Manage room prices and capacities.
- Manage room amenities.
- Manage room statuses.
- Prevent duplicate room numbers within the same hotel.
- Prevent deletion of rooms with existing bookings.

### 4. Booking Management

- Create hotel room reservations.
- Check room availability.
- Calculate booking prices.
- Automatic booking number generation.
- Booking history retrieval.
- Retrieve individual booking details.
- Customer booking cancellation.
- Manager booking management.
- Booking rejection.
- Booking completion.
- Prevention of overlapping reservations.
- Transaction-based booking creation.
- Protection against concurrent booking conflicts.

### 5. Payment Management

- Paystack payment gateway integration.
- Payment initialization.
- Secure payment verification.
- Payment history retrieval.
- Individual payment retrieval.
- Payment status management.
- Paystack webhook integration.
- Webhook signature verification.
- Duplicate payment prevention.
- Payment amount and currency verification.

### 6. Review Management

- Customers can review completed bookings.
- Rating system from 1 to 5.
- Optional written comments.
- Retrieve hotel reviews.
- Retrieve individual reviews.
- Update reviews.
- Delete reviews.
- Calculate average hotel ratings.
- Retrieve rating statistics and breakdowns.
- Prevent duplicate reviews for the same booking.

### 7. Dashboard Management

- Dashboard statistics.
- Booking information.
- Hotel and room statistics.
- Payment information.
- Review statistics.

Dashboard access and available information depend on the authenticated user's role.

### 8. Automated Booking Completion

- Scheduled booking completion using node-cron.
- Automatically identifies confirmed bookings whose checkout dates have passed.
- Updates eligible bookings to `COMPLETED`.
- Allows customers to review completed bookings without requiring manual status updates.

### 9. API Documentation

- Interactive Swagger UI.
- OpenAPI documentation.
- Endpoint descriptions.
- Request body documentation.
- Response documentation.
- JWT authentication support within Swagger.

---

## Technology Stack

| Technology                | Purpose                          |
| ------------------------- | -------------------------------- |
| Node.js                   | JavaScript runtime               |
| Express.js                | Backend web framework            |
| PostgreSQL                | Relational database              |
| Prisma ORM                | Database management and queries  |
| Prisma PostgreSQL Adapter | PostgreSQL database connectivity |
| JavaScript (ES Modules)   | Application development          |
| JWT                       | Authentication                   |
| bcryptjs                  | Password hashing                 |
| Zod                       | Request validation               |
| Paystack                  | Online payment processing        |
| node-cron                 | Scheduled tasks                  |
| Pino                      | Structured application logging   |
| pino-http                 | HTTP request logging             |
| Helmet                    | HTTP security headers            |
| CORS                      | Cross-origin resource sharing    |
| express-rate-limit        | API rate limiting                |
| Swagger UI                | Interactive API documentation    |
| swagger-jsdoc             | OpenAPI documentation generation |
| Nodemon                   | Development server monitoring    |

---

## Project Architecture

The application follows a modular and maintainable folder structure.

```text
hotel-reservation-api/
│
├── generated/
│   └── prisma/
│
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
│
├── src/
│   │
│   ├── config/
│   │   ├── database.js
│   │   ├── env.js
│   │   ├── logger.js
│   │   └── swagger.js
│   │
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   ├── dashboardController.js
│   │   ├── healthController.js
│   │   ├── hotelController.js
│   │   ├── paymentController.js
│   │   ├── reviewController.js
│   │   ├── roomController.js
│   │   └── userController.js
│   │
│   ├── jobs/
│   │   └── bookingCompletionJob.js
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── validateMiddleware.js
│   │
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── healthRoutes.js
│   │   ├── hotelRoutes.js
│   │   ├── paymentRoutes.js
│   │   ├── reviewRoutes.js
│   │   ├── roomRoutes.js
│   │   └── userRoutes.js
│   │
│   ├── services/
│   │   ├── bookingService.js
│   │   ├── dashboardService.js
│   │   ├── hotelService.js
│   │   ├── paymentService.js
│   │   ├── reviewService.js
│   │   ├── roomService.js
│   │   └── userService.js
│   │
│   ├── utils/
│   │   └── AppError.js
│   │
│   ├── validators/
│   │   ├── authValidator.js
│   │   ├── bookingValidator.js
│   │   ├── hotelValidator.js
│   │   ├── paymentValidator.js
│   │   ├── reviewValidator.js
│   │   ├── roomValidator.js
│   │   └── userValidator.js
│   │
│   ├── app.js
│   └── server.js
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── prisma.config.ts
└── README.md
```

_Note: The structure above represents the main application components. Your actual project may contain additional files._

---

## Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Ensure you have the following installed:

- Node.js (LTS version recommended).
- npm.
- PostgreSQL.
- Git.
- A PostgreSQL database management tool such as pgAdmin.
- A Paystack account for payment integration.

### 1. Clone the Repository

```bash
git clone https://github.com/chris-damilola/hotel-reservation-api.git
```

Navigate into the project directory:

```bash
cd hotel-reservation-api
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the project root.

Use `.env.example` as a reference.

Configure the required variables before starting the application.

### 4. Configure PostgreSQL

Create a PostgreSQL database for the project.

Update your `DATABASE_URL` in the `.env` file with your PostgreSQL connection string.

### 5. Run Database Migrations

Apply the Prisma migrations:

```bash
npx prisma migrate dev
```

Generate the Prisma Client:

```bash
npx prisma generate
```

### 6. Create the Initial Administrator

After configuring the administrator credentials in `.env`, run:

```bash
npm run create-admin
```

This creates the initial administrator account.

The script checks whether an administrator with the configured email already exists to prevent duplicate account creation.

### 7. Start the Development Server

```bash
npm run dev
```

The API should now be available at:

```text
http://localhost:5000
```

---

## Environment Variables

The application requires the following environment variables:

| Variable            | Description                          |
| ------------------- | ------------------------------------ |
| NODE_ENV            | Application environment              |
| PORT                | Server port                          |
| DATABASE_URL        | PostgreSQL connection string         |
| JWT_SECRET          | Secret used to sign and verify JWTs  |
| JWT_EXPIRES_IN      | JWT expiration duration              |
| PAYSTACK_SECRET_KEY | Paystack secret API key              |
| CLIENT_URL          | Frontend application URL             |
| ADMIN_FIRST_NAME    | Initial administrator's first name   |
| ADMIN_LAST_NAME     | Initial administrator's last name    |
| ADMIN_EMAIL         | Initial administrator's email        |
| ADMIN_PASSWORD      | Initial administrator's password     |
| ADMIN_PHONE         | Initial administrator's phone number |

Example `.env` configuration:

```env
NODE_ENV=development
PORT=5000

DATABASE_URL="postgresql://username:password@localhost:5432/hotel_reservation_db"

JWT_SECRET=your_long_random_secret_key
JWT_EXPIRES_IN=1d

PAYSTACK_SECRET_KEY=sk_test_your_paystack_secret_key

CLIENT_URL=http://localhost:3000

ADMIN_FIRST_NAME=Admin
ADMIN_LAST_NAME=User
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YourStrongPassword123!
ADMIN_PHONE=08012345678
```

**Important Security Notes:**

- Never commit your actual `.env` file to GitHub.
- Never expose your JWT secret.
- Never expose your Paystack secret key.
- Use strong passwords.
- Use Paystack live credentials only when deploying to production.
- Configure production environment variables through your hosting provider.

---

## Database Setup

The application uses PostgreSQL with Prisma ORM.

The database contains the following primary models:

| Model   | Description                                             |
| ------- | ------------------------------------------------------- |
| User    | Stores customer, manager, and administrator information |
| Hotel   | Stores hotel information and amenities                  |
| Room    | Stores hotel room information                           |
| Booking | Stores customer reservations                            |
| Payment | Stores payment transactions                             |
| Review  | Stores customer reviews and ratings                     |

### User Roles

The application supports three user roles:

- `CUSTOMER`
- `MANAGER`
- `ADMIN`

### Booking Statuses

- `PENDING`
- `CONFIRMED`
- `CANCELLED`
- `COMPLETED`
- `REJECTED`

### Payment Statuses

- `PENDING`
- `SUCCESSFUL`
- `FAILED`
- `REFUNDED`

### Room Statuses

- `AVAILABLE`
- `MAINTENANCE`
- `INACTIVE`

### Payment Methods

- `CARD`
- `BANK_TRANSFER`
- `CASH`

Although CASH is represented in the database payment method enum, the current online payment implementation supports CARD and BANK_TRANSFER through Paystack. Manual cash payment processing has not been implemented.

---

## Creating the Initial Admin Account

The application uses an environment-based administrator creation script.

Configure these variables:

```env
ADMIN_FIRST_NAME=
ADMIN_LAST_NAME=
ADMIN_EMAIL=
ADMIN_PASSWORD=
ADMIN_PHONE=
```

Run:

```bash
npm run create-admin
```

The script:

1. Validates the administrator credentials.
2. Checks whether the email already exists.
3. Hashes the administrator password using bcrypt.
4. Creates the account with the `ADMIN` role.

Public registration does not allow users to register themselves as administrators or managers.

---

## Running the Application

### Development

```bash
npm run dev
```

### Production

```bash
npm start
```

The available npm scripts include:

| Command                | Description                                 |
| ---------------------- | ------------------------------------------- |
| `npm run dev`          | Starts the development server using Nodemon |
| `npm start`            | Starts the application                      |
| `npm run create-admin` | Creates the initial administrator account   |

---

## API Documentation

The API uses Swagger UI for interactive documentation.

After starting the application, visit:

```text
http://localhost:5000/api-docs
```

Swagger provides documentation for the available API endpoints, request parameters, request bodies, response structures, and authentication requirements.

### Authenticating Through Swagger

1. Register or log in through the authentication endpoints.
2. Copy the JWT access token returned by the login endpoint.
3. Click the **Authorize** button in Swagger.
4. Enter your token.
5. Click Authorize.

You can now access protected endpoints according to your assigned role.

---

## API Endpoints

All API endpoints use the following base URL during local development:

```text
http://localhost:5000/api
```

### 1. Authentication

Base route: `/auth`

| Method | Endpoint         | Description                           |
| ------ | ---------------- | ------------------------------------- |
| POST   | `/auth/register` | Register a customer                   |
| POST   | `/auth/login`    | Authenticate a user                   |
| GET    | `/auth/me`       | Retrieve authenticated user           |
| POST   | `/auth/logout`   | Log out and invalidate existing token |

### 2. Users

Base route: `/users`

| Method | Endpoint                 | Description                |
| ------ | ------------------------ | -------------------------- |
| GET    | `/users/me`              | Retrieve user profile      |
| PATCH  | `/users/me`              | Update user profile        |
| PATCH  | `/users/change-password` | Change password            |
| GET    | `/users`                 | Retrieve all users (Admin) |
| GET    | `/users/:userId`         | Retrieve a user (Admin)    |
| PATCH  | `/users/:userId/role`    | Update user role (Admin)   |
| DELETE | `/users/:userId`         | Delete a user (Admin)      |

### 3. Hotels

Base route: `/hotels`

| Method | Endpoint           | Description            |
| ------ | ------------------ | ---------------------- |
| POST   | `/hotels`          | Create a hotel         |
| GET    | `/hotels`          | Retrieve hotels        |
| GET    | `/hotels/:hotelId` | Retrieve hotel details |
| PATCH  | `/hotels/:hotelId` | Update hotel           |
| DELETE | `/hotels/:hotelId` | Delete hotel           |

### 4. Rooms

Base route: `/hotels`

| Method | Endpoint                         | Description           |
| ------ | -------------------------------- | --------------------- |
| POST   | `/hotels/:hotelId/rooms`         | Create a room         |
| GET    | `/hotels/:hotelId/rooms`         | Retrieve hotel rooms  |
| GET    | `/hotels/:hotelId/rooms/:roomId` | Retrieve room details |
| PATCH  | `/hotels/:hotelId/rooms/:roomId` | Update room           |
| DELETE | `/hotels/:hotelId/rooms/:roomId` | Delete room           |

### 5. Bookings

Base route: `/bookings`

| Method | Endpoint                        | Description                  |
| ------ | ------------------------------- | ---------------------------- |
| POST   | `/bookings/check-availability`  | Check room availability      |
| POST   | `/bookings/calculate-price`     | Calculate booking price      |
| POST   | `/bookings`                     | Create a booking             |
| GET    | `/bookings/my-bookings`         | Retrieve customer's bookings |
| GET    | `/bookings/manager/bookings`    | Retrieve manager bookings    |
| GET    | `/bookings/:bookingId`          | Retrieve booking details     |
| PATCH  | `/bookings/:bookingId/cancel`   | Cancel a booking             |
| PATCH  | `/bookings/:bookingId/complete` | Complete a booking           |
| PATCH  | `/bookings/:bookingId/reject`   | Reject a pending booking     |

### 6. Payments

Base route: `/payments`

| Method | Endpoint                      | Description                  |
| ------ | ----------------------------- | ---------------------------- |
| POST   | `/payments`                   | Initialize payment           |
| GET    | `/payments/my-payments`       | Retrieve customer's payments |
| GET    | `/payments/:paymentId`        | Retrieve payment details     |
| POST   | `/payments/:paymentId/verify` | Verify payment               |

Paystack webhook endpoint:

```text
POST /api/payments/webhook
```

This endpoint receives Paystack payment event notifications.

### 7. Reviews

Base route: `/reviews`

| Method | Endpoint                         | Description                      |
| ------ | -------------------------------- | -------------------------------- |
| POST   | `/reviews`                       | Create a review                  |
| GET    | `/reviews/hotels/:hotelId`       | Retrieve hotel reviews           |
| GET    | `/reviews/hotels/:hotelId/stats` | Retrieve hotel rating statistics |
| GET    | `/reviews/:reviewId`             | Retrieve review details          |
| PATCH  | `/reviews/:reviewId`             | Update a review                  |
| DELETE | `/reviews/:reviewId`             | Delete a review                  |

### 8. Dashboard

Base route: `/dashboard`

Dashboard endpoints provide statistics and management information according to the authenticated user's role.

Refer to Swagger documentation for the exact dashboard endpoint paths and response structures.

### 9. Health Check

| Method | Endpoint  | Description                   |
| ------ | --------- | ----------------------------- |
| GET    | `/health` | Check API and database health |

---

## Authentication and Authorization

The API uses JSON Web Tokens (JWT) to authenticate users.

After successful login, the API returns an access token that must be included in the Authorization header when accessing protected endpoints.

Example:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Role-Based Access Control

The application implements role-based authorization.

**CUSTOMER**

Customers can:

- Manage their profiles.
- Browse hotels and rooms.
- Check room availability.
- Create bookings.
- Manage their bookings.
- Make payments.
- View payment history.
- Submit reviews for completed bookings.

**MANAGER**

Managers can:

- Create and manage their hotels.
- Create and manage rooms belonging to their hotels.
- View bookings associated with their hotels.
- Reject eligible pending bookings.
- Complete eligible confirmed bookings.
- Access permitted dashboard information.

**ADMIN**

Administrators have broader management privileges, including:

- Managing users.
- Updating user roles.
- Managing hotels and rooms.
- Accessing platform-wide booking information.
- Managing bookings.
- Accessing administrative dashboard information.

The API also implements token versioning. When a user logs out, changes their password, or has their role updated, existing tokens are invalidated through the token version mechanism.

---

## Booking and Availability Management

The booking system validates room availability before allowing reservations.

It checks:

- Whether the requested room exists.
- Whether the room is available.
- Whether the number of guests is within the room's capacity.
- Whether the check-in date is valid.
- Whether the checkout date is after check-in.
- Whether another pending or confirmed booking overlaps with the requested dates.

### Preventing Double Bookings

The booking creation process uses database transactions and PostgreSQL row-level locking to reduce the risk of concurrent reservations for the same room.

Booking creation also uses transaction isolation and retry handling for serialization conflicts.

### Booking Price Calculation

The total booking amount is calculated using:

```text
Total Amount = Price Per Night × Number of Nights
```

The client cannot directly determine the booking amount or payment status.

The API calculates the amount using the room's stored price.

---

## Payment Integration

The API integrates with Paystack to process online payments.

### Payment Process

1. A customer creates a booking.
2. The customer initializes a payment.
3. The API creates a pending payment record.
4. The API sends the transaction initialization request to Paystack.
5. Paystack returns an authorization URL.
6. The customer completes payment through Paystack.
7. Paystack sends a webhook notification.
8. The API validates the webhook signature.
9. The payment is verified against Paystack's transaction verification endpoint.
10. The payment record is updated.
11. The associated booking is confirmed after successful verification.

### Payment Security

The implementation includes:

- Server-side payment amount calculation.
- Unique transaction references.
- Paystack transaction verification.
- Amount verification.
- Currency verification.
- Transaction reference verification.
- Webhook signature verification using HMAC SHA512.
- Timing-safe signature comparison.
- Duplicate payment prevention.
- Database transaction handling.

### Testing Payments

Use Paystack test credentials during development.

Do not use real payment credentials or real transactions when testing.

For more information, visit the official Paystack documentation:

https://paystack.com/docs/

---

## Booking Lifecycle

The booking system supports the following statuses:

| Status    | Description                                                |
| --------- | ---------------------------------------------------------- |
| PENDING   | Booking created but not yet confirmed                      |
| CONFIRMED | Booking successfully confirmed                             |
| REJECTED  | Booking rejected by an authorized manager or administrator |
| EXPIRED   | Booking expires when no payment is made                    |
| CANCELLED | Booking cancelled                                          |
| COMPLETED | Customer's stay has been completed                         |

A booking can only be reviewed after it reaches the `COMPLETED` status.

Managers or administrators can manually complete eligible bookings through the booking completion endpoint.

The application also includes an automated booking completion job.

### Booking Expiration

- Newly created bookings start with `PENDING` status.
- Customers have 30 minutes to complete payment.
- A scheduled background job checks for expired bookings every minute.
- Unpaid pending bookings are automatically marked as `EXPIRED`.
- Expired bookings no longer block room availability.
- Expired bookings cannot receive new payment initializations.
- If an already-initialized payment succeeds after a booking expires, the booking remains `EXPIRED` and requires manual refund processing.

---

## Automated Booking Completion

The API uses `node-cron` to automatically complete eligible bookings.

The scheduled task runs daily at midnight and identifies bookings that satisfy the following conditions:

- Booking status is `CONFIRMED`.
- Checkout date has passed.

Eligible bookings are automatically updated to:

```text
COMPLETED
```

This removes the need for managers to manually complete every reservation.

---

## Error Handling

The API uses centralized error-handling middleware.

It provides consistent JSON error responses and handles common database errors.

Example:

```json
{
  "success": false,
  "message": "A record with this information already exists."
}
```

Common HTTP status codes include:

| Status Code | Description                     |
| ----------- | ------------------------------- |
| 200         | Request successful              |
| 201         | Resource created                |
| 400         | Bad request or validation error |
| 401         | Authentication required         |
| 403         | Access forbidden                |
| 404         | Resource not found              |
| 409         | Resource conflict               |
| 429         | Too many requests               |
| 500         | Internal server error           |
| 503         | Service unavailable             |

In production, internal server errors do not expose stack traces or sensitive implementation details to clients.

---

## Security Features

The API incorporates several security measures:

- JWT authentication.
- Role-based access control.
- Password hashing using bcrypt.
- Token versioning and session invalidation.
- Zod request validation.
- Helmet security headers.
- CORS configuration.
- General API rate limiting.
- Login rate limiting.
- Registration rate limiting.
- Password change rate limiting.
- Payment rate limiting.
- Secure Paystack webhook signature verification.
- Database transaction handling.
- Protection against duplicate bookings.
- Environment variable validation.
- Production error-message protection.
- Server-side payment verification.

---

## Health Check

The API provides a health-check endpoint:

```text
GET /api/health
```

Example successful response:

```json
{
  "success": true,
  "message": "API is healthy",
  "data": {
    "server": "running",
    "database": "connected",
    "timestamp": "2026-12-04T00:00:00.000Z"
  }
}
```

The endpoint checks whether the application can successfully communicate with the PostgreSQL database.

It can be used by monitoring services and deployment platforms.

---

## Testing

The API has been tested using Swagger UI and HTTP requests.

The following major components have been tested during development:

- User registration and login.
- Authentication and authorization.
- Hotel management.
- Room management.
- Room availability checks.
- Booking creation and cancellation.
- Booking lifecycle management.
- Payment initialization.
- Paystack payment verification.
- Paystack webhook processing.
- Review creation and management.
- Dashboard operations.
- Administrative user management.
- Automated booking completion.
- Health-check endpoint.
- Rate limiting.
- Environment configuration.
- Error handling.

Interactive API testing is available through:

```text
http://localhost:5000/api-docs
```

---

## Git and Deployment Considerations

Before deploying the application:

1. Set `NODE_ENV=production`.
2. Configure production PostgreSQL credentials.
3. Generate a strong JWT secret.
4. Configure your Paystack live secret key securely.
5. Set the correct production frontend URL in `CLIENT_URL`.
6. Apply database migrations.
7. Ensure `.env` is excluded from Git.
8. Configure HTTPS.
9. Configure your Paystack production webhook URL.
10. Set up database backups.
11. Configure application monitoring and logging.
12. Ensure the scheduled booking completion job runs reliably.

For production database migrations, use:

```bash
npx prisma migrate deploy
```

Do not use development migration commands as part of your normal production deployment process.

---

## Future Improvements

Potential enhancements for future versions include:

- Refund processing.
- Manual cash payment management.
- Email notifications.
- SMS notifications.
- Booking confirmation emails.
- Password reset functionality.
- Image uploads for hotels and rooms.
- Advanced hotel search and filtering.
- Hotel location and map integration.
- Discounts and promotional codes.
- Booking modification.
- Advanced analytics.
- Automated database backups.
- Automated integration testing.
- API monitoring and alerting.
- Deployment automation.
- Multi-currency payment support.

---

## Contributing

Contributions, suggestions, and improvements are welcome.

To contribute:

1. Fork the repository.
2. Create a new feature branch.
3. Implement your changes.
4. Test your changes.
5. Commit your changes with a descriptive message.
6. Submit a pull request.

Example:

```bash
git checkout -b feature/new-feature
```

---

## License

This project is licensed under the MIT License.

See the `LICENSE` file for more information.

---

## Author

**Damilola Ogunleye**

Hotel Reservation API

Built with Node.js, Express.js, PostgreSQL, Prisma ORM, and Paystack.

---
