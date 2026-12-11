import express from "express";
import { requireAuth } from "@clerk/express";
import {
    createEventReview,
    getEventReviews,
    getEventReviewSummary,
} from "../controllers/eventReviewController.js";

const eventReviewRouter = express.Router();

eventReviewRouter.post("/", requireAuth(), createEventReview);
eventReviewRouter.get("/:eventId", getEventReviews);
eventReviewRouter.get("/:eventId/summary", getEventReviewSummary);

export default eventReviewRouter;

