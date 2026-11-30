/**
 * createNotification — reusable helper to save a notification in MongoDB.
 *
 * Always call this AFTER the main operation succeeds.
 * Errors here are silently caught so a notification failure never breaks
 * an already-successful booking / trial / order / payment response.
 *
 * Usage:
 *   import createNotification, { notifyAdminsAndTailors } from "@/lib/createNotification";
 *   await createNotification({ userId, title, message, type, relatedId });
 *   await notifyAdminsAndTailors({ title, message, type, relatedId });
 */
import connectDB from "./db.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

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
 * Notify all administrators and tailors about an atelier event.
 * Creates a notification record for EVERY user with role 'tailor' or 'admin'.
 */
export async function notifyAdminsAndTailors({
  title,
  message,
  type = "General",
  relatedId = null,
}) {
  try {
    await connectDB();
    const managers = await User.find({ role: { $in: ["admin", "tailor"] } })
      .select("_id")
      .lean();
    if (!managers || managers.length === 0) return;

    const docs = managers.map((m) => ({
      userId: m._id,
      title,
      message,
      type,
      relatedId,
    }));
    await Notification.insertMany(docs);
  } catch (err) {
    console.error("[notifyAdminsAndTailors] failed:", err?.message || err);
  }
}

/**
 * Find the first admin or tailor user _id in the DB.
 */
export async function getAdminUserId() {
  try {
    await connectDB();
    const admin = await User.findOne({ role: { $in: ["tailor", "admin"] } })
      .select("_id")
      .lean();
    return admin ? admin._id : null;
  } catch {
    return null;
  }
}
