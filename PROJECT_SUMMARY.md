# AllStar Project Summary (Formerly MovieBook / QuickShow)

## What This App Is

**AllStar** is a comprehensive MERN-stack Entertainment & Event Booking Platform. It originated as a simple movie ticket booking application and has been scaled into a multi-vertical platform featuring food ordering, QR code ticketing, verified reviews, and a robust event management system.

**Tech Stack:**
- **Frontend:** React + Vite, TailwindCSS
- **Backend:** Express + MongoDB
- **Authentication:** Clerk (`@clerk/express`)
- **Payments:** Stripe Checkout & Webhooks
- **Background Jobs:** Inngest (Email workers, payment cleanup, sync jobs)
- **Emails:** Nodemailer (via Brevo SMTP)
- **External APIs:** TMDB for movie data lookup

---

## Phases Completed

### Phase 1: Food Delivery Integration
- **Food Management:** Admins can create and manage Food Items from the dashboard (`/admin/food`).
- **Booking Flow:** Users can add food items to their cart alongside movie tickets before Stripe checkout.
- **Data Integrity:** Food item prices are strictly fetched from the database during webhook confirmation, ignoring client-side values.
- **My Bookings Integration:** Users receive a `FB-XXXX` pickup code for food orders, visible right under their movie tickets.
- **Admin fulfillment:** Admins can view and manage live food orders (`/admin/food-orders`).

### Phase 2: Scanning & Review Architecture
- **QR Tickets:** Every booking generates a unique ticket code (`MB-YYYY-XXXXX` for movies) rendered as a scannable QR code on the frontend using `qrcode.react`.
- **Ticket Scanner:** Admins have a built-in scanner interface (`/admin/scanner`) to mark tickets as "used".
- **Verified Reviews:** A robust Review model allowing only users who have actually booked and paid for a movie to leave a 1-5 star rating and comment.
- **Email Delivery:** Inngest background workers generate styled HTML emails (including QR codes) and send them out upon Stripe payment confirmation.

### Phase 3: Event Booking System
- **New Vertical:** Added comprehensive `Event` and `EventSchedule` models supporting multiple `ticketTypes` (e.g., General, VIP) with independent capacities and prices.
- **Organizer Role:** Uses Clerk `publicMetadata` to safely grant 'organizer' privileges. Admins can promote standard users to organizers via `/admin/users`.
- **Organizer Dashboard:** Promoted users get access to `/organizer/events` where they can create events, manage schedules, and view Analytics (Tickets Sold, Revenue).
- **Event Booking Flow:** Separate unified booking logic handling multi-quantity event ticket selections, integrating seamlessly into the existing Stripe Checkout flow.
- **Event Reviews:** A completely independent `EventReview` model to prevent complex schema migrations from the movie reviews, maintaining stability.

### Branding Update
- The application was entirely rebranded to **AllStar**.
- New SVG/PNG logos integrated into all navigation bars.
- Hard-cropped custom Favicon deployed for maximum browser-tab visibility.

---

## Environment Variables

Create `client/.env`:
```env
VITE_CLERK_PUBLISHABLE_KEY=pk_test_or_live_...
VITE_BASE_URL=http://localhost:3000
VITE_TMDB_IMAGE_BASE_URL=https://image.tmdb.org/t/p/original
VITE_CURRENCY=₹
```

Create `server/.env`:
```env
MONGODB_URI=mongodb+srv://...
CLERK_PUBLISHABLE_KEY=pk_test_or_live_...
CLERK_SECRET_KEY=sk_test_or_live_...
TMDB_API_KEY=...
STRIPE_SECRET_KEY=sk_test_or_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
SENDER_EMAIL=verified-sender@example.com
INNGEST_EVENT_KEY=...
INNGEST_SIGNING_KEY=...
```

---

## Main Backend Routes

### Core
- `GET /` - Health route
- `POST /api/stripe` - Stripe webhook endpoint (Handles both `movie` and `event` bookings)
- `/api/inngest` - Inngest function endpoint

### Movies & Shows
- `GET /api/show/all` - Public list of movies with upcoming shows
- `GET /api/show/:movieId` - Public show dates/times for one movie
- `GET /api/booking/seats/:showId` - Occupied seats for a show

### Events (Phase 3)
- `GET /api/events` - Public event directory
- `GET /api/events/:id` - Event details and schedule
- `POST /api/events/:id/book` - Initialize Stripe checkout for event tickets

### User & Bookings
- `POST /api/booking/create` - Create movie/food booking and Stripe session
- `GET /api/booking/confirm-payment` - Local-dev fallback for confirming Stripe session
- `GET /api/user/bookings` - Current user's integrated bookings (Movies & Events)
- `GET /api/user/food-orders` - Current user's food orders

### Admin
- `GET /api/admin/users` - Fetch all Clerk users for role assignment
- `PATCH /api/admin/users/:id/role` - Promote user to `organizer`
- `POST /api/admin/scanner/verify` - Verify and redeem QR codes

### Organizer
- `POST /api/events` - Create event
- `GET /api/organizer/analytics` - Event ticket sales and revenue
- `GET /api/organizer/events` - Organizer's own event directory

---

## Suggested Next Steps (Future Roadmap)

1. **Phase 4: Advanced Analytics**
   - Incorporate chart visualization libraries (e.g. Recharts or Chart.js) into the Organizer Dashboard.
2. **Phase 5: AI Integration**
   - Leverage stored user metadata (favorites, past event bookings, and reviews) to feed an AI recommendation engine for personalized Movie and Event suggestions.
3. **Phase 6: Travel & Accommodation**
   - Expand the generic `Booking` architecture to accommodate Hotel and Bus bookings, creating a true all-in-one platform.
