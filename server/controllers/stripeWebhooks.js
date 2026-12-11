import stripe from "stripe";
import Booking from "../models/Booking.js";
import FoodItem from "../models/FoodItem.js";
import FoodOrder from "../models/FoodOrder.js";
import Event from "../models/Event.js";
import { inngest } from "../inngest/index.js";

// ---------------------------------------------------------------------------
// Helper: generate a short pickup code like "FB-4X9K"
// ---------------------------------------------------------------------------
const generatePickupCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous chars (0/O, 1/I)
    let code = "";
    for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return `FB-${code}`;
};

// ---------------------------------------------------------------------------
// Helper: generate a ticket code — prefix MB for movies, EVT for events
// ---------------------------------------------------------------------------
const generateTicketCode = (prefix = "MB") => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
    }
    return `${prefix}-${new Date().getFullYear()}-${code}`;
};

export const stripeWebhooks = async (request, response) => {
    const stripeInstance = new stripe(process.env.STRIPE_SECRET_KEY);
    const sig = request.headers["stripe-signature"];

    let event;

    try {
        event = stripeInstance.webhooks.constructEvent(
            request.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (error) {
        return response.status(400).send(`Webhook Error: ${error.message}`);
    }

    try {
        switch (event.type) {
            case "checkout.session.completed": {
                const session = event.data.object;
                const { bookingId, bookingType = 'movie', foodItems: foodItemsJson, eventId, ticketTypeId, quantity } = session.metadata;

                if (session.payment_status !== "paid" || !bookingId) break;

                const booking = await Booking.findById(bookingId);
                if (!booking || booking.isPaid) break;

                if (bookingType === 'event') {
                    // --- EVENT BOOKING ---
                    const ticketCode = generateTicketCode("EVT");
                    await Booking.findByIdAndUpdate(bookingId, {
                        isPaid: true,
                        paymentLink: "",
                        ticketCode,
                        ticketStatus: "active",
                    });

                    // Increment sold count on the ticket type
                    if (eventId && ticketTypeId) {
                        await Event.findOneAndUpdate(
                            { _id: eventId, "ticketTypes._id": ticketTypeId },
                            { $inc: { "ticketTypes.$.sold": parseInt(quantity || 1) } }
                        );
                    }

                    // Send event confirmation email
                    await inngest.send({
                        name: "app/event.booked",
                        data: { bookingId },
                    });
                } else {
                    // --- MOVIE BOOKING (existing flow) ---
                    await Booking.findByIdAndUpdate(bookingId, {
                        isPaid: true,
                        paymentLink: "",
                        ticketCode: generateTicketCode("MB"),
                        ticketStatus: "active"
                    });

                    // 2. Create FoodOrder (only if food was selected)
                    if (foodItemsJson && foodItemsJson.trim() !== "") {
                        await createFoodOrderFromMetadata(
                            foodItemsJson,
                            bookingId,
                            booking.user
                        );
                    }

                    // 3. Send confirmation email via Inngest
                    await inngest.send({
                        name: "app/show.booked",
                        data: { bookingId },
                    });
                }

                break;
            }

            case "payment_intent.succeeded": {
                const paymentIntent = event.data.object;
                const sessionList = await stripeInstance.checkout.sessions.list({
                    payment_intent: paymentIntent.id,
                });

                const session = sessionList.data[0];
                if (!session) break;

                const { bookingId, foodItems: foodItemsJson } = session.metadata;

                const booking = await Booking.findById(bookingId);
                if (!booking || booking.isPaid) break;

                await Booking.findByIdAndUpdate(bookingId, {
                    isPaid: true,
                    paymentLink: "",
                    ticketCode: generateTicketCode(),
                    ticketStatus: "active"
                });

                if (foodItemsJson && foodItemsJson.trim() !== "") {
                    await createFoodOrderFromMetadata(
                        foodItemsJson,
                        bookingId,
                        booking.user
                    );
                }

                await inngest.send({
                    name: "app/show.booked",
                    data: { bookingId },
                });

                break;
            }

            default:
                console.log("Unhandled event type:", event.type);
        }

        response.json({ received: true });
    } catch (err) {
        console.error("Webhook processing error:", err);
        response.status(500).send("Internal Server Error");
    }
};

// ---------------------------------------------------------------------------
// Internal: parse food metadata, look up DB prices (never trust client values),
// decrement stock, and create the FoodOrder.
// ---------------------------------------------------------------------------
export async function createFoodOrderFromMetadata(foodItemsJson, bookingId, userId) {
    try {
        const rawItems = JSON.parse(foodItemsJson); // [{ id, qty }]

        const orderItems = [];
        let subtotal = 0;

        for (const raw of rawItems) {
            const dbItem = await FoodItem.findById(raw.id);
            if (!dbItem || !dbItem.available) continue;

            const quantity = Math.max(1, parseInt(raw.qty, 10) || 1);

            // Snapshot name + price at time of confirmed order
            orderItems.push({
                foodItemId: dbItem._id,
                name: dbItem.name,
                price: dbItem.price,
                quantity,
            });

            subtotal += dbItem.price * quantity;

            // Decrement stock
            await FoodItem.findByIdAndUpdate(dbItem._id, {
                $inc: { stock: -quantity },
            });
        }

        if (orderItems.length === 0) return;

        await FoodOrder.create({
            userId,
            bookingId,
            items: orderItems,
            subtotal,
            status: "confirmed",
            pickupCode: generatePickupCode(),
            pickupStatus: "pending",
        });
    } catch (err) {
        // Log but don't crash the webhook — booking is already confirmed
        console.error("Error creating FoodOrder from webhook metadata:", err);
    }
}
