import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Measurement from "@/models/Measurement";
import { requireAdmin } from "@/lib/auth";

export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const measurement = await Measurement.findById(params.id).populate("customerId", "name email");
  if (!measurement) return NextResponse.json({ message: "Measurement not found" }, { status: 404 });
  return NextResponse.json({ measurement });
}

export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const measurement = await Measurement.findByIdAndUpdate(params.id, body, { new: true, runValidators: true })
    .populate("customerId", "name email");
  if (!measurement) return NextResponse.json({ message: "Measurement not found" }, { status: 404 });
  return NextResponse.json({ measurement, message: "Measurement updated" });
}

export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const measurement = await Measurement.findByIdAndDelete(params.id);
  if (!measurement) return NextResponse.json({ message: "Measurement not found" }, { status: 404 });
  return NextResponse.json({ message: "Measurement deleted" });
}
