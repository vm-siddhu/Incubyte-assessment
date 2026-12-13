# StagePass — Event Ticket Booking System (TDD Kata)

StagePass is a full-stack **Event Ticket Booking System** built using strict **Test-Driven Development (Red-Green-Refactor)**, clean layered architecture (SOLID principles), transactional SQLite persistence, JWT authentication with role-based access control, and a responsive **React + Tailwind CSS** single-page application.

---

## Tech Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Backend API** | Node.js, TypeScript, Express | Clean RESTful routing, strict typing, Zod request validation |
| **Database** | SQLite (`node:sqlite`, file-backed WAL) | Zero-setup relational DBMS on disk (`data/events.sqlite`) with `BEGIN IMMEDIATE` transactions |
| **Auth & Security** | JWT (`jsonwebtoken`) + `bcryptjs` | Stateless bearer token auth with `USER` and `ADMIN` role guards |
| **Frontend SPA** | React 19, TypeScript, Vite, Tailwind CSS v4, HTML5/CSS3 | Fast, responsive, accessible dark-stage UI |
| **Testing** | Vitest, Supertest, React Testing Library, V8 Coverage | End-to-end API integration tests & frontend component tests |

---

## Key Features & Business Rules

- **Authentication & RBAC**:
  - Public registration (`POST /api/auth/register`) and login (`POST /api/auth/login`).
  - Public registration always assigns `USER` role; admin privileges are enforced on event management routes.
- **Event Catalog & Multi-Criteria Search**:
  - Upcoming events sorted chronologically (`GET /api/events`).
  - Search by keyword, name, venue, category (`concert`, `conference`, `sports`, `theatre`), date range, and price range (`GET /api/events/search`).
  - Unique `eventCode` enforced case-insensitively on creation and update (`409 Conflict` on duplicate).
- **Transactional Ticket Booking & Cancellation**:
  - Ticket count must be a whole integer $\ge 1$ and $\le$ `seatsAvailable`; invalid inputs never mutate inventory.
  - Past or already-started events cannot be booked.
  - Each booking snapshots `totalPrice = ticketPrice * tickets` at booking time, records `bookedAt`, and tracks `status` (`confirmed` / `cancelled`).
  - Only the booking owner can cancel, only before the event starts, and a booking cannot be cancelled twice; cancelling atomically restores seats to `seatsAvailable`.
- **Admin Console**:
  - Create, update, delete events, and expand capacity (`POST /api/events/:id/add-seats`).

---

## Screenshots

### 1. Authentication (Sign In, Register & Demo Access)
![Auth Screen](docs/screenshots/01-auth-screen.png)

### 2. Upcoming Events Dashboard & Search Filters
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Interactive Ticket Booking Modal
![Booking Modal](docs/screenshots/03-booking-modal.png)

### 4. My Bookings & One-Click Cancellation
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Console (Create, Edit, Delete & Add Seats)
![Admin Console](docs/screenshots/05-admin-console.png)

---

## Local Setup & Running Instructions

### Prerequisites
- **Node.js 22.5+** (tested on Node v26.7.0, uses built-in `node:sqlite`)
- **npm 10+**

### 1. Install Dependencies
```bash
npm --prefix backend install
npm --prefix frontend install
```

### 2. Configure Environment (Optional)
Copy `backend/.env.example` to `backend/.env` if you want to customize `PORT`, `JWT_SECRET`, or `DATABASE_PATH`:
```bash
cp backend/.env.example backend/.env
```
By default, the backend listens on `http://localhost:4000` and persists to `backend/data/events.sqlite`.

### 3. Seed Demo Data
Populate a default Admin account, a Demo User account, and 6 upcoming events:
```bash
npm run seed
```
Seeded credentials (also available as 1-click Demo buttons on the Sign In screen):
- **Demo User**: `user@stagepass.dev` / `User@123`
- **Demo Admin**: `admin@stagepass.dev` / `Admin@123`

### 4. Run Backend & Frontend Locally
Open two terminals from the repository root:

**Terminal 1 — Backend API (`http://localhost:4000`):**
```bash
npm run dev:backend
```

**Terminal 2 — Frontend SPA (`http://localhost:5173`):**
```bash
npm run dev:frontend
```
Then open `http://localhost:5173` in your browser.

---

## Running Tests & Reports

Run both backend and frontend test suites from the root:
```bash
npm test
```
Or run backend coverage and frontend tests individually:
```bash
npm --prefix backend run test:coverage
npm --prefix frontend test
npm --prefix frontend run build
```
Full test case breakdown and V8 coverage metrics are documented in [TEST_REPORT.md](TEST_REPORT.md).

---

## REST API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new `USER` account and receive a JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user/admin and receive a JWT |
| `GET` | `/api/events` | Protected | List all upcoming events (`?includePast=true` for Admin) |
| `GET` | `/api/events/search` | Protected | Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`, `q` |
| `POST` | `/api/events` | Admin | Create a new event (enforces unique `eventCode`) |
| `PUT` | `/api/events/:id` | Admin | Update event details (enforces unique `eventCode`) |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |
| `POST` | `/api/events/:id/add-seats` | Admin | Add seat capacity (`{ "seats": 50 }`) |
| `POST` | `/api/events/:id/book` | Protected | Book tickets (`{ "tickets": 2 }`) atomically |
| `GET` | `/api/bookings/me` | Protected | Retrieve logged-in user's booking history |
| `POST` | `/api/bookings/:id/cancel` | Protected | Cancel own booking before event starts and restore seats |

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini)**: Primary AI coding and verification assistant used throughout the assessment lifecycle inside the workspace.

### How I Used AI
1. **Architecture & Stack Alignment**: Evaluated the assessment requirements alongside the Software Craftsperson Apprentice job description and local toolchain to select a cohesive TypeScript + Express + file-backed SQLite + React + Tailwind CSS stack.
2. **TDD Red-Green-Refactor Execution**:
   - Authored failing Supertest integration suites (`tests/auth.test.ts`, `tests/events.test.ts`, `tests/bookings.test.ts`) and React Testing Library tests (`tests/App.test.tsx`) first, verified red test failures, then implemented repository/service/route layers and UI components to achieve green passes.
   - Added atomic `BEGIN IMMEDIATE` SQLite transaction handling in `BookingService` to prevent race conditions and seat overselling.
3. **Frontend Craft & Edge-Case Verification**:
   - Built the dark-slate Tailwind UI (`AuthScreen`, `SearchBar`, `EventCard`, `BookingModal`, `MyBookingsPage`, `AdminConsole`).
   - Verified the running application end-to-end with headless Microsoft Edge via Playwright, catching and fixing a missing favicon 404 and a 1-frame empty-state flash on login.
4. **Documentation & Transparency**:
   - Added `Co-authored-by: Gemini (Antigravity) <AI@users.noreply.github.com>` trailers to every AI-assisted commit and archived the unedited session transcript in `prompts/`.

### Reflection on AI Impact
Using AI inside a strict TDD loop accelerated boilerplate generation (Express wiring, Zod schemas, Tailwind layouts, test scaffolding) while keeping correctness anchored in failing-first specifications. Every generated layer was verified directly against real test executions, TypeScript builds, and live browser runs rather than accepted blindly—demonstrating that AI delivers the highest leverage when paired with disciplined engineering guardrails.
