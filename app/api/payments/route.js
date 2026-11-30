import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Payment from "@/models/Payment";
import Order from "@/models/Order";
import "@/models/Booking"; // register for nested populate
import "@/models/Fabric";  // register for nested populate
import { requireAuth } from "@/lib/auth";
import createNotification, { getAdminUserId } from "@/lib/createNotification";

// Helper: get total paid (Successful) for an order
async function getTotalPaid(orderId) {
  const result = await Payment.aggregate([
    {
      $match: {
        orderId: new mongoose.Types.ObjectId(String(orderId)),
        paymentStatus: "Successful",
      },
    },
    { $group: { _id: null, totalPaid: { $sum: "$amount" } } },
  ]);
  return result[0]?.totalPaid || 0;
}

// GET /api/payments
// Admin → all payments; Customer → own payments only
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  let payments;

  if (user.role === "admin" || user.role === "tailor") {
    payments = await Payment.find()
      .populate("customerId", "name email phone")
      .populate({
        path: "orderId",
        select: "totalAmount orderStatus bookingId",
        populate: {
          path: "bookingId",
          select: "garmentType fabricId",
          populate: { path: "fabricId", select: "name" },
        },
      })
      .sort({ createdAt: -1 });
  } else {
    payments = await Payment.find({ customerId: user._id })
      .populate({
        path: "orderId",
        select: "totalAmount orderStatus bookingId",
        populate: {
          path: "bookingId",
          select: "garmentType fabricId",
          populate: { path: "fabricId", select: "name" },
        },
      })
      .sort({ createdAt: -1 });
  }

  // Build orderId → totalPaid map from Successful payments
  const orderIds = [
    ...new Set(payments.map((p) => String(p.orderId?._id || p.orderId))),
  ].filter(Boolean);

  const successfulAgg = orderIds.length
    ? await Payment.aggregate([
        {
          $match: {
            orderId: { $in: orderIds.map((id) => new mongoose.Types.ObjectId(id)) },
            paymentStatus: "Successful",
          },
        },
        { $group: { _id: "$orderId", totalPaid: { $sum: "$amount" } } },
      ])
    : [];

  const paidMap = {};
  successfulAgg.forEach((r) => {
    paidMap[String(r._id)] = r.totalPaid;
  });

  const enriched = payments.map((p) => {
    const obj = p.toObject();
    const oid = String(obj.orderId?._id || obj.orderId);
    const totalAmt = obj.orderId?.totalAmount || 0;
    const paid = paidMap[oid] || 0;
    obj.paidAmount = paid;
    obj.remainingAmount = Math.max(0, totalAmt - paid);
    return obj;
  });

  return NextResponse.json({ payments: enriched });
}

// POST /api/payments
// Customer creates a payment record for their own order
export async function POST(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role === "admin" || user.role === "tailor") {
    return NextResponse.json({ message: "Admins cannot make payments" }, { status: 403 });
  }

  await connectDB();
  const body = await req.json();
  const { orderId, amount, paymentMethod, note } = body;

  if (!orderId) {
    return NextResponse.json({ message: "Order ID is required" }, { status: 400 });
  }
  if (!paymentMethod) {
    return NextResponse.json({ message: "Payment method is required" }, { status: 400 });
  }

  const parsedAmount = Number(amount);
  if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
    return NextResponse.json({ message: "Amount must be greater than zero" }, { status: 400 });
  }

  // Verify order belongs to this customer
  const order = await Order.findById(orderId);
  if (!order) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }
  if (String(order.customerId) !== String(user._id)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  // Check remaining balance
  const totalPaid = await getTotalPaid(orderId);
  const totalAmount = order.totalAmount || 0;
  const remaining = Math.max(0, totalAmount - totalPaid);

  if (totalAmount > 0 && parsedAmount > remaining) {
    return NextResponse.json(
      { message: `Amount exceeds remaining balance of ₹${remaining}` },
      { status: 400 }
    );
  }

  // Record as Successful — this is a demo project, no real gateway
  const payment = await Payment.create({
    customerId: user._id,
    orderId,
    amount: parsedAmount,
    paymentMethod,
    paymentStatus: "Successful",
    paymentDate: new Date(),
    note: note || "",
  });

  const populated = await Payment.findById(payment._id)
    .populate("customerId", "name email")
    .populate({
      path: "orderId",
      select: "totalAmount orderStatus bookingId",
      populate: {
        path: "bookingId",
        select: "garmentType",
      },
    });

  // Notify customer
  await createNotification({
    userId: user._id,
    title: "Payment Recorded",
    message: `Your payment of ₹${parsedAmount} has been recorded successfully.`,
    type: "Payment",
    relatedId: payment._id,
  });

  // Notify admin
  const adminId = await getAdminUserId();
  if (adminId) {
    await createNotification({
      userId: adminId,
      title: "Customer Payment Received",
      message: `A customer payment of ₹${parsedAmount} has been recorded.`,
      type: "Payment",
      relatedId: payment._id,
    });
  }

  return NextResponse.json(
    { payment: populated, message: "Payment recorded successfully" },
    { status: 201 }
  );
}
