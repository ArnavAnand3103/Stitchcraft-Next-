import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { requireAuth } from "@/lib/auth";

// GET /api/notifications
// Returns notifications for the logged-in user
// If manager (tailor or admin), returns all notifications for the atelier management
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  let query = { userId: user._id };

  if (user.role === "admin" || user.role === "tailor") {
    const managers = await User.find({ role: { $in: ["admin", "tailor"] } })
      .select("_id")
      .lean();
    const managerIds = managers.map((m) => m._id);
    query = { userId: { $in: managerIds } };
  }

  const notifications = await Notification.find(query)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ notifications });
}
