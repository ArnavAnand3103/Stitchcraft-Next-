import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Booking from "@/models/Booking";
import Customer from "@/models/Customer";
import "@/models/Fabric";      // register Fabric schema for populate on fabricId
import "@/models/Measurement"; // register Measurement schema for populate on measurementId
import { requireAuth, requireAdmin } from "@/lib/auth";
import createNotification, { getAdminUserId } from "@/lib/createNotification";

// GET /api/bookings
// - Admin: all bookings
// - Customer: only their own bookings
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  let bookings;

  if (user.role === "admin" || user.role === "tailor") {
    bookings = await Booking.find()
      .populate("customerId", "name email phone")
      .populate("measurementId", "garmentType chest waist")
      .populate("fabricId", "name category color pricePerMeter")
      .sort({ createdAt: -1 });
  } else {
    bookings = await Booking.find({ customerId: user._id })
      .populate("measurementId", "garmentType chest waist")
      .populate("fabricId", "name category color pricePerMeter")
      .sort({ createdAt: -1 });
  }

  return NextResponse.json({ bookings });
}

// POST /api/bookings  — customer creates a booking
export async function POST(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role === "admin" || user.role === "tailor") {
    return NextResponse.json(
      { message: "Admins cannot create bookings" },
      { status: 403 }
    );
  }

  await connectDB();
  const body = await req.json();
  const { garmentType, measurementId, fabricId, deliveryDate, instructions } = body;

  if (!garmentType) {
    return NextResponse.json({ message: "Garment type is required" }, { status: 400 });
  }
  if (!deliveryDate) {
    return NextResponse.json({ message: "Delivery date is required" }, { status: 400 });
  }

  const delivery = new Date(deliveryDate);
  if (isNaN(delivery.getTime()) || delivery < new Date()) {
    return NextResponse.json(
      { message: "Delivery date must be a valid future date" },
      { status: 400 }
    );
  }

  const bookingData = {
    customerId: user._id,
    garmentType,
    deliveryDate: delivery,
    instructions: instructions || "",
    status: "Pending",
  };

  if (measurementId) bookingData.measurementId = measurementId;
  if (fabricId) bookingData.fabricId = fabricId;

  const booking = await Booking.create(bookingData);

  const populated = await Booking.findById(booking._id)
    .populate("measurementId", "garmentType chest waist")
    .populate("fabricId", "name category color pricePerMeter");

  // Notify customer that booking was submitted
  await createNotification({
    userId: user._id,
    title: "Booking Submitted",
    message: `Your stitch booking for a ${garmentType} has been submitted. We will review it shortly.`,
    type: "Booking",
    relatedId: booking._id,
  });

  // Notify admin about new booking
  const adminId = await getAdminUserId();
  if (adminId) {
    await createNotification({
      userId: adminId,
      title: "New Stitch Booking",
      message: `A new stitch booking for a ${garmentType} has been received from a customer.`,
      type: "Booking",
      relatedId: booking._id,
    });
  }

  return NextResponse.json(
    { booking: populated, message: "Booking created successfully" },
    { status: 201 }
  );
}
