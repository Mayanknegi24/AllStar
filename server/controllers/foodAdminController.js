import FoodItem from "../models/FoodItem.js";
import FoodOrder from "../models/FoodOrder.js";

// POST /api/admin/food/add — create a new food item
export const addFoodItem = async (req, res) => {
    try {
        const { name, description, category, price, image, available, stock } = req.body;

        if (!name || !category || price === undefined || stock === undefined) {
            return res.status(400).json({
                success: false,
                message: "name, category, price, and stock are required",
            });
        }

        const foodItem = await FoodItem.create({
            name,
            description,
            category,
            price: Number(price),
            image: image || "",
            available: available !== undefined ? available : true,
            stock: Number(stock),
        });

        res.json({ success: true, message: "Food item added successfully", foodItem });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/admin/food — all food items including unavailable (admin)
export const getAllFoodItemsAdmin = async (req, res) => {
    try {
        const items = await FoodItem.find({}).sort({ category: 1, name: 1 });
        res.json({ success: true, items });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// PUT /api/admin/food/:id — update a food item
export const updateFoodItem = async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;

        // Ensure numeric fields stay numeric
        if (updates.price !== undefined) updates.price = Number(updates.price);
        if (updates.stock !== undefined) updates.stock = Number(updates.stock);

        const foodItem = await FoodItem.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true,
        });

        if (!foodItem) {
            return res.status(404).json({ success: false, message: "Food item not found" });
        }

        res.json({ success: true, message: "Food item updated", foodItem });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// DELETE /api/admin/food/:id — soft delete (available: false)
export const deleteFoodItem = async (req, res) => {
    try {
        const { id } = req.params;
        const foodItem = await FoodItem.findByIdAndUpdate(
            id,
            { available: false },
            { new: true }
        );

        if (!foodItem) {
            return res.status(404).json({ success: false, message: "Food item not found" });
        }

        res.json({ success: true, message: "Food item disabled", foodItem });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// GET /api/admin/food-orders — all food orders (admin)
export const getAllFoodOrders = async (req, res) => {
    try {
        const orders = await FoodOrder.find({})
            .populate("bookingId", "bookedSeats show amount")
            .sort({ createdAt: -1 });

        res.json({ success: true, orders });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

// PATCH /api/admin/food-order/:id/status — update food order status
export const updateFoodOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const validStatuses = ["pending", "confirmed", "preparing", "ready", "collected", "cancelled"];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
            });
        }

        // Update pickupStatus when order reaches ready/collected
        const extraUpdates = {};
        if (status === "ready") extraUpdates.pickupStatus = "ready";
        if (status === "collected") extraUpdates.pickupStatus = "collected";

        const order = await FoodOrder.findByIdAndUpdate(
            id,
            { status, ...extraUpdates },
            { new: true }
        );

        if (!order) {
            return res.status(404).json({ success: false, message: "Food order not found" });
        }

        res.json({ success: true, message: "Order status updated", order });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

