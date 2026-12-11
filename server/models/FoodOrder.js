import mongoose from "mongoose";

const foodOrderItemSchema = new mongoose.Schema(
    {
        foodItemId: { type: mongoose.Schema.Types.ObjectId, ref: "FoodItem", required: true },
        // Snapshot at order time — immutable historical record
        // If admin renames "Large Popcorn" → "Jumbo Popcorn" or changes price,
        // old orders still show the correct values.
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
    },
    { _id: false }
);

const foodOrderSchema = new mongoose.Schema(
    {
        userId: { type: String, required: true, ref: "User" },
        bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
        items: { type: [foodOrderItemSchema], required: true },
        subtotal: { type: Number, required: true },
        status: {
            type: String,
            enum: ["pending", "confirmed", "preparing", "ready", "collected", "cancelled"],
            default: "confirmed",
        },
        // Displayed at the snack counter — e.g. "FB-4X9K"
        pickupCode: { type: String, required: true },
        pickupStatus: {
            type: String,
            enum: ["pending", "ready", "collected"],
            default: "pending",
        },
    },
    { timestamps: true }
);

const FoodOrder = mongoose.model("FoodOrder", foodOrderSchema);

export default FoodOrder;

