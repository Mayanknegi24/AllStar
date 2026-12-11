import mongoose from "mongoose";

const eventReviewSchema = new mongoose.Schema({
    user:           { type: String, required: true, ref: 'User' },
    event:          { type: String, required: true, ref: 'Event' },
    rating:         { type: Number, required: true, min: 1, max: 5 },
    reviewText:     { type: String, trim: true },
    verifiedViewer: { type: Boolean, default: false },
}, { timestamps: true });

// One review per user per event
eventReviewSchema.index({ user: 1, event: 1 }, { unique: true });

const EventReview = mongoose.model('EventReview', eventReviewSchema);

export default EventReview;

