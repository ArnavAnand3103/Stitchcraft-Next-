import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Measurement from "@/models/Measurement";
import Customer from "@/models/Customer";
import { requireAuth } from "@/lib/auth";

const getOrCreateCustomerForUser = async (user) => {
  const email = String(user.email || "").toLowerCase().trim();
  let customer = await Customer.findOne({
    $or: [{ email }, { email: user.email }],
  });
  if (!customer) {
    customer = await Customer.create({
      name: user.name || "Customer",
      email,
      phone: user.phone || "—",
      status: "active",
    });
  }
  return customer;
};

export async function PUT(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const customer = await getOrCreateCustomerForUser(user);

  const measurement = await Measurement.findOne({ _id: params.id, customerId: customer._id });
  if (!measurement) return NextResponse.json({ message: "Measurement not found" }, { status: 404 });

  const body = await req.json();
  const updated = await Measurement.findByIdAndUpdate(params.id, body, { new: true, runValidators: true })
    .populate("customerId", "name email");

  return NextResponse.json({ measurement: updated, message: "Measurement updated" });
}

export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const customer = await getOrCreateCustomerForUser(user);

  const measurement = await Measurement.findOne({ _id: params.id, customerId: customer._id });
  if (!measurement) return NextResponse.json({ message: "Measurement not found" }, { status: 404 });

  await Measurement.findByIdAndDelete(params.id);
  return NextResponse.json({ message: "Measurement deleted" });
}
