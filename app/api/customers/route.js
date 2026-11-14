import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Customer from "@/models/Customer";
import { requireAdmin } from "@/lib/auth";

// GET all customers (admin) with search
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";

  const query = {
    email: { $ne: "admin@stitchcraft.com" },
  };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  if (status) query.status = status;

  const customers = await Customer.find(query).sort({ createdAt: -1 });
  return NextResponse.json({ customers });
}

// POST create customer (admin)
export async function POST(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const { name, email, phone, address, status } = body;

  if (!name || !email || !phone) {
    return NextResponse.json({ message: "Name, email and phone are required" }, { status: 400 });
  }

  const existing = await Customer.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    return NextResponse.json({ message: "Customer with this email already exists" }, { status: 400 });
  }

  const customer = await Customer.create({ name, email, phone, address, status });
  return NextResponse.json({ customer, message: "Customer created" }, { status: 201 });
}
