import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Booking from "@/models/Booking";
import Order from "@/models/Order";
import Payment from "@/models/Payment";
import { requireAdmin } from "@/lib/auth";

// GET /api/reports/overview
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const [totalCustomers, totalBookings, totalCompletedOrders, revenueResult] =
    await Promise.all([
      User.countDocuments({ role: "customer" }),
      Booking.countDocuments(),
      Order.countDocuments({ orderStatus: "Completed" }),
      Payment.aggregate([
        { $match: { paymentStatus: "Successful" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
    ]);

  const totalRevenue = revenueResult[0]?.total || 0;

  return NextResponse.json({
    totalCustomers,
    totalBookings,
    totalCompletedOrders,
    totalRevenue,
  });
}
