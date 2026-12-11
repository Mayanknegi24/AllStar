import { Inngest } from "inngest";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";
import FoodItem from "../models/FoodItem.js";
import FoodOrder from "../models/FoodOrder.js";
import Event from "../models/Event.js";
import sendEmail from "../configs/nodeMailer.js";
import QRCode from "qrcode";

// Create a client to send and receive events
export const inngest = new Inngest({ id: "movie-ticket-booking" });

// Inngest Function to save user data to a database
const syncUserCreation = inngest.createFunction(
    { id: "sync-user-from-clerk" },
    { event: "clerk/user.created" },
    async ({ event }) => {
        const { id, first_name, last_name, email_addresses, image_url } = event.data;
        const userData = {
            _id: id,
            email: email_addresses[0].email_address,
            name: first_name + " " + last_name,
            image: image_url,
        };
        await User.create(userData);
    }
);

// Inngest Function to delete user from database
const syncUserDeletion = inngest.createFunction(
    { id: "delete-user-with-clerk" },
    { event: "clerk/user.deleted" },
    async ({ event }) => {
        const { id } = event.data;
        await User.findByIdAndDelete(id);
    }
);

// Inngest Function to update user data in database
const syncUserUpdation = inngest.createFunction(
    { id: "update-user-from-clerk" },
    { event: "clerk/user.updated" },
    async ({ event }) => {
        const { id, first_name, last_name, email_addresses, image_url } = event.data;
        const userData = {
            _id: id,
            email: email_addresses[0].email_address,
            name: first_name + " " + last_name,
            image: image_url,
        };
        await User.findByIdAndUpdate(id, userData);
    }
);

// Inngest Function to cancel booking and release seats if payment not made within 10 minutes
const releaseSeatsAndDeleteBooking = inngest.createFunction(
    { id: "release-seats-delete-booking" },
    { event: "app/checkpayment" },
    async ({ event, step }) => {
        const tenMinutesLater = new Date(Date.now() + 10 * 60 * 1000);
        await step.sleepUntil("wait-for-10-minutes", tenMinutesLater);

        await step.run("check-payment-status", async () => {
            const bookingId = event.data.bookingId;
            const booking = await Booking.findById(bookingId);

            if (!booking) return; // Already deleted or not found

            // If payment is not made, release seats and delete booking
            // FoodOrder is NOT created before payment, so no food cleanup needed
            if (!booking.isPaid) {
                const show = await Show.findById(booking.show);
                if (show) {
                    booking.bookedSeats.forEach((seat) => {
                        delete show.occupiedSeats[seat];
                    });
                    show.markModified("occupiedSeats");
                    await show.save();
                }
                await Booking.findByIdAndDelete(booking._id);
            }
        });
    }
);

