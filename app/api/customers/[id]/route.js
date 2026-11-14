import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Customer from "@/models/Customer";
import { requireAdmin } from "@/lib/auth";

export async function GET(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const customer = await Customer.findById(params.id);
    if (!customer) return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    return NextResponse.json({ customer });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Customer not found" }, { status: 400 });
  }
}

export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const body = await req.json();
    const customer = await Customer.findByIdAndUpdate(params.id, body, { new: true, runValidators: true });
    if (!customer) return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    return NextResponse.json({ customer, message: "Customer updated" });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to update customer" }, { status: 400 });
  }
}

export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const customer = await Customer.findByIdAndDelete(params.id);
    if (!customer) return NextResponse.json({ message: "Customer not found" }, { status: 404 });
    return NextResponse.json({ message: "Customer deleted" });
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to delete customer" }, { status: 400 });
  }
}
