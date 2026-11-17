import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Payment from "@/models/Payment";
import Order from "@/models/Order";
import { requireAdmin } from "@/lib/auth";

// GET /api/payments/stats — admin only
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  // Total revenue from Successful payments
  const revenueAgg = await Payment.aggregate([
    { $match: { paymentStatus: "Successful" } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const totalRevenue = revenueAgg[0]?.total || 0;

  const totalPayments = await Payment.countDocuments();
  const pendingPayments = await Payment.countDocuments({ paymentStatus: "Pending" });
  const successfulPayments = await Payment.countDocuments({ paymentStatus: "Successful" });

  // Outstanding = sum of (totalAmount - paid) across all orders with totalAmount > 0
  const ordersWithAmount = await Order.find({ totalAmount: { $gt: 0 } }).select(
    "_id totalAmount"
  );

  let outstanding = 0;
  if (ordersWithAmount.length > 0) {
    const paidByOrder = await Payment.aggregate([
      {
        $match: {
          orderId: { $in: ordersWithAmount.map((o) => o._id) },
          paymentStatus: "Successful",
        },
      },
      { $group: { _id: "$orderId", totalPaid: { $sum: "$amount" } } },
    ]);
    const paidMap = {};
    paidByOrder.forEach((r) => {
      paidMap[String(r._id)] = r.totalPaid;
    });
    ordersWithAmount.forEach((o) => {
      const paid = paidMap[String(o._id)] || 0;
      outstanding += Math.max(0, o.totalAmount - paid);
    });
  }

  return NextResponse.json({
    stats: {
      totalRevenue,
      totalPayments,
      pendingPayments,
      successfulPayments,
      outstanding,
    },
  });
}