// ---------------------------------------------------------------------------
// Inngest Function to send booking confirmation email
// Extended to include food order details if a food order was placed.
// A single email contains: movie details + seats + food items + pickup code.
// ---------------------------------------------------------------------------
const sendBookingConfirmationEmail = inngest.createFunction(
    { id: "send-booking-confirmation-email" },
    { event: "app/show.booked" },
    async ({ event }) => {
        const { bookingId } = event.data;

        const booking = await Booking.findById(bookingId)
            .populate({
                path: "show",
                populate: { path: "movie", model: "Movie" },
            })
            .populate("user");

        if (!booking || !booking.user || !booking.show) return;

        // Look for a food order linked to this booking (created by the Stripe webhook)
        const foodOrder = await FoodOrder.findOne({ bookingId });

        // Generate Ticket QR Code
        let qrDataUri = "";
        if (booking.ticketCode) {
            try {
                qrDataUri = await QRCode.toDataURL(JSON.stringify({ ticketCode: booking.ticketCode }));
            } catch (err) {
                console.error("Failed to generate QR code for email", err);
            }
        }

        const ticketSectionHtml = booking.ticketCode
            ? `
                <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />
                <p><strong>🎟️ Entry Ticket</strong></p>
                <div style="text-align: center; margin-top: 12px;">
                    ${qrDataUri ? `<img src="${qrDataUri}" alt="Ticket QR Code" style="width: 150px; height: 150px; border-radius: 8px; border: 4px solid white;" />` : ''}
                    <p style="margin: 8px 0 0; font-family: monospace; font-size: 18px; color: #F84565;">${booking.ticketCode}</p>
                    <p style="margin: 4px 0 0; font-size: 12px; color: #aaa;">Scan this at the cinema entrance.</p>
                </div>
              `
            : "";

        // Build food section HTML — only if a food order exists
        let foodSectionHtml = "";
        if (foodOrder && foodOrder.items.length > 0) {
            const currency = "₹";
            const itemRows = foodOrder.items
                .map(
                    (item) =>
                        `<tr>
                            <td style="padding: 4px 0;">${item.quantity}x ${item.name}</td>
                            <td style="padding: 4px 0; text-align: right;">${currency}${item.price * item.quantity}</td>
                        </tr>`
                )
                .join("");

            foodSectionHtml = `
                <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />
                <p><strong>🍿 Food & Beverages</strong></p>
                <table style="width: 100%; font-size: 14px; color: #ccc;">
                    <tbody>${itemRows}</tbody>
                    <tfoot>
                        <tr>
                            <td style="padding-top: 8px; font-weight: bold; color: white;">Food Total</td>
                            <td style="padding-top: 8px; text-align: right; font-weight: bold; color: white;">${currency}${foodOrder.subtotal}</td>
                        </tr>
                    </tfoot>
                </table>
                <div style="margin-top: 16px; padding: 12px; background: #1a1a2e; border: 1px solid #F84565; border-radius: 8px; text-align: center;">
                    <p style="margin: 0; font-size: 12px; color: #aaa;">Show this code at the snack counter</p>
                    <p style="margin: 8px 0 0; font-size: 24px; font-weight: bold; letter-spacing: 4px; color: #F84565;">${foodOrder.pickupCode}</p>
                </div>`;
        }

        // Grand total line
        const currency = "₹";
        const grandTotalHtml = foodOrder
            ? `<hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />
               <p style="font-size: 16px; font-weight: bold;">Grand Total: ${currency}${booking.amount}</p>`
            : "";

        await sendEmail({
            to: booking.user.email,
            subject: `Booking Confirmed: "${booking.show.movie.title}" 🎟️`,
            body: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; color: white; background: #09090B; padding: 24px; border-radius: 12px; max-width: 520px;">
                    <h2 style="color: #F84565; margin-bottom: 4px;">Booking Confirmed! 🎉</h2>
                    <p>Hi <strong>${booking.user.name}</strong>, your booking is confirmed.</p>

                    <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />

                    <p><strong>🍿 Movie</strong></p>
                    <p style="font-size: 18px; font-weight: bold; color: #F84565;">${booking.show.movie.title}</p>
                    <p style="color: #aaa; margin: 0;">
                        <strong>Date:</strong> ${new Date(booking.show.showDateTime).toLocaleDateString("en-US", { timeZone: "Asia/Kolkata", weekday: "short", year: "numeric", month: "short", day: "numeric" })}<br/>
                        <strong>Time:</strong> ${new Date(booking.show.showDateTime).toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}<br/>
                        <strong>Seats:</strong> ${booking.bookedSeats.join(", ")}<br/>
                        <strong>Tickets:</strong> ${currency}${booking.bookedSeats.length > 0 ? booking.amount - (foodOrder?.subtotal || 0) : booking.amount}
                    </p>

                    ${ticketSectionHtml}
                    ${foodSectionHtml}
                    ${grandTotalHtml}

                    <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />
                    <p style="color: #aaa; font-size: 13px;">Enjoy the show! 🍿<br/>— QuickShow Team</p>
                </div>
            `,
        });
    }
);

// Inngest Function to send reminders (8-hourly cron)
const sendShowReminders = inngest.createFunction(
    { id: "send-show-reminders" },
    { cron: "0 */8 * * *" },
    async ({ step }) => {
        const now = new Date();
        const in8Hours = new Date(now.getTime() + 8 * 60 * 60 * 1000);
        const windowStart = new Date(in8Hours.getTime() - 10 * 60 * 1000);

        const reminderTasks = await step.run("prepare-reminder-tasks", async () => {
            // Note: uses showDateTime (corrected from showTime — was a bug in original)
            const shows = await Show.find({
                showDateTime: { $gte: windowStart, $lte: in8Hours },
            }).populate("movie");

            const tasks = [];

            for (const show of shows) {
                if (!show.movie || !show.occupiedSeats) continue;

                const userIds = [...new Set(Object.values(show.occupiedSeats))];
                if (userIds.length === 0) continue;

                const users = await User.find({ _id: { $in: userIds } }).select("name email");

                for (const user of users) {
                    tasks.push({
                        userEmail: user.email,
                        userName: user.name,
                        movieTitle: show.movie.title,
                        showDateTime: show.showDateTime,
                    });
                }
            }
            return tasks;
        });

        if (reminderTasks.length === 0) {
            return { sent: 0, message: "No reminders to send." };
        }

        const results = await step.run("send-all-reminders", async () => {
            return await Promise.allSettled(
                reminderTasks.map((task) =>
                    sendEmail({
                        to: task.userEmail,
                        subject: `Reminder: Your movie "${task.movieTitle}" starts soon!`,
                        body: `
                            <div style="font-family: Arial, sans-serif; padding: 20px;">
                                <h2>Hello ${task.userName},</h2>
                                <p>This is a quick reminder that your movie:</p>
                                <h3 style="color: #F84565;">"${task.movieTitle}"</h3>
                                <p>
                                    is scheduled for <strong>${new Date(task.showDateTime).toLocaleDateString("en-US", { timeZone: "Asia/Kolkata" })}</strong> at
                                    <strong>${new Date(task.showDateTime).toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata" })}</strong>.
                                </p>
                                <p>It starts in approximately <strong>8 hours</strong> — make sure you're ready!</p>
                                <br/>
                                <p>Enjoy the show!<br/>QuickShow Team</p>
                            </div>`,
                    })
                )
            );
        });

        const sent = results.filter((r) => r.status === "fulfilled").length;
        const failed = results.length - sent;

        return { sent, failed, message: `Sent ${sent} reminder(s), ${failed} failed.` };
    }
);

// Inngest Function to send notifications when a new show is added
const sendNewShowNotifications = inngest.createFunction(
    { id: "send-new-show-notifications" },
    { event: "app/show.added" },
    async ({ event }) => {
        const { movieTitle } = event.data;

        const users = await User.find({});

        for (const user of users) {
            await sendEmail({
                to: user.email,
                subject: `🎬 New Show Added: ${movieTitle}`,
                body: `
                    <div style="font-family: Arial, sans-serif; padding: 20px;">
                        <h2>Hi ${user.name},</h2>
                        <p>We've just added a new show to our library:</p>
                        <h3 style="color: #F84565;">"${movieTitle}"</h3>
                        <p>Visit our website to book your seats!</p>
                        <br/>
                        <p>Thanks,<br/>QuickShow Team</p>
                    </div>`,
            });
        }

        return { message: "Notifications sent." };
    }
);

// ---------------------------------------------------------------------------
// Inngest Function to send event booking confirmation email
// ---------------------------------------------------------------------------
const sendEventConfirmationEmail = inngest.createFunction(
    { id: "send-event-confirmation-email" },
    { event: "app/event.booked" },
    async ({ event }) => {
        const { bookingId } = event.data;

        const booking = await Booking.findById(bookingId)
            .populate("user");

        if (!booking || !booking.user || !booking.eventId) return;

        const eventDoc = await Event.findById(booking.eventId);
        if (!eventDoc) return;

        // Generate QR code
        let qrDataUri = "";
        if (booking.ticketCode) {
            try {
                qrDataUri = await QRCode.toDataURL(JSON.stringify({ ticketCode: booking.ticketCode }));
            } catch (err) {
                console.error("Failed to generate QR for event email", err);
            }
        }

        const dateStr = new Date(eventDoc.eventDateTime).toLocaleDateString("en-US", {
            timeZone: "Asia/Kolkata", weekday: "long", year: "numeric", month: "long", day: "numeric"
        });
        const timeStr = new Date(eventDoc.eventDateTime).toLocaleTimeString("en-US", {
            timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit"
        });

        const currency = "₹";

        await sendEmail({
            to: booking.user.email,
            subject: `Booking Confirmed: "${eventDoc.title}" 🎟️`,
            body: `
                <div style="font-family: Arial, sans-serif; line-height: 1.6; color: white; background: #09090B; padding: 24px; border-radius: 12px; max-width: 520px;">
                    <h2 style="color: #F84565; margin-bottom: 4px;">You're Going! 🎉</h2>
                    <p>Hi <strong>${booking.user.name}</strong>, your event booking is confirmed.</p>

                    <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />

                    <p><strong>🎪 Event</strong></p>
                    <p style="font-size: 18px; font-weight: bold; color: #F84565;">${eventDoc.title}</p>
                    <p style="color: #aaa; margin: 0;">
                        <strong>Category:</strong> ${eventDoc.category}<br/>
                        <strong>Date:</strong> ${dateStr}<br/>
                        <strong>Time:</strong> ${timeStr}<br/>
                        <strong>Venue:</strong> ${eventDoc.venue}, ${eventDoc.city}<br/>
                        <strong>Quantity:</strong> ${booking.quantity} ticket(s)<br/>
                        <strong>Total:</strong> ${currency}${booking.amount}
                    </p>

                    <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />
                    <p><strong>🎟️ Entry Ticket</strong></p>
                    <div style="text-align: center; margin-top: 12px;">
                        ${qrDataUri ? `<img src="${qrDataUri}" alt="Ticket QR Code" style="width: 150px; height: 150px; border-radius: 8px; border: 4px solid white;" />` : ''}
                        <p style="margin: 8px 0 0; font-family: monospace; font-size: 18px; color: #F84565;">${booking.ticketCode}</p>
                        <p style="margin: 4px 0 0; font-size: 12px; color: #aaa;">Show this QR at the event entrance.</p>
                    </div>

                    <hr style="border: none; border-top: 1px solid #333; margin: 16px 0;" />
                    <p style="color: #aaa; font-size: 13px;">Have a great time! 🎉<br/>— QuickShow Team</p>
                </div>
            `,
        });
    }
);

export const functions = [
    syncUserCreation,
    syncUserDeletion,
    syncUserUpdation,
    releaseSeatsAndDeleteBooking,
    sendBookingConfirmationEmail,
    sendEventConfirmationEmail,
    sendShowReminders,
    sendNewShowNotifications,
];