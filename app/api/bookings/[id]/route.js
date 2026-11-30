import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Booking from "@/models/Booking";
import User from "@/models/User";
import "@/models/Fabric";      // register Fabric schema for populate on fabricId
import "@/models/Measurement"; // register Measurement schema for populate on measurementId
import { requireAuth, requireAdmin, getAuthUser } from "@/lib/auth";
import createNotification from "@/lib/createNotification";

// Customer-cancellable statuses
const CUSTOMER_CANCELLABLE = ["Pending"];
// Statuses only admin can set
const ADMIN_ONLY_STATUSES = ["Accepted", "In Progress", "Completed"];

async function getBooking(id) {
  return Booking.findById(id)
    .populate("customerId", "name email phone")
    .populate("measurementId", "garmentType chest waist hip shoulder neck sleeveLength")
    .populate("fabricId", "name category color pricePerMeter");
}

// GET /api/bookings/[id]
export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const booking = await getBooking(params.id);
  if (!booking) {
    return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  }

  // Customer can only view their own booking (Admin and Tailor can view all)
  if (
    user.role !== "admin" &&
    user.role !== "tailor" &&
    String(booking.customerId._id) !== String(user._id)
  ) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ booking });
}

// PUT /api/bookings/[id]  — update status or cancel
export async function PUT(req, { params }) {
  await connectDB();

  // getAuthUser re-fetches the user document from DB on every request
  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  // Re-fetch by ID to guarantee the freshest role from the database
  const user = await User.findById(authUser._id);
  if (!user) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  const booking = await Booking.findById(params.id);
  if (!booking) {
    return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  }

  const body = await req.json();
  const { status } = body;

  if (!status) {
    return NextResponse.json({ message: "Status is required" }, { status: 400 });
  }

  const isAdmin = user.role === "admin" || user.role === "tailor";

  if (isAdmin) {
    // Admin or Tailor can set any valid status
    booking.status = status;
  } else {
    // Customer can only cancel their own pending booking
    if (String(booking.customerId) !== String(user._id)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (status !== "Cancelled") {
      return NextResponse.json(
        { message: "You can only cancel your booking" },
        { status: 403 }
      );
    }
    if (!CUSTOMER_CANCELLABLE.includes(booking.status)) {
      return NextResponse.json(
        { message: "Only pending bookings can be cancelled" },
        { status: 400 }
      );
    }
    booking.status = "Cancelled";
  }

  await booking.save();
  const updated = await getBooking(params.id);

  // Send notification when admin accepts a booking
  if (isAdmin && status === "Accepted") {
    await createNotification({
      userId: booking.customerId,
      title: "Booking Accepted",
      message: "Your stitch booking has been accepted by the tailor. You can now proceed to schedule a trial.",
      type: "Booking",
      relatedId: booking._id,
    });
  }

  return NextResponse.json({ booking: updated, message: "Booking updated" });
}

// DELETE /api/bookings/[id]  — admin only
export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const booking = await Booking.findByIdAndDelete(params.id);
  if (!booking) {
    return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  }

  return NextResponse.json({ message: "Booking deleted" });
}
