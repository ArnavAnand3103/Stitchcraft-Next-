import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Measurement from "@/models/Measurement";
import Customer from "@/models/Customer";
import { requireAdmin } from "@/lib/auth";

export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const garmentType = searchParams.get("garmentType") || "";

  let query = {};
  if (garmentType) query.garmentType = garmentType;

  let measurements = await Measurement.find(query)
    .populate("customerId", "name email")
    .sort({ createdAt: -1 });

  if (search) {
    measurements = measurements.filter(
      (m) =>
        m.customerId?.name?.toLowerCase().includes(search.toLowerCase()) ||
        m.customerId?.email?.toLowerCase().includes(search.toLowerCase())
    );
  }

  return NextResponse.json({ measurements });
}

export async function POST(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const { customerId, garmentType, ...rest } = body;

  if (!customerId || !garmentType) {
    return NextResponse.json({ message: "Customer and garment type are required" }, { status: 400 });
  }

  const customer = await Customer.findById(customerId);
  if (!customer) return NextResponse.json({ message: "Customer not found" }, { status: 404 });

  const measurement = await Measurement.create({ customerId, garmentType, ...rest });
  const populated = await Measurement.findById(measurement._id).populate("customerId", "name email");
  return NextResponse.json({ measurement: populated, message: "Measurement created" }, { status: 201 });
}
