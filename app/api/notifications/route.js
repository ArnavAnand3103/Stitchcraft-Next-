import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import { requireAuth } from "@/lib/auth";

// GET /api/notifications
// Returns notifications for the logged-in user (scoped by userId)
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const notifications = await Notification.find({ userId: user._id })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ notifications });
}
