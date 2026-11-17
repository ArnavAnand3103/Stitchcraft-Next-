import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Payment from "@/models/Payment";
import { requireAdmin } from "@/lib/auth";

// GET /api/reports/revenue
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const [totalResult, countResult, monthlyAgg] = await Promise.all([
    // Total successful revenue
    Payment.aggregate([
      { $match: { paymentStatus: "Successful" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    // Count of successful payments
    Payment.countDocuments({ paymentStatus: "Successful" }),
    // Monthly revenue for the last 12 months
    Payment.aggregate([
      { $match: { paymentStatus: "Successful" } },
      {
        $group: {
          _id: {
            year:  { $year:  "$paymentDate" },
            month: { $month: "$paymentDate" },
          },
          revenue: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
  ]);

  const totalRevenue = totalResult[0]?.total || 0;

  // Format monthly data for chart: [{ month: "Jan 2025", revenue: 4500 }, ...]
  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const monthly = monthlyAgg.map(({ _id, revenue }) => ({
    month: `${monthNames[_id.month - 1]} ${_id.year}`,
    revenue,
  }));

  return NextResponse.json({
    totalRevenue,
    totalSuccessfulPayments: countResult,
    monthly,
  });
}
