/**
 * Middleware: allow only users with role 'organizer' or 'admin' in Clerk publicMetadata.
 * Works alongside Clerk's clerkMiddleware() already applied globally.
 */
import { clerkClient } from "@clerk/express";

export const protectOrganizer = async (req, res, next) => {
    try {
        const auth = req.auth();
        if (!auth || !auth.userId) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        // Fetch fresh user data from Clerk to avoid JWT claim staleness or missing custom templates
        const user = await clerkClient.users.getUser(auth.userId);
        const role = user.publicMetadata?.role;

        if (role !== 'organizer' && role !== 'admin') {
            return res.status(403).json({ success: false, message: "Organizer access required." });
        }

        next();
    } catch (error) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }
};

