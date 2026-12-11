import dns from 'node:dns';
dns.setDefaultResultOrder('ipv4first');

import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './configs/db.js';
import { clerkMiddleware } from '@clerk/express';
import { serve } from 'inngest/express';
import { inngest, functions } from './inngest/index.js';
import showRouter from './routes/showRoutes.js';
import bookingRouter from './routes/bookingRoutes.js';
import adminRouter from './routes/adminRoutes.js';
import userRouter from './routes/userRoutes.js';
import foodRouter from './routes/foodRoutes.js';
import reviewRouter from './routes/reviewRoutes.js';
import eventRouter, { organizerRouter } from './routes/eventRoutes.js';
import eventReviewRouter from './routes/eventReviewRoutes.js';
import { stripeWebhooks } from './controllers/stripeWebhooks.js';

const app = express();
const port = process.env.PORT || 3000;
const clerkAuth = clerkMiddleware();

const isPublicRoute = (req) => {
    if (req.method !== 'GET') {
        return false;
    }

    if (req.path === '/' || req.path === '/api/show/all') {
        return true;
    }

    // Show detail pages are public
    if (req.path.startsWith('/api/show/') && req.path !== '/api/show/now-playing') {
        return true;
    }

    // Food browsing is public — no login needed to view the menu
    if (req.path === '/api/food' || req.path.startsWith('/api/food/category/')) {
        return true;
    }

    if (req.path.startsWith('/api/reviews/')) {
        return true;
    }

    // Events are public for browsing; /api/event-reviews are public for reading
    if (req.path.startsWith('/api/events') && req.method === 'GET') {
        return true;
    }
    if (req.path.startsWith('/api/event-reviews/') && req.method === 'GET') {
        return true;
    }

    return false;
};

await connectDB();

app.use(async (req, res, next) => {
    await connectDB();
    next();
});

// Stripe Webhooks Route (must be before express.json() to get raw body)
app.use('/api/stripe', express.raw({ type: 'application/json' }), stripeWebhooks);

// Middleware
app.use(cors());
app.get('/', (req, res) => res.send('Server is Live!'));
app.use(express.json());
app.use((req, res, next) => {
    if (isPublicRoute(req)) {
        return next();
    }
    return clerkAuth(req, res, next);
});

// API Routes
app.use('/api/inngest', serve({ client: inngest, functions }));
app.use('/api/show', showRouter);
app.use('/api/booking', bookingRouter);
app.use('/api/admin', adminRouter);
app.use('/api/user', userRouter);
app.use('/api/food', foodRouter);
app.use('/api/reviews', reviewRouter);
app.use('/api/events', eventRouter);
app.use('/api/event-reviews', eventReviewRouter);
app.use('/api/organizer', organizerRouter);

app.get('/', (req, res) => {
    res.send('API Working');
});

// Global error handler
app.use((error, req, res, next) => {
    console.error(error);

    if (res.headersSent) {
        return next(error);
    }

    const message = error?.message || 'Internal server error';
    const isAuthError =
        message.toLowerCase().includes('clerk') ||
        message.toLowerCase().includes('auth') ||
        message.toLowerCase().includes('token') ||
        message.toLowerCase().includes('unauthorized');

    const statusCode = error?.status || error?.statusCode || (isAuthError ? 401 : 500);

    res.status(statusCode).json({
        success: false,
        message: isAuthError ? 'not authorized' : message,
    });
});

if (!process.env.VERCEL) {
    app.listen(port, () => console.log(`Server listening at http://localhost:${port}`));
}

export default app;
