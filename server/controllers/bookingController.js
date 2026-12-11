import { inngest } from "../inngest/index.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import FoodItem from "../models/FoodItem.js";
import stripe from "stripe";
import { createFoodOrderFromMetadata } from "./stripeWebhooks.js";

// ---------------------------------------------------------------------------
// Helper: check if all selected seats are free for the given show
// ---------------------------------------------------------------------------
const checkSeatsAvailability = async (showId, selectedSeats) => {
    try {
        const showData = await Show.findById(showId);
        if (!showData) return false;
        const isAnySeatTaken = selectedSeats.some((seat) => showData.occupiedSeats[seat]);
        return !isAnySeatTaken;
    } catch (error) {
        console.log(error.message);
        return false;
    }
};

// ---------------------------------------------------------------------------
// Helper: validate food items from DB and return enriched list + subtotal
// Prices are ALWAYS taken from DB — never trusted from the client.
// ---------------------------------------------------------------------------
const validateFoodItems = async (foodItems) => {
    const validated = [];
    let subtotal = 0;

    for (const item of foodItems) {
        const { foodItemId, quantity } = item;
        if (!foodItemId || !quantity || quantity < 1) continue;

        const dbItem = await FoodItem.findById(foodItemId);

        if (!dbItem) throw new Error(`Food item ${foodItemId} not found`);
        if (!dbItem.available) throw new Error(`"${dbItem.name}" is no longer available`);
        if (dbItem.stock < quantity) {
            throw new Error(`Not enough stock for "${dbItem.name}" (requested ${quantity}, available ${dbItem.stock})`);
        }

        validated.push({
            foodItemId: dbItem._id,
            name: dbItem.name,        // snapshot for display in Stripe / email
            price: dbItem.price,      // DB price — immutable reference
            quantity,
        });

        subtotal += dbItem.price * quantity;
    }

    return { validated, subtotal };
};

