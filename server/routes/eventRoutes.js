import express from "express";
import { requireAuth } from "@clerk/express";
import { protectOrganizer } from "../middleware/protectOrganizer.js";
import {
    getAllEvents,
    getEventsByCategory,
    getEventById,
    createEvent,
    updateEvent,
    deleteEvent,
    bookEvent,
    addScheduleItem,
    getSchedule,
    getOrganizerAnalytics,
    getOrganizerEvents,
} from "../controllers/eventController.js";
import { suggestEventDetails } from "../controllers/aiEventController.js";

const eventRouter = express.Router();

// Public
eventRouter.get("/", getAllEvents);
eventRouter.get("/category/:category", getEventsByCategory);
eventRouter.get("/:id", getEventById);
eventRouter.get("/:id/schedule", getSchedule);

// Organizer — protected
eventRouter.post("/", requireAuth(), protectOrganizer, createEvent);
eventRouter.put("/:id", requireAuth(), protectOrganizer, updateEvent);
eventRouter.delete("/:id", requireAuth(), protectOrganizer, deleteEvent);
eventRouter.post("/:id/schedule", requireAuth(), protectOrganizer, addScheduleItem);

// Booking — authenticated
eventRouter.post("/:id/book", requireAuth(), bookEvent);

// Organizer analytics & events list — separate namespace mounted in server.js
export const organizerRouter = express.Router();
organizerRouter.get("/analytics", requireAuth(), protectOrganizer, getOrganizerAnalytics);
organizerRouter.get("/events", requireAuth(), protectOrganizer, getOrganizerEvents);
organizerRouter.post("/ai-suggest", requireAuth(), protectOrganizer, suggestEventDetails);

export default eventRouter;

