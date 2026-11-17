import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { requireAuth, isPhone } from "@/lib/auth";

// GET /api/profile  — return the logged-in user's profile
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  // Re-fetch to include address and settings (getAuthUser only returns the lean doc)
  const fresh = await User.findById(user._id).lean();
  if (!fresh) return NextResponse.json({ message: "User not found" }, { status: 404 });

  // Strip sensitive fields
  const { password, resetPasswordToken, resetPasswordExpires, __v, ...profile } = fresh;

  return NextResponse.json({ user: profile });
}

// PUT /api/profile  — update name, phone, address
export async function PUT(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const { name, phone, address } = body;

  if (!name || String(name).trim().length < 2) {
    return NextResponse.json({ message: "Name must be at least 2 characters" }, { status: 400 });
  }
  if (!phone || !isPhone(phone)) {
    return NextResponse.json({ message: "Please enter a valid phone number" }, { status: 400 });
  }

  const updated = await User.findByIdAndUpdate(
    user._id,
    {
      name: String(name).trim(),
      phone: String(phone).trim(),
      address: address ? String(address).trim() : "",
    },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) return NextResponse.json({ message: "User not found" }, { status: 404 });

  const { password: _p, resetPasswordToken: _r, resetPasswordExpires: _e, __v: _v, ...profile } = updated;

  return NextResponse.json({ user: profile, message: "Profile updated successfully" });
}
