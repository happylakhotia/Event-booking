# Showtime — Event Ticket Booking Platform

A full-stack, responsive event ticket booking web application built with **React + Vite + Tailwind CSS** (`frontend/`) and **Node.js + Express 5 + Prisma 7 + Supabase PostgreSQL** (`backend/`).

---

## Features

### Frontend (`frontend/`)
- **Responsive Design:** Desktop glassmorphic layout (`1440px`) and dedicated mobile layout (`390px`) with bottom navigation and filter sheets.
- **Authentication & Roles:** Login, Registration, demo account switcher (`Admin` and `Attendee`), and role-aware navigation (Admins manage events without a personal `My Bookings` tab; Attendees book and manage tickets).
- **Event Discovery:** Hero showcase, search & filter by event name/code, venue, date range, price range, availability, and category chips (`Concert`, `Conference`, `Sports`, `Theatre`).
- **Atomic Ticket Booking UI:** Quantity stepper & input with live total calculation, inline seat availability validation, confirmed ticket stub view, and disabled `Sold out` / `Started` states.
- **My Bookings:** Collectible ticket stubs with filter tabs (`All`, `Confirmed`, `Cancelled`), empty state, and confirmation dialog for cancelling upcoming confirmed bookings.
- **Admin Console:** Add, update, soft-delete events, and atomically add seats via split desktop table/form or mobile cards/modals.
- **Profile Page:** Dedicated profile management for both Admin and Attendee accounts (name, phone number, location, bio, preferred categories, and password update).

### Backend REST API (`backend/`)
- **Express 5 + Prisma 7 (`@prisma/adapter-pg`) + Supabase PostgreSQL** with Zod 4 request validation.
- **Own JWT Auth (`HS256`) + `bcryptjs` (cost 12)** with `helmet`, `cors`, and `express-rate-limit`.
- **Overselling Prevention:** Conditional atomic `updateMany` inside `prisma.$transaction` (no read-then-write), PostgreSQL `CHECK` constraints, `SELECT ... FOR UPDATE` row locking on cancellation and soft-delete, and immutable price snapshots.

---

## Screenshots

### Homepage (Desktop)
![Showtime Home Desktop](docs/screenshots/home-desktop.png)

### Login & Demo Switcher
![Showtime Login Desktop](docs/screenshots/login-desktop.png)

### Admin Events Console
![Showtime Admin Desktop](docs/screenshots/admin-desktop.png)

### User & Admin Profile
![Showtime Profile Desktop](docs/screenshots/profile-desktop.png)

### Responsive Mobile View (390px)
![Showtime Mobile Home](docs/screenshots/home-mobile.png)

---

## Local Setup & Run Instructions

### Prerequisites
- **Node.js** 22 LTS (or 24 LTS)
- **Supabase PostgreSQL** database (Session pooler connection string, port `5432`)

### 1. Backend Setup (`backend/`)

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and configure:
- `DATABASE_URL` — Supabase PostgreSQL Session pooler URL (port `5432`)
- `DIRECT_URL` — Supabase PostgreSQL Session pooler URL (port `5432`)
- `JWT_SECRET` — Random secret (minimum 32 characters)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` — Seeded admin account credentials

Apply migrations, generate Prisma Client, seed the database, and start the server:

```bash
npm run db:migrate
npm run db:generate
npm run db:seed
npm start
```

The API listens on `http://localhost:3000` (`GET /health` returns `200`).

### 2. Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
```

- **Standalone demo mode (no backend URL needed):**
  ```bash
  npm run dev
  ```
- **Connected to the local backend API:**
  ```bash
  cp .env.example .env
  # Set VITE_API_URL=http://localhost:3000/api in frontend/.env
  npm run dev
  ```

Open `http://localhost:5173`.

---

## Deployment on Vercel

Both apps are pre-configured for Vercel deployment:

1. **Backend (`backend/`)**
   - Deploy `backend/` as a Vercel project (Root Directory: `backend`).
   - Uses [backend/vercel.json](backend/vercel.json) and [backend/api/index.js](backend/api/index.js).
   - `vercel-build` runs `prisma generate`.
   - Set environment variables in Vercel: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CORS_ORIGIN` (your frontend Vercel URL).

2. **Frontend (`frontend/`)**
   - Deploy `frontend/` as a Vercel project (Root Directory: `frontend`, Framework: `Vite`).
   - Uses [frontend/vercel.json](frontend/vercel.json) for SPA client-side route rewrites.
   - Optionally set `VITE_API_URL` to `https://<your-backend>.vercel.app/api` (or leave unset for standalone demo mode).

---

## Containerization & CI/CD

