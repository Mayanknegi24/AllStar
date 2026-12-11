import Booking from "../models/Booking.js";

export const validateTicket = async (req, res) => {
    try {
        const { ticketCode } = req.body;
        if (!ticketCode) return res.json({ success: false, message: "Ticket code is required." });

        const booking = await Booking.findOne({ ticketCode })
            .populate({
                path: "show",
                populate: { path: "movie", model: "Movie" },
            })
            .populate("user", "name email");

        if (!booking) return res.json({ success: false, message: "Invalid ticket code. Not found." });

        res.json({
            success: true,
            booking: {
                _id: booking._id,
                movieTitle: booking.show?.movie?.title || 'Unknown Movie',
                showDateTime: booking.show?.showDateTime || null,
                seats: booking.bookedSeats || [],
                customerName: booking.user?.name || 'Unknown User',
                ticketStatus: booking.ticketStatus,
                entryTime: booking.entryTime,
            }
        });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

export const useTicket = async (req, res) => {
    try {
        const { ticketCode } = req.body;
        if (!ticketCode) return res.json({ success: false, message: "Ticket code is required." });

        const booking = await Booking.findOne({ ticketCode });
        if (!booking) return res.json({ success: false, message: "Invalid ticket code." });

        if (booking.ticketStatus === "used") {
            return res.json({
                success: false,
                message: "Ticket already used.",
                entryTime: booking.entryTime
            });
        }

        if (booking.ticketStatus !== "active") {
            return res.json({ success: false, message: `Ticket is ${booking.ticketStatus}.` });
        }

        booking.ticketStatus = "used";
        booking.entryTime = new Date();
        await booking.save();

        res.json({ success: true, message: "Ticket successfully validated for entry." });
    } catch (error) {
        console.error(error);
        res.json({ success: false, message: error.message });
    }
};

