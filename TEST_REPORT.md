# StagePass — Test & Verification Report

## Summary

| Suite | Framework | Test Files | Passed | Failed | Coverage / Status |
|---|---|---:|---:|---:|---|
| Backend REST API & Business Rules | Vitest + Supertest + `node:sqlite` | 3 | 26 | 0 | **92.64%** Stmts · **97.01%** Funcs · **81.09%** Branch |
| Frontend React SPA | Vitest + React Testing Library + jsdom | 1 | 4 | 0 | All UI & interaction flows verified |
| Production Bundle & Type Check | TypeScript (`tsc -b`) + Vite | — | — | 0 | Clean build (`dist/assets/index-CbeZK1T3.js`) |
| Live Browser E2E Smoke Suite | Headless Microsoft Edge (Playwright) | 6 flows | 6 | 0 | Zero console or page errors |

---

## 1. Backend Test Suite (`npm --prefix backend run test:coverage`)

### `tests/auth.test.ts` (10/10 Passed)
- Registers a new user (`POST /api/auth/register`) and returns JWT without exposing `passwordHash`.
- Rejects duplicate email registration (case-insensitive) with `409 Conflict`.
- Always assigns `USER` role during public registration even if `role: "ADMIN"` is supplied.
- Validates registration input fields and rejects malformed payloads with `400 Bad Request`.
- Authenticates existing users (`POST /api/auth/login`) and returns valid JWT.
- Authenticates seeded `ADMIN` accounts with `ADMIN` role.
- Rejects incorrect passwords and unknown emails with `401 Unauthorized`.
- Enforces Bearer JWT authentication on protected routes (`401` on missing/malformed tokens).

### `tests/events.test.ts` (9/9 Passed)
- Allows `ADMIN` users to create new events (`POST /api/events`).
- Rejects non-admin users attempting to create, update, delete, or add seats (`403 Forbidden`).
- Enforces unique `eventCode` (case-insensitive) on creation and update (`409 Conflict`).
- Returns only upcoming events sorted ascending by `dateTime` (`GET /api/events`).
- Filters events via `GET /api/events/search` by `name`, `venue`, `category`, price range (`minPrice`/`maxPrice`), and date range (`startDate`/`endDate`).
- Supports adding venue seats (`POST /api/events/:id/add-seats`) while rejecting invalid seat counts (`<= 0`).
- Supports deleting events (`DELETE /api/events/:id`) and returns `404` when absent.

### `tests/bookings.test.ts` (7/7 Passed)
- Books tickets (`POST /api/events/:id/book`), records `totalPrice` snapshot at booking time, and atomically decrements `seatsAvailable`.
- Rejects invalid ticket counts (`0`, negative, decimal `1.5`, or exceeding `seatsAvailable`) with `400` without mutating `seatsAvailable`.
- Rejects booking events whose `dateTime` has already passed (`400 Bad Request`).
- Isolates `GET /api/bookings/me` to the authenticated user's bookings with full event metadata.
- Cancels a booking (`POST /api/bookings/:id/cancel`), restores seats atomically, and rejects double-cancellation (`409 Conflict`).
- Prevents a user from cancelling another user's booking (`403 Forbidden`).
- Rejects cancellation once the event start time has passed (`400 Bad Request`).

### Backend V8 Coverage Breakdown

```text
-------------------|---------|----------|---------|---------|
File               | % Stmts | % Branch | % Funcs | % Lines |
-------------------|---------|----------|---------|---------|
All files          |   92.64 |    81.09 |   97.01 |   92.64 |
 src/app.ts        |   96.96 |    50.00 |  100.00 |   96.96 |
 src/db/database.ts|  100.00 |   100.00 |  100.00 |  100.00 |
 src/errors/AppError| 100.00 |   100.00 |  100.00 |  100.00 |
 src/middleware    |   79.31 |    72.22 |  100.00 |   79.31 |
 src/repositories  |   95.15 |    85.36 |   96.00 |   95.15 |
 src/routes        |   94.47 |    77.77 |  100.00 |   94.47 |
 src/services      |   93.06 |    82.19 |  100.00 |   93.06 |
-------------------|---------|----------|---------|---------|
```

---

## 2. Frontend Test Suite (`npm --prefix frontend test`)

### `tests/App.test.tsx` (4/4 Passed)
- Renders Login and Registration forms and authenticates a user to display Upcoming Events (hiding Admin Console for `USER`).
- Disables the booking action for Sold Out (`seatsAvailable === 0`) and Already Started events while allowing booking for available events.
- Executes event search filtering and cancels a reservation from the **My Bookings** view.
- Displays the **Admin Console** for `ADMIN` users and submits new event creation.

---

## 3. Live End-to-End Browser Verification

Executed against the live Express API (`http://localhost:4000`), Vite React SPA (`http://localhost:5173`), and seeded SQLite database (`backend/data/events.sqlite`):
1. Auth screen render & form layout verification.
2. Demo User sign-in & Upcoming Events dashboard rendering.
3. Category search filtering (`concert`) and filter reset.
4. Booking modal ticket selection, live price calculation, confirmation toast, and seat decrement.
5. My Bookings view & booking cancellation with automatic seat restoration.
6. Demo Admin sign-in & Admin Console event management rendering.

Result: **All 6 live E2E flows passed with zero console or page errors.**
