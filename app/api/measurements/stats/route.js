import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Measurement from "@/models/Measurement";
import { requireAdmin } from "@/lib/auth";

export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const total = await Measurement.countDocuments();
  const customerIds = await Measurement.distinct("customerId");
  const totalCustomersMeasured = customerIds.length;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentMeasurements = await Measurement.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });

  return NextResponse.json({ totalMeasurements: total, totalCustomersMeasured, recentMeasurements });
}
