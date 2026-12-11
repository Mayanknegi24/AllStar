# AllStar — Entertainment, Movies, Food & Event Booking Platform

**AllStar** is a full-stack MERN web application for booking movie tickets with seat selection, ordering snacks & beverages, discovering and registering for live/campus events, verifying entry via QR codes, and powering discovery and event creation with **Google Gemini AI**.

- **Live Frontend:** https://allstar-web-lime.vercel.app
- **Live Backend API:** https://allstar-api.vercel.app

---

## Key Features

### Movies, Trailers & Seat Booking
- Browse now-showing movies powered by TMDB metadata (`genres`, `casts`, `runtime`, ratings).
- **Watch Trailer Modal:** Preview official YouTube trailers directly from Movie Cards, Movie Details, and Seat Selection before checkout (cached on the `Movie` model).
- Interactive 90-seat theater layout (`A–J`) with temporary seat locking and automatic 10-minute release via Inngest if payment is abandoned.

### Food & Beverage Ordering
- Add cinema snacks & drinks right after seat selection (`/food/:showId`).
- Server-side price and stock validation during Stripe checkout (`FoodItem` & `FoodOrder`), generating `FB-XXXX` snack pickup codes.

### QR Ticketing, Entry Scanner & Verified Reviews
- Unique ticket codes (`MB-` / `EVT-`) rendered as scannable QR codes in **My Bookings** and emailed via Inngest + Nodemailer.
- Admin **Ticket Scanner** (`/admin/scanner`) validates and marks tickets as `used` to prevent duplicate entry.
- Verified movie and event reviews restricted to confirmed ticket buyers, with Admin moderation.

### Events & Organizer Portal
- Public event directory (`/events`) supporting **Concert**, **College Fest**, **Workshop**, **Seminar**, and **Sports Event** categories with multi-tier ticket pricing (`ticketTypes`), capacity tracking, and schedules.
- Admin user management (`/admin/users`) promotes users to `organizer` via Clerk `publicMetadata.role`.
- Organizers manage events, schedules, and ticket/revenue analytics under `/organizer/*`.

### Gemini AI Layer
- **Personalized Movie Recommendations (`GET /api/user/recommendations`):** Ranks active movies using favorites, paid bookings, and review ratings (`gemini-3-flash-preview` with content-based scoring fallback).
- **AI Movie Mood Concierge (`POST /api/show/mood-recommend`):** Type any mood or budget constraint (e.g., *"scary dark night with friends"* or *"Movies under ₹200"*) to get tailored recommendations.
- **Organizer AI Event Assistant (`POST /api/organizer/ai-suggest`):** Auto-fills event title, description, category, venue, city, capacity, INR ticket tiers, and schedule from a single prompt.

### Light & Dark Mode
- Persistent theme toggle (`allstar-theme` in `localStorage`) across Customer, Admin, and Organizer interfaces with a dedicated Light Mode color palette.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router v7, Clerk (`@clerk/clerk-react`), `lucide-react`, `react-hot-toast`, `react-qr-code`
- **Backend:** Node.js, Express 5, MongoDB Atlas & Mongoose 8, Clerk (`@clerk/express`), Stripe Checkout & Webhooks, Inngest, Nodemailer, TMDB API, Google Gemini API

---

## Local Development Setup

### 1. Install Dependencies
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment Variables

Create `server/.env`:
```env
MONGODB_URI=mongodb+srv://...
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
TMDB_API_KEY=...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
SENDER_EMAIL=...
INNGEST_EVENT_KEY=...
INNGEST_SIGNING_KEY=...
GEMINI_API_KEY=...
```

Create `client/.env`:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_BASE_URL=http://localhost:3000
VITE_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p/original
VITE_CURRENCY=₹
```

### 3. Run Locally
```bash
# Terminal 1 (Backend - http://localhost:3000)
cd server
npm run server

# Terminal 2 (Frontend - http://localhost:5173)
cd client
npm run dev
```

---

## Project Structure

```text
MovieBook-main/
├── client/                 # React + Vite frontend (deployed to allstar-web)
│   ├── public/             # Static assets & favicon
│   └── src/
│       ├── components/     # Navbar, ThemeToggle, TrailerModal, RecommendedSection, Cards
│       ├── context/        # AppContext (auth, theme, global shows, recommendations)
│       └── pages/          # Public, Admin (/admin/*), and Organizer (/organizer/*) pages
└── server/                 # Express 5 + Mongoose backend (deployed to allstar-api)
    ├── configs/            # MongoDB connection, Gemini AI client, Nodemailer
    ├── controllers/        # Movies, Bookings, Food, Events, Reviews, Admin, AI
    ├── inngest/            # Background sync, 10-min seat release & email jobs
    ├── middleware/         # Clerk Admin & Organizer role guards
    ├── models/             # 10 Mongoose schemas
    └── routes/             # REST API route definitions
```
