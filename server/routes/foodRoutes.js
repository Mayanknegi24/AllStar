import express from "express";
import { getAllFoodItems, getFoodByCategory } from "../controllers/foodController.js";

const foodRouter = express.Router();

// Public routes — no authentication required
foodRouter.get("/", getAllFoodItems);
foodRouter.get("/category/:category", getFoodByCategory);

export default foodRouter;