// ---------------------------------------------------------------------------
// POST /api/booking/create
// Accepts optional foodItems: [{ foodItemId, quantity }]
// ---------------------------------------------------------------------------
export const createBooking = async (req, res) => {
    try {
        const { userId } = req.auth();
        const { showId, selectedSeats, foodItems = [] } = req.body;
        const { origin } = req.headers;

        // 1. Validate seat availability
        const isAvailable = await checkSeatsAvailability(showId, selectedSeats);
        if (!isAvailable) {
            return res.json({ success: false, message: "Selected seats are not available." });
        }

        // 2. Get show details
        const showData = await Show.findById(showId).populate("movie");

        // 3. Validate food items (DB lookup — client prices ignored)
        let validatedFood = { validated: [], subtotal: 0 };
        if (foodItems && foodItems.length > 0) {
            validatedFood = await validateFoodItems(foodItems);
        }

        const ticketTotal = showData.showPrice * selectedSeats.length;
        const grandTotal = ticketTotal + validatedFood.subtotal;

        // 4. Create booking (isPaid: false)
        const booking = await Booking.create({
            user: userId,
            show: showId,
            amount: grandTotal,
            bookedSeats: selectedSeats,
        });

        // 5. Mark seats as temporarily occupied
        selectedSeats.forEach((seat) => {
            showData.occupiedSeats[seat] = userId;
        });
        showData.markModified("occupiedSeats");
        await showData.save();

        // 6. Build purchasableItems array (generic — extensible for future phases)
        //    Phase 2 can add: { type: 'event_tickets', label: ..., amount: ... }
        //    Phase 3 can add: { type: 'travel', label: ..., amount: ... }
        const purchasableItems = [
            {
                type: "movie_tickets",
                label: showData.movie.title,
                description: `${selectedSeats.length} seat(s): ${selectedSeats.join(", ")}`,
                amount: ticketTotal,
            },
        ];

        if (validatedFood.subtotal > 0) {
            const foodSummary = validatedFood.validated
                .map((f) => `${f.quantity}x ${f.name}`)
                .join(", ");
            purchasableItems.push({
                type: "food",
                label: "Food & Beverages",
                description: foodSummary,
                amount: validatedFood.subtotal,
            });
        }

        // 7. Convert purchasableItems → Stripe line_items (generic mapping)
        const line_items = purchasableItems.map((item) => ({
            price_data: {
                currency: "inr",
                product_data: {
                    name: item.label,
                    ...(item.description ? { description: item.description } : {}),
                },
                unit_amount: Math.floor(item.amount) * 100,
            },
            quantity: 1,
        }));

        // 8. Create Stripe session
        //    foodItems stored compactly: only IDs + quantities (no client prices)
        //    Webhook re-fetches DB prices at confirmation time.
        const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);

        const session = await stripeInstance.checkout.sessions.create({
            success_url: `${origin}/loading/my-bookings?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/my-bookings`,
            line_items,
            mode: "payment",
            metadata: {
                bookingId: booking._id.toString(),
                // Compact JSON — only IDs + quantities (stays within Stripe 500-char limit)
                foodItems: validatedFood.validated.length > 0
                    ? JSON.stringify(
                          validatedFood.validated.map((f) => ({
                              id: f.foodItemId.toString(),
                              qty: f.quantity,
                          }))
                      )
                    : "",
            },
            expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 minutes
        });

        booking.paymentLink = session.url;
        await booking.save();

        // 9. Schedule Inngest cleanup job (existing logic — handles seat release if unpaid)
        await inngest.send({
            name: "app/checkpayment",
            data: { bookingId: booking._id.toString() },
        });

        res.json({ success: true, url: session.url });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// GET /api/booking/confirm-payment?session_id=...
// ---------------------------------------------------------------------------
export const confirmBookingPayment = async (req, res) => {
    try {
        const { session_id } = req.query;
        const { userId } = req.auth();

        if (!session_id) {
            return res.status(400).json({ success: false, message: "Missing session id" });
        }

        const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
        const session = await stripeInstance.checkout.sessions.retrieve(session_id);

        if (session.payment_status !== "paid") {
            return res.json({ success: false, message: "Payment is not complete yet" });
        }

        const bookingId = session.metadata?.bookingId;
        if (!bookingId) {
            return res.json({ success: false, message: "Missing booking reference" });
        }

        const booking = await Booking.findById(bookingId);
        if (!booking) {
            return res.json({ success: false, message: "Booking not found" });
        }

        if (booking.user !== userId) {
            return res.status(403).json({ success: false, message: "not authorized" });
        }

        if (booking.isPaid) {
            return res.json({ success: true, message: "Payment already confirmed" });
        }

        // Generate Ticket Code
        const generateTicketCode = (prefix) => {
            const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
            let code = "";
            for (let i = 0; i < 6; i++) {
                code += chars[Math.floor(Math.random() * chars.length)];
            }
            return `${prefix}-${new Date().getFullYear()}-${code}`;
        };

        const bookingType = session.metadata?.bookingType || 'movie';

        booking.isPaid = true;
        booking.paymentLink = "";
        if (!booking.ticketCode) {
            booking.ticketCode = generateTicketCode(bookingType === 'event' ? "EVT" : "MB");
            booking.ticketStatus = "active";
        }
        await booking.save();

        if (bookingType === 'event') {
            const { eventId, ticketTypeId, quantity } = session.metadata;
            if (eventId && ticketTypeId) {
                // Inline import to avoid circular dependency issues if any, or just use the mongoose model
                const EventModel = (await import("../models/Event.js")).default;
                await EventModel.findOneAndUpdate(
                    { _id: eventId, "ticketTypes._id": ticketTypeId },
                    { $inc: { "ticketTypes.$.sold": parseInt(quantity || 1) } }
                );
            }

            await inngest.send({
                name: "app/event.booked",
                data: { bookingId: booking._id.toString() },
            });
        } else {
            // Also handle FoodOrder creation if webhook didn't run
            const foodItemsJson = session.metadata?.foodItems;
            if (foodItemsJson && foodItemsJson.trim() !== "") {
                try {
                    await createFoodOrderFromMetadata(
                        foodItemsJson,
                        booking._id.toString(),
                        booking.user
                    );
                } catch (err) {
                    console.error("Food order creation failed in confirmBookingPayment:", err);
                }
            }

            await inngest.send({
                name: "app/show.booked",
                data: { bookingId: booking._id.toString() },
            });
        }

        return res.json({ success: true, message: "Payment confirmed" });
    } catch (error) {
        console.log(error.message);
        return res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// GET /api/booking/seats/:showId
// ---------------------------------------------------------------------------
export const getOccupiedSeats = async (req, res) => {
    try {
        const { showId } = req.params;
        const showData = await Show.findById(showId);
        const occupiedSeats = Object.keys(showData.occupiedSeats);
        res.json({ success: true, occupiedSeats });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
