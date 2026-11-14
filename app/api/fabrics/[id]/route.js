import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Fabric from "@/models/Fabric";
import { requireAuth, requireAdmin } from "@/lib/auth";

export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const fabric = await Fabric.findById(params.id);
    if (!fabric) return NextResponse.json({ message: "Fabric not found" }, { status: 404 });
    return NextResponse.json({ fabric });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Fabric not found" }, { status: 400 });
  }
}

export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const body = await req.json();
    const fabric = await Fabric.findByIdAndUpdate(params.id, body, { new: true, runValidators: true });
    if (!fabric) return NextResponse.json({ message: "Fabric not found" }, { status: 404 });
    return NextResponse.json({ fabric, message: "Fabric updated" });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to update fabric" }, { status: 400 });
  }
}

export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const fabric = await Fabric.findByIdAndDelete(params.id);
    if (!fabric) return NextResponse.json({ message: "Fabric not found" }, { status: 404 });
    return NextResponse.json({ message: "Fabric deleted" });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to delete fabric" }, { status: 400 });
  }
}
