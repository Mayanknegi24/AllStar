import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
    user: {type: String, required: true, ref: 'User'},
    show: {type: String, ref: 'Show'},
    amount: {type: Number, required: true},
    bookedSeats: {type: Array, default: []},
    isPaid: {type: Boolean,  default:false},
    paymentLink: {type: String},
    ticketCode: {type: String},
    ticketStatus: {type: String, enum: ['active', 'used', 'cancelled', 'expired'], default: 'active'},
    entryTime: {type: Date},
    // Phase 3 — Event booking fields
    bookingType: {type: String, enum: ['movie', 'event'], default: 'movie'},
    eventId: {type: String, ref: 'Event'},
    quantity: {type: Number, default: 1},
},{timestamps: true })

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;