import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/auth";

// GET /api/notifications/unread-count
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const count = await Notification.countDocuments({
    userId: user._id,
    isRead: false,
  });

  return NextResponse.json({ count });
}
