import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Trial from "@/models/Trial";
import Booking from "@/models/Booking";
import "@/models/Fabric"; // register Fabric schema for nested populate on bookingId.fabricId
import { requireAuth } from "@/lib/auth";
import createNotification, { getAdminUserId } from "@/lib/createNotification";

// GET /api/trials
// Admin → all trials; Customer → own trials only
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  let trials;
  if (user.role === "admin" || user.role === "tailor") {
    trials = await Trial.find()
      .populate("customerId", "name email phone")
      .populate({
        path: "bookingId",
        select: "garmentType status fabricId deliveryDate",
        populate: { path: "fabricId", select: "name" },
      })
      .sort({ createdAt: -1 });
  } else {
    trials = await Trial.find({ customerId: user._id })
      .populate({
        path: "bookingId",
        select: "garmentType status fabricId deliveryDate",
        populate: { path: "fabricId", select: "name" },
      })
      .sort({ createdAt: -1 });
  }

  return NextResponse.json({ trials });
}

// POST /api/trials — customer requests a trial
export async function POST(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  if (user.role === "admin" || user.role === "tailor") {
    return NextResponse.json({ message: "Admins cannot request trials" }, { status: 403 });
  }

  await connectDB();
  const body = await req.json();
  const { bookingId, requestedDate, requestedTime, instructions } = body;

  if (!bookingId) {
    return NextResponse.json({ message: "Please select a booking" }, { status: 400 });
  }
  if (!requestedDate) {
    return NextResponse.json({ message: "Requested trial date is required" }, { status: 400 });
  }
  if (!requestedTime) {
    return NextResponse.json({ message: "Requested trial time is required" }, { status: 400 });
  }

  // Verify booking belongs to this customer and is eligible
  const booking = await Booking.findOne({ _id: bookingId, customerId: user._id });
  if (!booking) {
    return NextResponse.json({ message: "Booking not found" }, { status: 404 });
  }
  if (!["Accepted", "In Progress"].includes(booking.status)) {
    return NextResponse.json(
      { message: "Trials can only be requested for Accepted or In Progress bookings" },
      { status: 400 }
    );
  }

  const trialDate = new Date(requestedDate);
  if (isNaN(trialDate.getTime())) {
    return NextResponse.json({ message: "Invalid trial date" }, { status: 400 });
  }

  const trial = await Trial.create({
    customerId: user._id,
    bookingId,
    requestedDate: trialDate,
    requestedTime,
    instructions: instructions || "",
    status: "Pending",
  });

  const populated = await Trial.findById(trial._id).populate({
    path: "bookingId",
    select: "garmentType status deliveryDate",
  });

  // Notify customer
  await createNotification({
    userId: user._id,
    title: "Trial Request Submitted",
    message: "Your fitting trial request has been submitted. The tailor will confirm your trial soon.",
    type: "Trial",
    relatedId: trial._id,
  });

  // Notify admin
  const adminId = await getAdminUserId();
  if (adminId) {
    await createNotification({
      userId: adminId,
      title: "New Trial Request",
      message: "A new trial request has been received from a customer.",
      type: "Trial",
      relatedId: trial._id,
    });
  }

  return NextResponse.json(
    { trial: populated, message: "Trial request submitted successfully" },
    { status: 201 }
  );
}
