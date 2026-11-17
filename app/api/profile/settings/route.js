import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { requireAuth } from "@/lib/auth";

// GET /api/profile/settings  — return current settings for logged-in user
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const fresh = await User.findById(user._id).select("settings").lean();
  if (!fresh) return NextResponse.json({ message: "User not found" }, { status: 404 });

  // Return defaults if settings subdoc is missing (existing users before migration)
  const settings = fresh.settings || {
    emailNotifications: true,
    smsNotifications: false,
    theme: "light",
  };

  return NextResponse.json({ settings });
}

// PUT /api/profile/settings  — update settings
export async function PUT(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const { emailNotifications, smsNotifications, theme } = body;

  const update = {};
  if (typeof emailNotifications === "boolean") {
    update["settings.emailNotifications"] = emailNotifications;
  }
  if (typeof smsNotifications === "boolean") {
    update["settings.smsNotifications"] = smsNotifications;
  }
  if (theme === "light" || theme === "dark") {
    update["settings.theme"] = theme;
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ message: "No valid settings provided" }, { status: 400 });
  }

  const updated = await User.findByIdAndUpdate(
    user._id,
    { $set: update },
    { new: true }
  ).select("settings").lean();

  if (!updated) return NextResponse.json({ message: "User not found" }, { status: 404 });

  return NextResponse.json({
    settings: updated.settings,
    message: "Settings saved successfully",
  });
}
