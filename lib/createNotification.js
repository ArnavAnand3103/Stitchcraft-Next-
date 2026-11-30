/**
 * createNotification — reusable helper to save a notification in MongoDB.
 *
 * Always call this AFTER the main operation succeeds.
 * Errors here are silently caught so a notification failure never breaks
 * an already-successful booking / trial / order / payment response.
 *
 * Usage:
 *   import createNotification from "@/lib/createNotification";
 *   await createNotification({ userId, title, message, type, relatedId });
 */
import connectDB from "./db.js";
import Notification from "../models/Notification.js";

/**
 * @param {object} opts
 * @param {string|import("mongoose").Types.ObjectId} opts.userId  – recipient user _id
 * @param {string} opts.title
 * @param {string} opts.message
 * @param {"Booking"|"Trial"|"Order"|"Payment"|"General"} [opts.type]
 * @param {string|import("mongoose").Types.ObjectId|null} [opts.relatedId]
 */
export default async function createNotification({
  userId,
  title,
  message,
  type = "General",
  relatedId = null,
}) {
  try {
    await connectDB();
    await Notification.create({ userId, title, message, type, relatedId });
  } catch (err) {
    // Swallow — notification failure must never break a main operation
    console.error("[createNotification] failed:", err?.message || err);
  }
}

/**
 * Find the first admin user _id in the DB.
 * Used to send admin-targeted notifications without hard-coding an ID.
 * Returns null if no admin is found (notification is simply skipped).
 */
import User from "../models/User.js";

export async function getAdminUserId() {
  try {
    await connectDB();
    const admin = await User.findOne({ role: { $in: ["admin", "tailor"] } }).select("_id").lean();
    return admin ? admin._id : null;
  } catch {
    return null;
  }
}
