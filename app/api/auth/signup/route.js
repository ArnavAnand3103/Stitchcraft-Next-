import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import connectDB from "@/lib/db";
import { runInitialSeed } from "@/lib/seed";
import User from "@/models/User";
import Customer from "@/models/Customer";
import { generateToken, cookieOptions, isEmail, isPhone, isStrongPassword } from "@/lib/auth";
import { notifyAdminsAndTailors } from "@/lib/createNotification";

export async function POST(req) {
  try {
    await connectDB();
    await runInitialSeed();

    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    const isTailor = body.accountType === "tailor";

    const errors = {};
    if (name.length < 2) errors.name = "Full name must be at least 2 characters";
    if (!isEmail(email)) errors.email = "Enter a valid email address";
    if (!isPhone(phone)) errors.phone = "Enter a valid phone number";
    if (!isStrongPassword(password)) errors.password = "Use 8+ characters with a letter and a number";

    if (Object.keys(errors).length) {
      return NextResponse.json({ message: Object.values(errors)[0], errors }, { status: 400 });
    }

    if (await User.exists({ email })) {
      return NextResponse.json(
        { message: "An account with this email already exists", errors: { email: "This email is already registered" } },
        { status: 409 }
      );
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      phone,
      password: hashed,
      role: isTailor ? "tailor" : "customer",
      approvalStatus: "approved",
    });

    if (!isTailor) {
      // Auto-sync customer to Customer directory
      try {
        await Customer.findOneAndUpdate(
          { email },
          { name, email, phone, status: "active" },
          { upsert: true, new: true }
        );
      } catch (syncErr) {
        console.error("[Sync] Error auto-syncing customer:", syncErr.message);
      }

      // Notify tailors and admins
      await notifyAdminsAndTailors({
        title: "New Customer Registration",
        message: `${name} (${email}) has registered as a new customer.`,
        type: "General",
        relatedId: user._id,
      });
    }

    const token = generateToken(user._id, user.role);
    const response = NextResponse.json(
      { user: user.toJSON(), message: "Account created successfully" },
      { status: 201 }
    );
    response.cookies.set("token", token, cookieOptions(true));
    return response;
  } catch (err) {
    if (err.code === 11000) {
      return NextResponse.json({ message: "An account with this email already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: err.message || "Something went wrong" }, { status: 500 });
  }
}
