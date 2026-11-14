import crypto from "crypto";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import { isEmail, hashToken } from "@/lib/auth";

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();

    if (!isEmail(email)) {
      return NextResponse.json({ message: "Enter a valid email address" }, { status: 400 });
    }

    const user = await User.findOne({ email });
    if (user && user.approvalStatus !== "rejected") {
      const token = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = hashToken(token);
      user.resetPasswordExpires = new Date(Date.now() + Number(process.env.RESET_TOKEN_EXPIRES_MINUTES || 15) * 60 * 1000);
      await user.save({ validateBeforeSave: false });

      console.log(`[DEV] Password reset link for ${email}: /reset-password/${token}`);
    }

    return NextResponse.json({ message: "If an account exists for that email, a reset link has been sent." });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to process request" }, { status: 500 });
  }
}
