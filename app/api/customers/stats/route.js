import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Customer from "@/models/Customer";
import { requireAdmin } from "@/lib/auth";

export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const filter = { email: { $ne: "admin@stitchcraft.com" } };
  const total = await Customer.countDocuments(filter);
  const active = await Customer.countDocuments({ ...filter, status: "active" });
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const newCustomers = await Customer.countDocuments({
    ...filter,
    createdAt: { $gte: thirtyDaysAgo },
  });

  return NextResponse.json({ totalCustomers: total, activeCustomers: active, newCustomers });
}
