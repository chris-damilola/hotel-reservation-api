# Hotel Reservation API

A RESTful hotel reservation backend built with **Node.js, Express 5, PostgreSQL, and Prisma ORM**. It provides a complete foundation for managing hotels, rooms, customers, bookings, payments, reviews, and administrative operations.

The API includes JWT authentication, role-based access control, room availability checks, automated booking expiration, Paystack payment integration, and Cloudinary image storage.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Authentication and Authorization](#authentication-and-authorization)
- [Booking Lifecycle](#booking-lifecycle)
- [Payment Integration](#payment-integration)
- [Image Uploads](#image-uploads)
- [Background Jobs](#background-jobs)
- [Error Handling](#error-handling)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Security](#security)
- [Future Improvements](#future-improvements)

---

## Overview

The Hotel Reservation API allows customers to discover hotels, explore available rooms, make reservations, complete payments, and submit reviews.

Hotel managers can manage their hotels and rooms, monitor bookings, and manage reservation operations.

Administrators have platform-wide access to manage users, hotels, bookings, and other resources.

The application is designed with modular architecture, centralized error handling, database transaction safety, and external service integrations.

---

## Features

### Authentication and User Management

- User registration and login.
- JWT-based authentication.
- Secure password hashing with bcrypt.
- User profile management.
- Password changes.
- Logout and token invalidation using token versions.
- Role-based authorization.
- Admin account seeding.

### Hotel Management

- Create, retrieve, update, and delete hotels.
- Associate hotels with their managers.
- Search and filter hotels.
- Pagination.
- Hotel amenities.
- Hotel contact information.
- Hotel image uploads through Cloudinary.
- Manager ownership verification.
- Prevent deletion of hotels with existing bookings.

### Room Management

- Create and manage hotel rooms.
- Retrieve rooms by hotel.
- Retrieve individual room details.
- Update room information.
- Room pricing and capacity.
- Room amenities.
- Room status management.
- Multiple room image uploads.
- Duplicate room number prevention within a hotel.
- Prevent deletion of rooms with existing bookings.

### Booking Management

- Create hotel reservations.
- Check room availability.
- Prevent overlapping reservations.
- Generate booking numbers.
- Booking status management.
- Booking cancellation.
- Manager booking management.
- Booking rejection.
- Booking completion.
- Automatic expiration of unpaid pending bookings.

### Payment Management

- Paystack payment initialization.
- Payment verification.
- Payment status tracking.
- Paystack webhook integration.
- Webhook signature verification.
- Handling of late payments.
- Manual refund notification for certain late-payment scenarios.

### Review Management

- Create reviews for completed bookings.
- Retrieve hotel reviews.
- Update reviews.
- Delete reviews.
- Review statistics.

### Dashboards

- Administrative dashboard statistics.
- Manager dashboard statistics.
- Booking and reservation summaries.
- User and hotel statistics.

### Production Readiness

- Centralized error handling.
- Structured application logging with Pino.
- Request logging with Pino HTTP.
- Security headers with Helmet.
- CORS configuration.
- Rate limiting.
- Environment variable validation.
- Health-check endpoint.
- Graceful server shutdown.
- Swagger API documentation.

---

## Technology Stack

| Technology         | Purpose                        |
| ------------------ | ------------------------------ |
| Node.js            | JavaScript runtime             |
| Express 5          | Backend web framework          |
| PostgreSQL         | Relational database            |
| Prisma ORM 7       | Database access and migrations |
| JWT                | Authentication                 |
| bcryptjs           | Password hashing               |
| Zod                | Request validation             |
| Paystack           | Payment processing             |
| Cloudinary         | Image storage and delivery     |
| Multer             | Multipart file uploads         |
| Swagger            | API documentation              |
| Helmet             | HTTP security headers          |
| CORS               | Cross-origin resource sharing  |
| express-rate-limit | API rate limiting              |
| Pino               | Structured logging             |
| node-cron          | Scheduled background jobs      |

---

## Architecture

The application follows a modular service-based architecture.

The main application layers are:

**Routes**

Define API endpoints and connect middleware to controllers.

**Middleware**

Handles authentication, authorization, request validation, file uploads, and centralized errors.

**Controllers**

Handle HTTP requests and responses.

**Services**

Contain business logic, database operations, booking rules, payment processing, and resource management.

**Prisma**

Provides database access and schema management.

This separation makes the application easier to maintain, test, and extend.

---

## Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- PostgreSQL or a Supabase PostgreSQL database
- Git
- A Cloudinary account
- A Paystack account for payment integration

### 1. Clone the repository

```bash
git clone https://github.com/chris-damilola/hotel-reservation-api.git
```

Navigate into the project:

```bash
cd hotel-reservation-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Use the environment variable template below.

### 4. Configure the database

Make sure your PostgreSQL database is running and your `DATABASE_URL` is correctly configured.

### 5. Generate Prisma Client

```bash
npx prisma generate
```

### 6. Apply database migrations

For local development:

```bash
npx prisma migrate dev
```

### 7. Create the administrator account

Configure the administrator credentials in your `.env` file, then run:

```bash
npm run create-admin
```

### 8. Start the development server

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:5000
```

---

## Environment Variables

The application uses environment variables to manage configuration and sensitive credentials.

Example `.env` configuration:

```env
# Application
PORT=5000
NODE_ENV=development

# Database
DATABASE_URL="your_postgresql_connection_string"

# JWT Authentication
JWT_SECRET="your_secure_secret_at_least_32_characters"
JWT_EXPIRES_IN="1d"

# Paystack
PAYSTACK_SECRET_KEY="your_paystack_secret_key"

# Frontend
CLIENT_URL="http://localhost:3000"

# Administrator Account
ADMIN_FIRST_NAME="Admin"
ADMIN_LAST_NAME="User"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="your_secure_admin_password"
ADMIN_PHONE="08000000000"

# Cloudinary
CLOUDINARY_CLOUD_NAME="your_cloud_name"
CLOUDINARY_API_KEY="your_cloudinary_api_key"
CLOUDINARY_API_SECRET="your_cloudinary_api_secret"
```

**Important:**

- Never commit your `.env` file to GitHub.
- Use strong, unique JWT secrets.
- Keep Paystack and Cloudinary credentials private.
- Configure production environment variables through your hosting provider.
- Use `.env.example` to document required variables without exposing real credentials.

---

## Database Setup

The project uses PostgreSQL with Prisma ORM.

### Prisma schema

The database contains the following main models:

| Model   | Description                                   |
| ------- | --------------------------------------------- |
| User    | Customer, manager, and administrator accounts |
| Hotel   | Hotel information and ownership               |
| Room    | Rooms belonging to hotels                     |
| Booking | Customer reservations                         |
| Payment | Booking payment records                       |
| Review  | Customer reviews                              |

### Database migrations

Create a new migration during development:

```bash
npx prisma migrate dev --name migration_name
```

Generate Prisma Client:

```bash
npx prisma generate
```

Check migration status:

```bash
npx prisma migrate status
```

For production deployment:

```bash
npx prisma migrate deploy
```

---

## Running the Application

### Development

```bash
npm run dev
```

Uses Nodemon to restart the application when files change.

### Production

```bash
npm start
```

### Create administrator

```bash
npm run create-admin
```

---

## API Documentation

The API uses Swagger for interactive documentation.

Once the application is running, visit:

```text
http://localhost:5000/api-docs
```

The Swagger interface provides documentation for available endpoints, request parameters, request bodies, authentication requirements, and response structures.

### Main API resource groups

| Resource                     | Description                                     |
| ---------------------------- | ----------------------------------------------- |
| `/api/auth`                  | Registration, login, authentication, and logout |
| `/api/users`                 | User profiles and administration                |
| `/api/hotels`                | Hotel management                                |
| `/api/hotels/:hotelId/rooms` | Room management                                 |
| `/api/bookings`              | Reservation management                          |
| `/api/payments`              | Payment initialization and verification         |
| `/api/reviews`               | Review management                               |
| `/api/dashboard`             | Dashboard statistics                            |
| `/api/health`                | Application health check                        |

Refer to Swagger for the complete endpoint list and the required HTTP methods.

---

## Authentication and Authorization

The API uses JSON Web Tokens (JWT) to authenticate users.

After successful login, the API returns an access token.

Include the token in protected requests:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### User roles

The application supports three roles:

| Role     | Permissions                                                                             |
| -------- | --------------------------------------------------------------------------------------- |
| CUSTOMER | Browse hotels, make bookings, manage personal reservations, and submit eligible reviews |
| MANAGER  | Manage assigned hotels and rooms, and manage related bookings                           |
| ADMIN    | Manage platform resources and users                                                     |

Role-based authorization prevents users from accessing operations outside their permissions.

Hotel and room management also includes ownership verification for managers.

---

## Booking Lifecycle

Bookings follow a controlled reservation lifecycle.

### Booking statuses

| Status    | Description                              |
| --------- | ---------------------------------------- |
| PENDING   | Reservation created and awaiting payment |
| CONFIRMED | Reservation successfully confirmed       |
| CANCELLED | Reservation cancelled                    |
| COMPLETED | Guest stay completed                     |
| REJECTED  | Reservation rejected                     |
| EXPIRED   | Pending reservation expired              |

### Booking expiration

New pending bookings receive an expiration time of 30 minutes after creation.

A scheduled background job checks for expired reservations.

If a pending booking expires without a successful payment, its status changes to `EXPIRED`.

Expired bookings no longer block room availability.

### Availability protection

The booking service checks for overlapping reservations before creating a booking.

It uses database transactions, row-level locking, and serializable transaction isolation to reduce the risk of double bookings.

---

## Payment Integration

The application integrates with Paystack to process booking payments.

### Payment workflow

1. A customer creates a booking.
2. The customer initiates payment.
3. The API initializes a Paystack transaction.
4. The customer completes payment through Paystack.
5. The API verifies the transaction.
6. The booking is confirmed after successful payment.

### Webhooks

The API supports Paystack webhooks.

Webhook signatures are verified using the configured Paystack secret key and the raw request body.

### Late payment handling

The application handles successful payments received after a booking has already been cancelled, rejected, or expired.

In such cases, the payment can be recorded as successful while the booking remains in its existing status. The API flags the situation for manual refund handling.

**Note:** Paystack should remain in test mode until the required business verification and live-payment configuration are completed.

---

## Image Uploads

Hotel and room images are uploaded to Cloudinary.

Multer processes incoming multipart form-data requests and temporarily stores uploaded images in memory before forwarding them to Cloudinary.

### Supported image formats

- JPEG
- PNG
- WEBP

### Upload limits

- Maximum file size: 5 MB per image.
- Maximum upload count: 5 images per request.
- Maximum stored images: 5 images per hotel or room.

### Cloudinary folders

Hotel images:

```text
hotel-reservation-api/hotels
```

Room images:

```text
hotel-reservation-api/rooms
```

### Upload request format

Image uploads use:

```http
Content-Type: multipart/form-data
```

Use the field name:

```text
images
```

When uploading multiple images, repeat the `images` field for each file.

The database stores:

- `images`: Cloudinary secure image URLs.
- `imagePublicIds`: Cloudinary public IDs.

The public IDs are retained to support future image-management operations.

---

## Background Jobs

The application uses `node-cron` to execute scheduled tasks.

### Booking expiration job

Runs every minute.

Responsibilities:

- Find expired pending bookings.
- Check payment status.
- Avoid expiring bookings with successful payments.
- Update eligible bookings to `EXPIRED`.

### Booking completion job

Runs daily.

Responsibilities:

- Find eligible bookings whose checkout dates have passed.
- Update their status to `COMPLETED`.

These jobs help automate reservation lifecycle management.

---

## Error Handling

The API uses centralized error-handling middleware.

It handles:

- Application errors.
- Prisma database errors.
- Duplicate records.
- Missing records.
- Database relationship violations.
- Multer file upload errors.
- Unexpected server errors.

Responses follow a consistent structure:

```json
{
  "success": false,
  "message": "An error occurred"
}
```

Development responses may include stack traces to assist debugging.

Internal error details are hidden in production.

---

## Deployment

The backend is deployed using Railway, with Supabase providing PostgreSQL database hosting.

### Production services

| Service             | Provider   |
| ------------------- | ---------- |
| Backend hosting     | Railway    |
| PostgreSQL database | Supabase   |
| Image storage       | Cloudinary |
| Payment processing  | Paystack   |
| Source control      | GitHub     |

### Production deployment steps

1. Push the project to GitHub.
2. Connect the GitHub repository to Railway.
3. Configure the required production environment variables.
4. Configure the Supabase database connection.
5. Run production migrations:

```bash
npx prisma migrate deploy
```

6. Generate Prisma Client during the build process:

```bash
npx prisma generate
```

7. Deploy the application.
8. Verify the health endpoint and Swagger documentation.

### Production API

Base URL:

```text
https://hotel-reservation-api-production.up.railway.app
```

Health check:

```text
https://hotel-reservation-api-production.up.railway.app/api/health
```

Swagger documentation:

```text
https://hotel-reservation-api-production.up.railway.app/api-docs
```

---

## Project Structure

```text
hotel-reservation-api/
│
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
│
├── src/
│   ├── config/
│   │   ├── cloudinary.js
│   │   ├── database.js
│   │   └── env.js
│   │
│   ├── controllers/
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── ...
│   │
│   ├── routes/
│   │
│   ├── services/
│   │
│   ├── validators/
│   │
│   ├── utils/
│   │   ├── AppError.js
│   │   └── cloudinaryUpload.js
│   │
│   ├── jobs/
│   │
│   └── server.js
│
├── generated/
│   └── prisma/
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── prisma.config.ts
└── README.md
```

---

## Security

Security measures implemented include:

- Password hashing with bcrypt.
- JWT-based authentication.
- Token invalidation after logout and password changes.
- Role-based authorization.
- Manager ownership checks.
- Request validation using Zod.
- Security headers through Helmet.
- Configurable CORS.
- Rate limiting.
- Paystack webhook signature verification.
- Environment variable validation.
- Production error-message protection.

Never expose secret keys, database passwords, JWT secrets, or private credentials in source control.

---

## Future Improvements

Potential enhancements include:

- Automated test coverage with Jest or Vitest.
- Refresh token rotation.
- Email notifications for bookings and payments.
- Password reset through email.
- Automated refund processing.
- Image deletion and replacement management.
- Advanced hotel search and filtering.
- Booking analytics and reporting.
- Redis caching.
- CI/CD automation.
- Frontend integration.

---

## License

This project is currently available under the license specified in the repository's `LICENSE` file.

If no license has been added, specify one before distributing the project.

---

## Author

Developed as a hotel reservation backend project using modern Node.js technologies.
