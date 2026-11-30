import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Order, { ORDER_STATUSES } from "@/models/Order";
import User from "@/models/User";
import "@/models/Booking";     // register Booking schema for populate
import "@/models/Fabric";      // register Fabric schema for nested populate on bookingId.fabricId
import "@/models/Measurement"; // register Measurement schema for nested populate on bookingId.measurementId
import "@/models/Trial";       // register Trial schema for populate on trialId
import { requireAuth } from "@/lib/auth";
import createNotification from "@/lib/createNotification";

// GET /api/orders/[id]
export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const order = await Order.findById(params.id)
    .populate({
      path: "bookingId",
      populate: [
        { path: "fabricId", select: "name category color pricePerMeter" },
        { path: "measurementId", select: "garmentType chest waist" },
      ],
    })
    .populate("customerId", "name email phone")
    .populate("trialId", "status confirmedDate confirmedTime");

  if (!order) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }

  // Customers can only view their own orders (Admin and Tailor can view all)
  if (user.role !== "admin" && user.role !== "tailor" && String(order.customerId._id || order.customerId) !== String(user._id)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ order });
}

// PUT /api/orders/[id]
// Admin / Tailor: can update orderStatus and deliveryDate
// Customer: cannot update
export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role !== "admin" && user.role !== "tailor") {
    return NextResponse.json(
      { message: "Only staff can update orders" },
      { status: 403 }
    );
  }

  await connectDB();

  // Re-fetch user to guarantee freshest role
  const freshUser = await User.findById(user._id);
  if (!freshUser || (freshUser.role !== "admin" && freshUser.role !== "tailor")) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  const order = await Order.findById(params.id);
  if (!order) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }

  const body = await req.json();
  const { orderStatus, deliveryDate, totalAmount } = body;

  if (orderStatus !== undefined) {
    if (!ORDER_STATUSES.includes(orderStatus)) {
      return NextResponse.json({ message: "Invalid order status" }, { status: 400 });
    }
    order.orderStatus = orderStatus;
  }

  if (deliveryDate !== undefined) {
    const d = new Date(deliveryDate);
    if (isNaN(d.getTime())) {
      return NextResponse.json({ message: "Invalid delivery date" }, { status: 400 });
    }
    order.deliveryDate = d;
  }

  if (totalAmount !== undefined) {
    const amt = Number(totalAmount);
    if (isNaN(amt) || amt < 0) {
      return NextResponse.json({ message: "Invalid total amount" }, { status: 400 });
    }
    order.totalAmount = amt;
  }

  await order.save();

  const updated = await Order.findById(order._id)
    .populate({
      path: "bookingId",
      populate: [{ path: "fabricId", select: "name category color pricePerMeter" }],
    })
    .populate("customerId", "name email phone")
    .populate("trialId", "status confirmedDate confirmedTime");

  // Notify customer about order status change
  if (orderStatus !== undefined) {
    await createNotification({
      userId: order.customerId,
      title: "Order Status Updated",
      message: `Your order status has been updated to: ${orderStatus}.`,
      type: "Order",
      relatedId: order._id,
    });
  }

  return NextResponse.json({ order: updated, message: "Order updated successfully" });
}

// DELETE /api/orders/[id]
// Admin only
export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role !== "admin" && user.role !== "tailor") {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  await connectDB();

  const order = await Order.findByIdAndDelete(params.id);
  if (!order) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ message: "Order deleted successfully" });
}
