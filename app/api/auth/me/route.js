import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";

export async function GET(req) {
  try {
    const user = await getAuthUser(req);
    if (!user) {
      return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
    }
    return NextResponse.json({ user: user.toJSON() });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to retrieve user" }, { status: 500 });
  }
}
