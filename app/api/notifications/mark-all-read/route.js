import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/auth";

// PUT /api/notifications/mark-all-read
// Marks all notifications for the logged-in user as read
export async function PUT(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  await Notification.updateMany(
    { userId: user._id, isRead: false },
    { $set: { isRead: true } }
  );

  return NextResponse.json({ message: "All notifications marked as read" });
}
