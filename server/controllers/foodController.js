import FoodItem from "../models/FoodItem.js";

// GET /api/food — all available food items (public)
export const getAllFoodItems = async (req, res) => {
    try {
        const items = await FoodItem.find({ available: true }).sort({ category: 1, name: 1 });
        res.json({ success: true, items });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/food/category/:category — items filtered by category (public)
export const getFoodByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const items = await FoodItem.find({ available: true, category }).sort({ name: 1 });
        res.json({ success: true, items });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

