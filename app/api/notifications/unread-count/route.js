import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { requireAuth } from "@/lib/auth";

// GET /api/notifications/unread-count
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  let query = { userId: user._id, isRead: false };

  if (user.role === "admin" || user.role === "tailor") {
    const managers = await User.find({ role: { $in: ["admin", "tailor"] } })
      .select("_id")
      .lean();
    const managerIds = managers.map((m) => m._id);
    query = { userId: { $in: managerIds }, isRead: false };
  }

  const count = await Notification.countDocuments(query);

  return NextResponse.json({ count });
}
