import crypto from "crypto";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import connectDB from "./db.js";
import User from "../models/User.js";

const JWT_SECRET = process.env.JWT_SECRET || "supersecretstitchcraftkey_change_in_production_min_32_chars";
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

export const generateToken = (userId, role = "customer") => {
  let raw = process.env.JWT_EXPIRES_IN;
  if (typeof raw === "string") {
    raw = raw.replace(/['"]/g, "").trim();
  }
  // Validate that it looks like e.g. "7d", "24h", "3600"
  const isValid = typeof raw === "string" && /^(\d+([smhdwy]?))$/i.test(raw);
  const expiresIn = isValid ? raw : "7d";

  return jwt.sign({ id: userId, role }, JWT_SECRET, {
    expiresIn,
  });
};

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
};

export const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const cookieOptions = (remember = true) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  ...(remember ? { maxAge: THIRTY_DAYS / 1000 } : {}), // Next.js cookies maxAge is in seconds
});

// Extract authenticated user from cookies in route handlers
export async function getAuthUser(req) {
  await connectDB();
  let token = null;

  if (req && req.cookies && typeof req.cookies.get === "function") {
    token = req.cookies.get("token")?.value;
  }

  if (!token) {
    try {
      const cookieStore = cookies();
      token = cookieStore.get("token")?.value;
    } catch {
      // cookies() might fail if not in a request scope
    }
  }

  if (!token) return null;

  const decoded = verifyToken(token);
  if (!decoded || !decoded.id) return null;

  const user = await User.findById(decoded.id);
  if (!user) return null;

  if (user.role === "tailor" && user.approvalStatus !== "approved") {
    user.approvalStatus = "approved";
    await user.save();
  } else if (user.approvalStatus === "rejected") {
    return null;
  }

  return user;
}

// Helpers for route protection
export async function requireAuth(req) {
  const user = await getAuthUser(req);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ message: "Not authenticated" }, { status: 401 }),
    };
  }
  return { user, errorResponse: null };
}

export async function requireAdmin(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return { user: null, errorResponse };

  if (user.role !== "admin" && user.role !== "tailor") {
    return {
      user: null,
      errorResponse: NextResponse.json({ message: "Forbidden" }, { status: 403 }),
    };
  }
  return { user, errorResponse: null };
}

// Validation helpers
export const isEmail = (val) => /^\S+@\S+\.\S+$/.test(String(val).trim());
export const isPhone = (val) => /^[\d\s+\-().]{7,20}$/.test(String(val).trim());
export const isStrongPassword = (val) =>
  typeof val === "string" && val.length >= 8 && /[a-zA-Z]/.test(val) && /\d/.test(val);
