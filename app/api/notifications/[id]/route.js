import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import User from "@/models/User";
import { requireAuth } from "@/lib/auth";

// PUT /api/notifications/[id]  — mark a single notification as read
export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const notification = await Notification.findById(params.id);
  if (!notification) {
    return NextResponse.json({ message: "Notification not found" }, { status: 404 });
  }

  const isManager = user.role === "admin" || user.role === "tailor";
  let isAllowed = String(notification.userId) === String(user._id);

  if (!isAllowed && isManager) {
    const targetUser = await User.findById(notification.userId).select("role").lean();
    if (targetUser && (targetUser.role === "admin" || targetUser.role === "tailor")) {
      isAllowed = true;
    }
  }

  if (!isAllowed) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  notification.isRead = true;
  await notification.save();

  return NextResponse.json({ notification, message: "Notification marked as read" });
}

// DELETE /api/notifications/[id]  — delete a single notification
export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const notification = await Notification.findById(params.id);
  if (!notification) {
    return NextResponse.json({ message: "Notification not found" }, { status: 404 });
  }

  const isManager = user.role === "admin" || user.role === "tailor";
  let isAllowed = String(notification.userId) === String(user._id);

  if (!isAllowed && isManager) {
    const targetUser = await User.findById(notification.userId).select("role").lean();
    if (targetUser && (targetUser.role === "admin" || targetUser.role === "tailor")) {
      isAllowed = true;
    }
  }

  if (!isAllowed) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  await Notification.findByIdAndDelete(params.id);

  return NextResponse.json({ message: "Notification deleted" });
}
