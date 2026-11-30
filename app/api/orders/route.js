import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Order from "@/models/Order";
import Booking from "@/models/Booking";
import Trial from "@/models/Trial";
import "@/models/Fabric";      // register Fabric schema for nested populate on bookingId.fabricId
import "@/models/Measurement"; // register Measurement schema for nested populate on bookingId.measurementId
import { requireAuth } from "@/lib/auth";

// GET /api/orders
// - Admin: all orders with populated booking + customer info
// - Customer: only their own orders
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  let orders;

  if (user.role === "admin" || user.role === "tailor") {
    orders = await Order.find()
      .populate({
        path: "bookingId",
        populate: [
          { path: "fabricId", select: "name category color pricePerMeter" },
          { path: "measurementId", select: "garmentType chest waist" },
        ],
      })
      .populate("customerId", "name email phone")
      .populate("trialId", "status confirmedDate confirmedTime")
      .sort({ createdAt: -1 });
  } else {
    orders = await Order.find({ customerId: user._id })
      .populate({
        path: "bookingId",
        populate: [
          { path: "fabricId", select: "name category color pricePerMeter" },
          { path: "measurementId", select: "garmentType chest waist" },
        ],
      })
      .populate("trialId", "status confirmedDate confirmedTime")
      .sort({ createdAt: -1 });
  }

  return NextResponse.json({ orders });
}

// POST /api/orders
// Customer creates an order from an eligible booking.
// Prevents duplicate orders for the same booking.
export async function POST(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role === "admin" || user.role === "tailor") {
    return NextResponse.json(
      { message: "Admins cannot create orders" },
      { status: 403 }
    );
  }

  await connectDB();
  const body = await req.json();
  const { bookingId } = body;

  if (!bookingId) {
    return NextResponse.json({ message: "Booking ID is required" }, { status: 400 });
  }

  // Verify booking belongs to this customer
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  }
  if (String(booking.customerId) !== String(user._id)) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  // Check for duplicate
  const existing = await Order.findOne({ bookingId });
  if (existing) {
    return NextResponse.json(
      { message: "An order already exists for this booking" },
      { status: 409 }
    );
  }

  // Find associated trial (if any)
  const trial = await Trial.findOne({ bookingId, customerId: user._id }).sort({ createdAt: -1 });

  const orderData = {
    customerId: user._id,
    bookingId,
    trialId: trial ? trial._id : null,
    orderStatus: "Order Placed",
    deliveryDate: booking.deliveryDate || null,
  };

  const order = await Order.create(orderData);

  const populated = await Order.findById(order._id)
    .populate({
      path: "bookingId",
      populate: [
        { path: "fabricId", select: "name category color pricePerMeter" },
      ],
    })
    .populate("customerId", "name email phone")
    .populate("trialId", "status confirmedDate confirmedTime");

  return NextResponse.json(
    { order: populated, message: "Order created successfully" },
    { status: 201 }
  );
}
