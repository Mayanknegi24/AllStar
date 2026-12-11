import { clerkClient } from "@clerk/express";
import Booking from "../models/Booking.js";
import FoodOrder from "../models/FoodOrder.js";
import Movie from "../models/Movie.js";
import Event from "../models/Event.js";

// GET /api/user/bookings
export const getUserBookings = async (req, res) => {
    try {
        const user = req.auth().userId;

        const bookings = await Booking.find({ user }).populate({
            path: "show",
            populate: { path: "movie" },
        }).sort({ createdAt: -1 });

        // For event bookings, attach event details
        const bookingsWithEvents = await Promise.all(bookings.map(async (booking) => {
            const obj = booking.toObject();
            if (obj.bookingType === 'event' && obj.eventId) {
                try {
                    const event = await Event.findById(obj.eventId).lean();
                    obj.event = event;
                } catch {}
            }
            return obj;
        }));

        res.json({ success: true, bookings: bookingsWithEvents });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/user/food-orders — current user's food orders
export const getUserFoodOrders = async (req, res) => {
    try {
        const userId = req.auth().userId;

        const orders = await FoodOrder.find({ userId }).sort({ createdAt: -1 });

        res.json({ success: true, orders });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// POST /api/user/update-favorite
export const updateFavorite = async (req, res) => {
    try {
        const { movieId } = req.body;
        const userId = req.auth().userId;

        const user = await clerkClient.users.getUser(userId);

        if (!user.privateMetadata.favorites) {
            user.privateMetadata.favorites = [];
        }

        if (!user.privateMetadata.favorites.includes(movieId)) {
            user.privateMetadata.favorites.push(movieId);
        } else {
            user.privateMetadata.favorites = user.privateMetadata.favorites.filter(
                (item) => item !== movieId
            );
        }

        await clerkClient.users.updateUserMetadata(userId, {
            privateMetadata: user.privateMetadata,
        });

        res.json({ success: true, message: "Favorite movies updated" });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/user/favorites
export const getFavorites = async (req, res) => {
    try {
        const user = await clerkClient.users.getUser(req.auth().userId);
        const favorites = user.privateMetadata.favorites;

        const movies = await Movie.find({ _id: { $in: favorites } });

        res.json({ success: true, movies });
    } catch (error) {
        console.error(error.message);
        res.json({ success: false, message: error.message });
    }
};