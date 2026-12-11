import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import Show from "../models/Show.js";

// POST /api/reviews
export const createReview = async (req, res) => {
    try {
        const userId = req.auth.userId;
        const { movieId, rating, reviewText } = req.body;

        if (!rating || rating < 1 || rating > 5) {
            return res.json({ success: false, message: "Rating must be between 1 and 5." });
        }

        // Check if user has a paid booking for any show of this movie
        const shows = await Show.find({ movie: movieId }).select('_id');
        const showIds = shows.map(s => s._id);

        const hasBooking = await Booking.exists({
            user: userId,
            show: { $in: showIds },
            isPaid: true
        });

        if (!hasBooking) {
            return res.json({ success: false, message: "Only users who have booked this movie can leave a review." });
        }

        // Upsert review (one per user per movie)
        const review = await Review.findOneAndUpdate(
            { user: userId, movie: movieId },
            { rating, reviewText, verifiedViewer: true },
            { new: true, upsert: true }
        );

        res.json({ success: true, review, message: "Review submitted successfully!" });
    } catch (error) {
        console.error("Create review error:", error);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/reviews/:movieId
export const getMovieReviews = async (req, res) => {
    try {
        const { movieId } = req.params;
        const reviews = await Review.find({ movie: movieId })
            .populate('user', 'name image')
            .sort({ createdAt: -1 });

        res.json({ success: true, reviews });
    } catch (error) {
        console.error("Get reviews error:", error);
        res.json({ success: false, message: error.message });
    }
};

import mongoose from "mongoose";

// GET /api/reviews/:movieId/summary
export const getMovieReviewSummary = async (req, res) => {
    try {
        const { movieId } = req.params;
        
        const summary = await Review.aggregate([
            { $match: { movie: movieId } }, 
            { 
                $group: { 
                    _id: null, 
                    averageRating: { $avg: "$rating" },
                    reviewCount: { $sum: 1 }
                } 
            }
        ]);

        if (summary.length > 0) {
            res.json({
                success: true,
                averageRating: Number(summary[0].averageRating.toFixed(1)),
                reviewCount: summary[0].reviewCount
            });
        } else {
            res.json({ success: true, averageRating: 0, reviewCount: 0 });
        }
    } catch (error) {
        console.error("Review summary error:", error);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/admin/reviews
export const getAllReviews = async (req, res) => {
    try {
        const reviews = await Review.find()
            .populate('user', 'name email')
            .populate('movie', 'title')
            .sort({ createdAt: -1 });

        res.json({ success: true, reviews });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// DELETE /api/admin/reviews/:id
export const deleteReview = async (req, res) => {
    try {
        const { id } = req.params;
        await Review.findByIdAndDelete(id);
        res.json({ success: true, message: "Review deleted successfully." });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};
