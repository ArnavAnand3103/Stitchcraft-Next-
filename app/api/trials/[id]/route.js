import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Trial from "@/models/Trial";
import User from "@/models/User";
import "@/models/Booking"; // register Booking schema for populate
import "@/models/Fabric";  // register Fabric schema for nested populate on bookingId.fabricId
import { requireAuth, requireAdmin, getAuthUser } from "@/lib/auth";
import createNotification from "@/lib/createNotification";

const POPULATE_OPTS = [
  { path: "customerId", select: "name email phone" },
  {
    path: "bookingId",
    select: "garmentType status fabricId deliveryDate",
    populate: { path: "fabricId", select: "name" },
  },
];

async function getTrialById(id) {
  return Trial.findById(id).populate(POPULATE_OPTS);
}

// GET /api/trials/[id]
export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const trial = await getTrialById(params.id);
  if (!trial) {
    return NextResponse.json({ message: "Trial not found" }, { status: 404 });
  }

  if (
    user.role !== "admin" &&
    user.role !== "tailor" &&
    String(trial.customerId._id) !== String(user._id)
  ) {
    return NextResponse.json({ message: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json({ trial });
}

// PUT /api/trials/[id]
// Admin: can update status, confirmedDate, confirmedTime
// Customer: can only cancel their own Pending trial
export async function PUT(req, { params }) {
  await connectDB();

  const authUser = await getAuthUser(req);
  if (!authUser) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }
  const user = await User.findById(authUser._id);
  if (!user) {
    return NextResponse.json({ message: "Not authenticated" }, { status: 401 });
  }

  const trial = await Trial.findById(params.id);
  if (!trial) {
    return NextResponse.json({ message: "Trial not found" }, { status: 404 });
  }

  const body = await req.json();

  if (user.role === "admin" || user.role === "tailor") {
    const { status, confirmedDate, confirmedTime } = body;

    if (status) {
      trial.status = status;
    }
    if (confirmedDate !== undefined) {
      trial.confirmedDate = confirmedDate ? new Date(confirmedDate) : null;
    }
    if (confirmedTime !== undefined) {
      trial.confirmedTime = confirmedTime || "";
    }
  } else {
    // Customer can only cancel their own Pending trial
    if (String(trial.customerId) !== String(user._id)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }
    if (body.status !== "Cancelled") {
      return NextResponse.json(
        { message: "You can only cancel your trial request" },
        { status: 403 }
      );
    }
    if (trial.status !== "Pending") {
      return NextResponse.json(
        { message: "Only pending trials can be cancelled" },
        { status: 400 }
      );
    }
    trial.status = "Cancelled";
  }

  await trial.save();
  const updated = await getTrialById(params.id);

  // Notify customer when tailor or admin confirms or completes the trial
  if ((user.role === "admin" || user.role === "tailor") && body.status) {
    if (body.status === "Confirmed") {
      await createNotification({
        userId: trial.customerId,
        title: "Trial Confirmed",
        message: "Your fitting trial has been confirmed by the tailor.",
        type: "Trial",
        relatedId: trial._id,
      });
    } else if (body.status === "Completed") {
      await createNotification({
        userId: trial.customerId,
        title: "Trial Completed",
        message: "Your fitting trial has been completed. Your garment is now being stitched.",
        type: "Trial",
        relatedId: trial._id,
      });
    }
  }

  return NextResponse.json({ trial: updated, message: "Trial updated" });
}

// DELETE /api/trials/[id] — admin only
export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const trial = await Trial.findByIdAndDelete(params.id);
  if (!trial) {
    return NextResponse.json({ message: "Trial not found" }, { status: 404 });
  }

  return NextResponse.json({ message: "Trial deleted" });
}
