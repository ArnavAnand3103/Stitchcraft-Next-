import crypto from "crypto";
import bcrypt from "bcrypt";
import User from "../models/User.js";
import Customer from "../models/Customer.js";
import { generateToken, cookieOptions, hashToken } from "../utils/generateToken.js";
import { isEmail, isPhone, isStrongPassword } from "../utils/validate.js";

const setAuthCookie = (res, user, remember = true) =>
  res.cookie("token", generateToken(user._id), cookieOptions(remember));

// POST /api/auth/signup
export const signup = async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const password = String(req.body.password || "");
    // Public signup can only create customers or tailor requests. Admin is never accepted.
    const isTailor = req.body.accountType === "tailor";

    const errors = {};
    if (name.length < 2) errors.name = "Full name must be at least 2 characters";
    if (!isEmail(email)) errors.email = "Enter a valid email address";
    if (!isPhone(phone)) errors.phone = "Enter a valid phone number";
    if (!isStrongPassword(password)) errors.password = "Use 8+ characters with a letter and a number";
    if (Object.keys(errors).length) {
      return res.status(400).json({ message: Object.values(errors)[0], errors });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({
        message: "An account with this email already exists",
        errors: { email: "This email is already registered" },
      });
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      phone,
      password: hashed,
      role: isTailor ? "tailor" : "customer",
      approvalStatus: isTailor ? "pending" : "approved",
    });

    if (isTailor) {
      // Tailors get no session until an admin approves them.
      return res.status(201).json({
        pending: true,
        message: "Tailor request submitted. You can sign in once an admin approves your account.",
      });
    }

    // Automatically sync customer registration to the Customer directory
    try {
      await Customer.findOneAndUpdate(
        { email },
        { name, email, phone, status: "active" },
        { upsert: true, new: true }
      );
    } catch (syncErr) {
      console.error("[Sync] Error auto-syncing new customer to directory:", syncErr.message);
    }

    setAuthCookie(res, user, true);
    res.status(201).json({ user, message: "Account created successfully" });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    next(err);
  }
};

// POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const remember = Boolean(req.body.rememberMe);

    if (!isEmail(email) || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email }).select("+password");
    const valid = user && (await bcrypt.compare(password, user.password));
    if (!valid) return res.status(401).json({ message: "Invalid email or password" });

    if (user.approvalStatus === "pending") {
      return res.status(403).json({ code: "PENDING", message: "Your tailor account is awaiting admin approval." });
    }
    if (user.approvalStatus === "rejected") {
      return res.status(403).json({ code: "REJECTED", message: "Your tailor request was not approved. Please contact support." });
    }

    setAuthCookie(res, user, remember);
    res.json({ user, message: "Logged in successfully" });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/logout
export const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  res.json({ message: "Logged out" });
};

// POST /api/auth/forgot-password
export const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!isEmail(email)) return res.status(400).json({ message: "Enter a valid email address" });

    const user = await User.findOne({ email });
    if (user && user.approvalStatus !== "rejected") {
      const token = crypto.randomBytes(32).toString("hex");
      user.resetPasswordToken = hashToken(token);
      user.resetPasswordExpires = new Date(Date.now() + Number(process.env.RESET_TOKEN_EXPIRES_MINUTES || 15) * 60 * 1000);
      await user.save({ validateBeforeSave: false });

      const resetUrl = `${process.env.CLIENT_URL}/reset-password/${token}`;
      // TODO: deliver resetUrl by email (e.g. Nodemailer/SendGrid). Logged in development only.
      if (process.env.NODE_ENV !== "production") {
        console.log(`[DEV] Password reset link for ${email}: ${resetUrl}`);
      }
    }

    // Same response whether or not the account exists, to prevent email enumeration.
    res.json({ message: "If an account exists for that email, a reset link has been sent." });
  } catch (err) {
    next(err);
  }
};

// POST /api/auth/reset-password
export const resetPassword = async (req, res, next) => {
  try {
    const token = String(req.body.token || "");
    const password = String(req.body.password || "");

    if (!token) return res.status(400).json({ message: "Invalid or missing reset token" });
    if (!isStrongPassword(password)) {
      return res.status(400).json({ message: "Use 8+ characters with a letter and a number" });
    }

    const user = await User.findOne({
      resetPasswordToken: hashToken(token),
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) return res.status(400).json({ message: "This reset link is invalid or has expired" });

    user.password = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({ message: "Your password has been updated. You can now sign in." });
  } catch (err) {
    next(err);
  }
};

// GET /api/auth/me
export const me = (req, res) => res.json({ user: req.user });
