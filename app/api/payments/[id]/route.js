import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Payment, { PAYMENT_STATUSES } from "@/models/Payment";
import Order from "@/models/Order";
import User from "@/models/User";
import "@/models/Booking"; // register for nested populate
import "@/models/Fabric";  // register for nested populate
import { requireAuth } from "@/lib/auth";

// GET /api/payments/[id]
export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const payment = await Payment.findById(params.id)
    .populate("customerId", "name email phone")
    .populate({
      path: "orderId",
      select: "totalAmount orderStatus bookingId deliveryDate",
      populate: {
        path: "bookingId",
        select: "garmentType fabricId",
        populate: { path: "fabricId", select: "name category color" },
      },
    });

  if (!payment) {
    return NextResponse.json({ message: "Payment not found" }, { status: 404 });
  }

  // Customers can only view their own payments (Admin and Tailor can view all)
  if (
    user.role !== "admin" &&
    user.role !== "tailor" &&
    String(payment.customerId._id || payment.customerId) !== String(user._id)
  ) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  // Enrich with paidAmount and remainingAmount
  const orderId = payment.orderId?._id || payment.orderId;
  const paidResult = await Payment.aggregate([
    {
      $match: {
        orderId: new mongoose.Types.ObjectId(String(orderId)),
        paymentStatus: "Successful",
      },
    },
    { $group: { _id: null, totalPaid: { $sum: "$amount" } } },
  ]);
  const totalPaid = paidResult[0]?.totalPaid || 0;
  const totalAmount = payment.orderId?.totalAmount || 0;

  const obj = payment.toObject();
  obj.paidAmount = totalPaid;
  obj.remainingAmount = Math.max(0, totalAmount - totalPaid);

  return NextResponse.json({ payment: obj });
}

// PUT /api/payments/[id]
// Admin can update payment status
export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role !== "admin" && user.role !== "tailor") {
    return NextResponse.json({ message: "Only staff can update payments" }, { status: 403 });
  }

  await connectDB();

  // Re-fetch to guarantee freshest role
  const freshUser = await User.findById(user._id);
  if (!freshUser || (freshUser.role !== "admin" && freshUser.role !== "tailor")) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const payment = await Payment.findById(params.id);
  if (!payment) {
    return NextResponse.json({ message: "Payment not found" }, { status: 404 });
  }

  const body = await req.json();
  const { paymentStatus } = body;

  if (!paymentStatus) {
    return NextResponse.json({ message: "paymentStatus is required" }, { status: 400 });
  }
  if (!PAYMENT_STATUSES.includes(paymentStatus)) {
    return NextResponse.json({ message: "Invalid payment status" }, { status: 400 });
  }

  payment.paymentStatus = paymentStatus;
  await payment.save();

  const updated = await Payment.findById(payment._id)
    .populate("customerId", "name email phone")
    .populate({
      path: "orderId",
      select: "totalAmount orderStatus bookingId",
      populate: {
        path: "bookingId",
        select: "garmentType",
      },
    });

  return NextResponse.json({ payment: updated, message: "Payment updated" });
}
