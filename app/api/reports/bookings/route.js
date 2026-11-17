import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Booking, { BOOKING_STATUSES } from "@/models/Booking";
import { requireAdmin } from "@/lib/auth";

// GET /api/reports/bookings
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  // Count per status in a single aggregation
  const statusAgg = await Booking.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  // Build a map with zero defaults for all known statuses
  const statusMap = {};
  BOOKING_STATUSES.forEach((s) => { statusMap[s] = 0; });
  statusAgg.forEach(({ _id, count }) => {
    if (_id) statusMap[_id] = count;
  });

  const total = Object.values(statusMap).reduce((a, b) => a + b, 0);

  return NextResponse.json({
    total,
    byStatus: statusMap,
    // Convenience flat fields for the chart
    pending:    statusMap["Pending"]     || 0,
    accepted:   statusMap["Accepted"]    || 0,
    inProgress: statusMap["In Progress"] || 0,
    completed:  statusMap["Completed"]   || 0,
    cancelled:  statusMap["Cancelled"]   || 0,
  });
}
