import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { requireAuth, isStrongPassword } from "@/lib/auth";

// PUT /api/profile/change-password
export async function PUT(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const { currentPassword, newPassword, confirmPassword } = body;

  if (!currentPassword || !newPassword || !confirmPassword) {
    return NextResponse.json({ message: "All password fields are required" }, { status: 400 });
  }
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ message: "New password and confirmation do not match" }, { status: 400 });
  }
  if (!isStrongPassword(newPassword)) {
    return NextResponse.json(
      { message: "New password must be at least 8 characters and contain letters and numbers" },
      { status: 400 }
    );
  }
  if (currentPassword === newPassword) {
    return NextResponse.json(
      { message: "New password must be different from the current password" },
      { status: 400 }
    );
  }

  // Fetch the password hash — it is select:false in the schema
  const userWithPassword = await User.findById(user._id).select("+password");
  if (!userWithPassword) {
    return NextResponse.json({ message: "User not found" }, { status: 404 });
  }

  const isMatch = await bcrypt.compare(currentPassword, userWithPassword.password);
  if (!isMatch) {
    return NextResponse.json({ message: "Current password is incorrect" }, { status: 400 });
  }

  const hashed = await bcrypt.hash(newPassword, 10);
  userWithPassword.password = hashed;
  await userWithPassword.save();

  return NextResponse.json({ message: "Password changed successfully" });
}
