import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import connectDB from "@/lib/db";
import { runInitialSeed } from "@/lib/seed";
import User from "@/models/User";
import { generateToken, cookieOptions, isEmail } from "@/lib/auth";

export async function POST(req) {
  try {
    await connectDB();
    await runInitialSeed();

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const remember = Boolean(body.rememberMe);

    if (!isEmail(email) || !password) {
      return NextResponse.json({ message: "Email and password are required" }, { status: 400 });
    }

    const user = await User.findOne({ email }).select("+password");
    const valid = user && (await bcrypt.compare(password, user.password));
    if (!valid) {
      return NextResponse.json({ message: "Invalid email or password" }, { status: 401 });
    }

    if (user.role === "tailor" && user.approvalStatus !== "approved") {
      user.approvalStatus = "approved";
      await user.save();
    } else if (user.approvalStatus === "pending") {
      return NextResponse.json(
        { code: "PENDING", message: "Account is awaiting approval." },
        { status: 403 }
      );
    }
    if (user.approvalStatus === "rejected") {
      return NextResponse.json(
        { code: "REJECTED", message: "Your tailor request was not approved. Please contact support." },
        { status: 403 }
      );
    }

    const token = generateToken(user._id, user.role);
    const response = NextResponse.json({ user: user.toJSON(), message: "Logged in successfully" });
    response.cookies.set("token", token, cookieOptions(remember));
    return response;
  } catch (err) {
    return NextResponse.json({ message: err.message || "Login failed" }, { status: 500 });
  }
}
