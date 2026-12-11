import express from "express";
import { protectAdmin } from "../middleware/auth.js";
import {
    getAllBookings,
    getAllShows,
    getDashboardData,
    isAdmin,
    getAllUsers,
    updateUserRole,
    deleteShow,
} from "../controllers/adminController.js";
import {
    addFoodItem,
    deleteFoodItem,
    getAllFoodItemsAdmin,
    getAllFoodOrders,
    updateFoodItem,
    updateFoodOrderStatus,
} from "../controllers/foodAdminController.js";
import { validateTicket, useTicket } from "../controllers/ticketAdminController.js";
import { getAllReviews, deleteReview } from "../controllers/reviewController.js";
import { getAllEventReviews, deleteEventReview } from "../controllers/eventReviewController.js";

const adminRouter = express.Router();

// Existing admin routes
adminRouter.get("/is-admin", protectAdmin, isAdmin);
adminRouter.get("/dashboard", protectAdmin, getDashboardData);
adminRouter.get("/all-shows", protectAdmin, getAllShows);
adminRouter.delete("/shows/:id", protectAdmin, deleteShow);
adminRouter.get("/all-bookings", protectAdmin, getAllBookings);

// Ticket Scanner
adminRouter.post("/tickets/validate", protectAdmin, validateTicket);
adminRouter.post("/tickets/use", protectAdmin, useTicket);

// Food item management (admin)
adminRouter.post("/food/add", protectAdmin, addFoodItem);
adminRouter.get("/food", protectAdmin, getAllFoodItemsAdmin);
adminRouter.put("/food/:id", protectAdmin, updateFoodItem);
adminRouter.delete("/food/:id", protectAdmin, deleteFoodItem);

// Food orders (admin)
adminRouter.get("/food-orders", protectAdmin, getAllFoodOrders);
adminRouter.patch("/food-order/:id/status", protectAdmin, updateFoodOrderStatus);

// Review management (admin)
adminRouter.get("/reviews", protectAdmin, getAllReviews);
adminRouter.delete("/reviews/:id", protectAdmin, deleteReview);

// Event Review management (admin)
adminRouter.get("/event-reviews", protectAdmin, getAllEventReviews);
adminRouter.delete("/event-reviews/:id", protectAdmin, deleteEventReview);

// User management (admin) — sets Clerk publicMetadata role
adminRouter.get("/users", protectAdmin, getAllUsers);
adminRouter.patch("/users/:id/role", protectAdmin, updateUserRole);

export default adminRouter;