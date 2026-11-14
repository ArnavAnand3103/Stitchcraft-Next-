import crypto from "crypto";
import jwt from "jsonwebtoken";

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;

export const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

// "Remember me" gives a persistent cookie; otherwise it lasts for the browser session only.
export const cookieOptions = (remember = true) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
  ...(remember ? { maxAge: THIRTY_DAYS } : {}),
});

// Reset tokens are stored hashed so a database leak cannot be used to reset passwords.
export const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
