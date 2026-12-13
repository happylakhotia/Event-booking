# Event Booking REST API

Production-grade event ticket booking REST API built with **Node.js (ES Modules)**, **Express 5**, **Prisma 7**, **Supabase PostgreSQL**, and **Zod 4**.

## Stack

- **Runtime:** Node.js 22+ (plain JavaScript, ES modules)
- **Framework:** Express 5
- **Database & ORM:** Supabase PostgreSQL + Prisma 7 (`@prisma/adapter-pg` + `prisma-client-js`)
- **Validation:** Zod 4
- **Auth & Security:** JWT (`HS256`), `bcryptjs` (cost 12), `helmet`, `cors`, `express-rate-limit`
- **Testing:** Vitest + Supertest

---

## Setup Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Fill in your Supabase PostgreSQL Session pooler URLs (port `5432`), a random 32+ character `JWT_SECRET`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`.

3. **Run database migrations & generate Prisma client**
   ```bash
   npm run db:migrate
   npm run db:generate
   ```

4. **Seed initial data**
   ```bash
   npm run db:seed
   ```
   This idempotently creates the admin user (from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), a standard test user, and sample events across all categories (including one past event and one event with 1 seat remaining).

5. **Start the server**
   ```bash
   npm start
   ```
   For development with file watching:
   ```bash
   npm run dev
   ```

6. **Run the test suite**
   ```bash
   npm test
   ```

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | Supabase PostgreSQL Session pooler URL (port `5432`) |
| `DIRECT_URL` | Yes | — | Direct/Session pooler PostgreSQL URL for Prisma Migrate |
| `JWT_SECRET` | Yes | — | Secret key for signing `HS256` JWTs (minimum 32 chars) |
| `JWT_EXPIRES_IN` | No | `1d` | JWT expiration duration |
| `PORT` | No | `3000` | HTTP server port |
| `CORS_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin |
| `ADMIN_EMAIL` | For seed | — | Email for seeded `ADMIN` user |
| `ADMIN_PASSWORD` | For seed | — | Password for seeded `ADMIN` user |

---

## API Endpoints

All `/api/events` and `/api/bookings` endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access | Success | Description |
|---|---|---|---|---|
| `GET` | `/health` | Public | `200` | Health check |
| `POST` | `/api/auth/register` | Public | `201` | Register a `USER` account |
| `POST` | `/api/auth/login` | Public | `200` | Authenticate and receive JWT |
| `POST` | `/api/events` | Admin | `201` | Create an event |
| `GET` | `/api/events` | Any user | `200` | List upcoming non-deleted events |
| `GET` | `/api/events/search` | Any user | `200` | Search/filter upcoming events |
| `PUT` | `/api/events/:id` | Admin | `200` | Partially update an event |
| `DELETE` | `/api/events/:id` | Admin | `204` | Soft-delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | `200` | Atomically add seats |
| `POST` | `/api/events/:id/book` | Any user | `201` | Atomically book tickets |
| `GET` | `/api/bookings/me` | Any user | `200` | List caller's bookings (newest first) |
| `POST` | `/api/bookings/:id/cancel` | Booking owner | `200` | Cancel confirmed booking & return seats |

### Response Envelope

- **Success:** `{ "data": ... }`
- **Error:** `{ "error": { "code": "...", "message": "...", "details": [] } }`

---

## How Overselling & Race Conditions Are Prevented

1. **Conditional Atomic Update (No Read-Then-Write):**
   Ticket booking runs inside a `prisma.$transaction(..., { maxWait: 15000, timeout: 10000 })` and executes a single atomic `updateMany`:
   ```js
   await tx.event.updateMany({
     where: { id: eventId, deletedAt: null, startsAt: { gt: now }, seatsAvailable: { gte: tickets } },
     data:  { seatsAvailable: { decrement: tickets } },
   });
   ```
   PostgreSQL acquires a row-level lock on the `Event` row during `UPDATE` and evaluates `seatsAvailable >= tickets` against the latest committed row state. If two requests race for the last seats, the second waits for the first to commit and then sees `count === 0`, rolling back cleanly with `409 NOT_ENOUGH_SEATS` (or `404` / `409 EVENT_ALREADY_STARTED`).

2. **Database Check Constraints:**
   `CHECK ("seatsAvailable" >= 0)`, `CHECK ("ticketPrice" >= 0)`, and `CHECK ("tickets" >= 1)` enforce invariants at the PostgreSQL layer.

3. **Immutable Price Snapshots:**
   While the `Event` row lock is held in the booking transaction, the booking records `unitPrice` and `totalPrice` (`ticketPrice * tickets`) so later price edits never alter past bookings.

4. **Safe Cancellation & Soft Delete (`SELECT ... FOR UPDATE`):**
   - Cancellation locks the `Event` row with `SELECT id FROM "Event" WHERE id = ... FOR UPDATE`, verifies `startsAt > now`, flips `Booking.status` atomically using `updateMany({ where: { id, status: "CONFIRMED" } })`, and only restores seats if `count === 1`. Simultaneous cancels can never double-refund seats.
   - Event soft-delete locks the `Event` row with `FOR UPDATE` and rejects (`409 EVENT_HAS_BOOKINGS`) if an upcoming event has confirmed bookings.

5. **Unique Event Codes Under Concurrency:**
   `eventCode` is normalized (trimmed + uppercased) and relies directly on PostgreSQL's `UNIQUE` index (`P2002` -> `409 EVENT_CODE_EXISTS`), preventing race conditions on simultaneous creates.

