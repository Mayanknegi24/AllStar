import Event from "../models/Event.js";
import EventSchedule from "../models/EventSchedule.js";
import Booking from "../models/Booking.js";
import stripe from "stripe";
import { inngest } from "../inngest/index.js";

// ---------------------------------------------------------------------------
// Helper: generate EVT ticket code
// ---------------------------------------------------------------------------
const generateEventTicketCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return `EVT-${new Date().getFullYear()}-${code}`;
};

// ---------------------------------------------------------------------------
// PUBLIC: GET /api/events
// ---------------------------------------------------------------------------
export const getAllEvents = async (req, res) => {
    try {
        const { category } = req.query;
        const filter = { status: 'published' };
        if (category) filter.category = category;

        const events = await Event.find(filter).sort({ eventDateTime: 1 });

        // Add availableSeats to each event
        const eventsWithSeats = events.map(e => {
            const obj = e.toObject({ virtuals: true });
            return obj;
        });

        res.json({ success: true, events: eventsWithSeats });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// PUBLIC: GET /api/events/category/:category
// ---------------------------------------------------------------------------
export const getEventsByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const events = await Event.find({ status: 'published', category }).sort({ eventDateTime: 1 });
        res.json({ success: true, events });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// PUBLIC: GET /api/events/:id
// ---------------------------------------------------------------------------
export const getEventById = async (req, res) => {
    try {
        const event = await Event.findById(req.params.id);
        if (!event) return res.json({ success: false, message: "Event not found" });

        const schedule = await EventSchedule.find({ eventId: req.params.id }).sort({ startTime: 1 });

        const eventObj = event.toObject({ virtuals: true });

        res.json({ success: true, event: eventObj, schedule });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ORGANIZER: POST /api/events — create event
// ---------------------------------------------------------------------------
export const createEvent = async (req, res) => {
    try {
        const organizerId = req.auth().userId;
        const { title, description, category, venue, city, image, eventDateTime, ticketTypes, capacity, status } = req.body;

        if (!ticketTypes || ticketTypes.length === 0) {
            return res.json({ success: false, message: "At least one ticket type is required." });
        }

        const event = await Event.create({
            title, description, category, venue, city, image,
            eventDateTime,
            ticketTypes,
            capacity,
            organizerId,
            status: status || 'draft',
        });

        res.json({ success: true, event, message: "Event created successfully!" });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ORGANIZER: PUT /api/events/:id — update event
// ---------------------------------------------------------------------------
export const updateEvent = async (req, res) => {
    try {
        const organizerId = req.auth().userId;
        const event = await Event.findById(req.params.id);

        if (!event) return res.json({ success: false, message: "Event not found" });
        if (event.organizerId !== organizerId) {
            return res.status(403).json({ success: false, message: "Not your event." });
        }

        const allowedFields = ['title', 'description', 'category', 'venue', 'city', 'image', 'eventDateTime', 'ticketTypes', 'capacity', 'status'];
        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) event[field] = req.body[field];
        });

        await event.save();
        res.json({ success: true, event, message: "Event updated successfully!" });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ORGANIZER: DELETE /api/events/:id — delete event
// ---------------------------------------------------------------------------
export const deleteEvent = async (req, res) => {
    try {
        const organizerId = req.auth().userId;
        const event = await Event.findById(req.params.id);

        if (!event) return res.json({ success: false, message: "Event not found" });
        if (event.organizerId !== organizerId) {
            return res.status(403).json({ success: false, message: "Not your event." });
        }
        if (event.status === 'completed') {
            return res.json({ success: false, message: "Cannot delete a completed event." });
        }

        await Event.findByIdAndDelete(req.params.id);
        await EventSchedule.deleteMany({ eventId: req.params.id });

        res.json({ success: true, message: "Event deleted." });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// BOOKING: POST /api/events/:id/book
// ---------------------------------------------------------------------------
export const bookEvent = async (req, res) => {
    try {
        const userId = req.auth().userId;
        const { ticketTypeId, quantity = 1 } = req.body;
        const { origin } = req.headers;

        const event = await Event.findById(req.params.id);
        if (!event || event.status !== 'published') {
            return res.json({ success: false, message: "Event is not available for booking." });
        }

        // Find ticket type
        const ticketType = event.ticketTypes.id(ticketTypeId);
        if (!ticketType) return res.json({ success: false, message: "Invalid ticket type." });

        // Check availability
        if (ticketType.sold + quantity > ticketType.capacity) {
            return res.json({ success: false, message: `Only ${ticketType.capacity - ticketType.sold} tickets remaining for "${ticketType.name}".` });
        }

        const amount = ticketType.price * quantity;

        // Create pending booking
        const booking = await Booking.create({
            user: userId,
            amount,
            bookedSeats: [],
            bookingType: 'event',
            eventId: event._id.toString(),
            quantity,
        });

        // Create Stripe session
        const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
        const session = await stripeInstance.checkout.sessions.create({
            success_url: `${origin}/loading/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/events/${event._id}`,
            line_items: [{
                price_data: {
                    currency: 'inr',
                    product_data: {
                        name: `${event.title} — ${ticketType.name}`,
                        description: `${event.venue}, ${event.city} | ${new Date(event.eventDateTime).toLocaleDateString('en-IN')}`,
                    },
                    unit_amount: Math.floor(ticketType.price) * 100,
                },
                quantity,
            }],
            mode: 'payment',
            metadata: {
                bookingId: booking._id.toString(),
                bookingType: 'event',
                eventId: event._id.toString(),
                ticketTypeId: ticketTypeId.toString(),
                ticketTypeName: ticketType.name,
                quantity: quantity.toString(),
            },
            expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
        });

        booking.paymentLink = session.url;
        await booking.save();

        // Schedule cleanup job
        await inngest.send({
            name: "app/checkpayment",
            data: { bookingId: booking._id.toString() },
        });

        res.json({ success: true, url: session.url });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// SCHEDULE: POST /api/events/:id/schedule
// ---------------------------------------------------------------------------
export const addScheduleItem = async (req, res) => {
    try {
        const { title, description, startTime, endTime } = req.body;
        const item = await EventSchedule.create({
            eventId: req.params.id,
            title, description, startTime, endTime,
        });
        res.json({ success: true, item });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// SCHEDULE: GET /api/events/:id/schedule
// ---------------------------------------------------------------------------
export const getSchedule = async (req, res) => {
    try {
        const schedule = await EventSchedule.find({ eventId: req.params.id }).sort({ startTime: 1 });
        res.json({ success: true, schedule });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ORGANIZER: GET /api/organizer/analytics
// ---------------------------------------------------------------------------
export const getOrganizerAnalytics = async (req, res) => {
    try {
        const organizerId = req.auth().userId;
        const events = await Event.find({ organizerId });

        let totalTicketsSold = 0;
        let totalRevenue = 0;
        let totalRemaining = 0;

        const eventStats = events.map(event => {
            const sold = event.ticketTypes.reduce((sum, t) => sum + (t.sold || 0), 0);
            const revenue = event.ticketTypes.reduce((sum, t) => sum + (t.sold || 0) * t.price, 0);
            const remaining = event.capacity - sold;

            totalTicketsSold += sold;
            totalRevenue += revenue;
            totalRemaining += remaining;

            return {
                _id: event._id,
                title: event.title,
                category: event.category,
                status: event.status,
                eventDateTime: event.eventDateTime,
                capacity: event.capacity,
                sold,
                remaining,
                revenue,
            };
        });

        // Sort by sold desc
        eventStats.sort((a, b) => b.sold - a.sold);

        res.json({
            success: true,
            summary: {
                totalEvents: events.length,
                totalTicketsSold,
                totalRevenue,
                totalRemaining,
            },
            events: eventStats,
        });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ORGANIZER: GET /api/organizer/events — own events list
// ---------------------------------------------------------------------------
export const getOrganizerEvents = async (req, res) => {
    try {
        const organizerId = req.auth().userId;
        const events = await Event.find({ organizerId }).sort({ createdAt: -1 });
        const eventsWithStats = events.map(event => {
            const sold = event.ticketTypes.reduce((sum, t) => sum + (t.sold || 0), 0);
            return { ...event.toObject({ virtuals: true }), sold };
        });
        res.json({ success: true, events: eventsWithStats });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

