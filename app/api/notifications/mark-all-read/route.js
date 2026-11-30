import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { requireAuth } from "@/lib/auth";

// PUT /api/notifications/mark-all-read
// Marks all notifications for the logged-in user as read
export async function PUT(req) {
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

  await Notification.updateMany(query, { $set: { isRead: true } });

  return NextResponse.json({ message: "All notifications marked as read" });
}
