import mongoose from "mongoose";

const eventScheduleSchema = new mongoose.Schema({
    eventId:     { type: String, required: true, ref: 'Event' },
    title:       { type: String, required: true },
    description: { type: String },
    startTime:   { type: Date, required: true },
    endTime:     { type: Date },
}, { timestamps: true });

const EventSchedule = mongoose.model('EventSchedule', eventScheduleSchema);

export default EventSchedule;

