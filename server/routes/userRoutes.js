import express from "express";
import { getFavorites, getUserBookings, getUserFoodOrders, updateFavorite } from "../controllers/userController.js";
import { getMovieRecommendations } from "../controllers/aiRecommendationController.js";

const userRouter = express.Router();

userRouter.get("/bookings", getUserBookings);
userRouter.get("/food-orders", getUserFoodOrders);
userRouter.post("/update-favorite", updateFavorite);
userRouter.get("/favorites", getFavorites);
userRouter.get("/recommendations", getMovieRecommendations);

export default userRouter;