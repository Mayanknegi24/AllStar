import EventReview from "../models/EventReview.js";
import Booking from "../models/Booking.js";

// ---------------------------------------------------------------------------
// POST /api/event-reviews
// ---------------------------------------------------------------------------
export const createEventReview = async (req, res) => {
    try {
        const userId = req.auth().userId;
        const { eventId, rating, reviewText } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.json({ success: false, message: "Rating must be between 1 and 5." });
        }

        // Verify user has a paid event booking for this event
        const hasBooking = await Booking.exists({
            user: userId,
            bookingType: 'event',
            eventId,
            isPaid: true,
        });

        const verifiedViewer = !!hasBooking;
        if (!verifiedViewer) {
            return res.json({ success: false, message: "Only users who have booked this event can leave a review." });
        }

        // Upsert: one review per user per event
        const review = await EventReview.findOneAndUpdate(
            { user: userId, event: eventId },
            { rating, reviewText, verifiedViewer: true },
            { new: true, upsert: true }
        );

        res.json({ success: true, review, message: "Review submitted successfully!" });
    } catch (error) {
        console.error("Create event review error:", error);
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// GET /api/event-reviews/:eventId
// ---------------------------------------------------------------------------
export const getEventReviews = async (req, res) => {
    try {
        const { eventId } = req.params;
        const reviews = await EventReview.find({ event: eventId })
            .populate('user', 'name image')
            .sort({ createdAt: -1 });

        res.json({ success: true, reviews });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// GET /api/event-reviews/:eventId/summary
// ---------------------------------------------------------------------------
export const getEventReviewSummary = async (req, res) => {
    try {
        const { eventId } = req.params;

        const summary = await EventReview.aggregate([
            { $match: { event: eventId } },
            { $group: { _id: null, averageRating: { $avg: "$rating" }, reviewCount: { $sum: 1 } } }
        ]);

        if (summary.length > 0) {
            res.json({
                success: true,
                averageRating: Number(summary[0].averageRating.toFixed(1)),
                reviewCount: summary[0].reviewCount,
            });
        } else {
            res.json({ success: true, averageRating: 0, reviewCount: 0 });
        }
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ADMIN: GET /api/admin/event-reviews
// ---------------------------------------------------------------------------
export const getAllEventReviews = async (req, res) => {
    try {
        const reviews = await EventReview.find()
            .populate('user', 'name email')
            .populate('event', 'title')
            .sort({ createdAt: -1 });
        res.json({ success: true, reviews });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// ---------------------------------------------------------------------------
// ADMIN: DELETE /api/admin/event-reviews/:id
// ---------------------------------------------------------------------------
export const deleteEventReview = async (req, res) => {
    try {
        await EventReview.findByIdAndDelete(req.params.id);
        res.json({ success: true, message: "Review deleted." });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

