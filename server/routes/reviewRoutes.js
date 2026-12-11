import express from "express";
import { createReview, getMovieReviews, getMovieReviewSummary } from "../controllers/reviewController.js";
import { protectAdmin } from "../middleware/auth.js";
import { clerkMiddleware, requireAuth } from '@clerk/express';

const reviewRouter = express.Router();

reviewRouter.post("/", requireAuth(), createReview);
reviewRouter.get("/:movieId", getMovieReviews);
reviewRouter.get("/:movieId/summary", getMovieReviewSummary);

export default reviewRouter;