- **Docker:** [backend/Dockerfile](backend/Dockerfile), [frontend/Dockerfile](frontend/Dockerfile), and [docker-compose.yml](docker-compose.yml) package both services into reproducible containers.
- **CI/CD Pipeline:** [.github/workflows/ci.yml](.github/workflows/ci.yml) runs automated checks on every `push` and `pull_request` to `main`:
  - **Frontend CI:** `npm ci`, `npm test` (Vitest + Testing Library), and `npm run build` (Vite).
  - **Backend CI:** `npm ci`, `prisma validate`, `prisma generate`, entrypoint syntax checks, and `npm test` (when repository DB secrets are configured).

---

## Test Report

### Backend Test Suite (`cd backend && npm test`)
Executed with **Vitest 5.1.2 + Supertest 7.3.2** against Supabase PostgreSQL (`fileParallelism: false`):

| Test File | Tests | Status | Coverage Highlights |
|---|---:|---|---|
| `tests/auth.test.js` | 6 | Passed | Register (`role` ignored), duplicate email `409`, password byte limits, uniform `401`, missing JWT `401`, malformed JSON `400` |
| `tests/events.test.js` | 8 | Passed | Admin `403` guards, `eventCode` normalization & `409` collisions, timezone/price validation, partial `PUT`, upcoming list, multi-filter search, transactional soft-delete (`409 EVENT_HAS_BOOKINGS`), atomic `add-seats` |
| `tests/bookings.test.js` | 5 | Passed | Invalid ticket rejection, past event `409`, immutable price snapshot, ownership on `GET /me` & `cancel` (`403` even for admin), double-cancel `409`, past-event cancel `409` |
| `tests/concurrency.test.js` | 4 | Passed | 50 parallel bookings for 10 seats (10 × `201`, 40 × `409`, 0 left); 10 parallel 2-ticket requests for 5 seats (2 × `201`, 1 left); 10 parallel cancels (1 × `200`, seats returned once); 10 parallel duplicate-code creates (1 × `201`) |
| **Total** | **23** | **23 Passed** | Duration: `55.13s` |

### Frontend Test Suite (`cd frontend && npm test`)
Executed with **Vitest 5.1.2 + React Testing Library + jsdom**:

| Test File | Tests | Status | Coverage Highlights |
|---|---:|---|---|
| `src/__tests__/app.test.jsx` | 6 | Passed | Upcoming grid, disabled `Sold out`/`Started` buttons, category + text filtering, booking quantity validation & stub confirmation, Login demo pill switcher & Admin `My Bookings` hiding, booking cancellation, Admin add/add-seats/delete, Profile updates |
| **Total** | **6** | **6 Passed** | Duration: `3.03s` |

Production frontend bundle (`cd frontend && npm run build`): `37 modules transformed`, built cleanly in `797ms`.

---

## My AI Usage

### AI Tools Used
- **Google Stitch (via MCP):** Used to design the visual system (`Showtime Ticket Booking UI`), color palette, typography, and responsive desktop (`1440px`) and mobile (`390px`) screen references.
- **Antigravity (Gemini):** Used as an interactive engineering partner across planning, React component scaffolding, Express 5 + Prisma 7 backend implementation, Vitest test authoring, and Vercel/Docker/CI configuration.

### How I Used AI
- **UI & Design System Extraction:** Connected to the Stitch MCP endpoint to retrieve design tokens (`Space Grotesk`, `Inter`, `JetBrains Mono`, dark midnight/coral/magenta surfaces) and screen layouts, then translated them into modular React components (`Navbar`, `EventCard`, `BookingModal`, `HomePage`, `LoginPage`, `RegisterPage`, `MyBookingsPage`, `AdminPage`, `ProfilePage`).
- **Backend Architecture & Concurrency:** Used AI to scaffold the layered Express 5 routes/controllers/services, Prisma 7 `@prisma/adapter-pg` setup, Zod 4 schemas (handling Express 5's read-only `req.query`), and transactional concurrency tests.
- **Debugging & Verification:** Reviewed and fixed test timing issues (`async` login navigation assertions in React Testing Library), `express-rate-limit` named export deprecation warnings, Zod 4 decimal precision validation, and role-based UI visibility rules.

### Reflection on Impact
AI significantly accelerated boilerplate creation across Prisma configuration, Zod validation schemas, and responsive Tailwind layouts, freeing more time to focus on correctness invariants—specifically preventing overselling under concurrent requests, verifying database `CHECK` constraints and Row Level Security in Supabase, and testing edge cases thoroughly. Every generated piece was verified directly by executing migrations, Vitest integration/concurrency suites, production Vite builds, and headless browser renders.
