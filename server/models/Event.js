import mongoose from "mongoose";

const ticketTypeSchema = new mongoose.Schema({
    name:     { type: String, required: true },   // "General", "VIP", "Hackathon Pass"
    price:    { type: Number, required: true },
    capacity: { type: Number, required: true },
    sold:     { type: Number, default: 0 },
}, { _id: true });

const eventSchema = new mongoose.Schema({
    title:         { type: String, required: true },
    description:   { type: String, required: true },
    category:      {
        type: String,
        required: true,
        enum: ['Concert', 'College Fest', 'Workshop', 'Seminar', 'Sports Event'],
    },
    venue:         { type: String, required: true },
    city:          { type: String, required: true },
    image:         { type: String, required: true },   // URL only
    eventDateTime: { type: Date, required: true },
    ticketTypes:   { type: [ticketTypeSchema], default: [] },
    capacity:      { type: Number, required: true },   // total across all ticket types
    organizerId:   { type: String, required: true, ref: 'User' },
    status:        {
        type: String,
        enum: ['draft', 'published', 'completed', 'cancelled'],
        default: 'draft',
    },
}, { timestamps: true });

// Virtual: remaining seats = capacity - sum of sold across all ticket types
eventSchema.virtual('availableSeats').get(function () {
    const totalSold = this.ticketTypes.reduce((sum, t) => sum + (t.sold || 0), 0);
    return this.capacity - totalSold;
});

const Event = mongoose.model('Event', eventSchema);

export default Event;

