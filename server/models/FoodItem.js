import mongoose from "mongoose";

const foodItemSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, default: "" },
        // Free-form string — admins can add new categories without code changes
        category: { type: String, required: true, trim: true },
        price: { type: Number, required: true, min: 0 },
        // URL string only — no Cloudinary in Phase 1
        image: { type: String, default: "" },
        // Soft delete / enable-disable flag
        available: { type: Boolean, default: true },
        // Inventory — decremented when a food order is confirmed
        stock: { type: Number, required: true, default: 0, min: 0 },
    },
    { timestamps: true }
);

const FoodItem = mongoose.model("FoodItem", foodItemSchema);

export default FoodItem;

