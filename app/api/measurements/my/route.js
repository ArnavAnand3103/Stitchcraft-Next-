import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Measurement from "@/models/Measurement";
import Customer from "@/models/Customer";
import User from "@/models/User";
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

// Customer gets their own measurements
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const customer = await getOrCreateCustomerForUser(user);

  const measurements = await Measurement.find({ customerId: customer._id })
    .populate("customerId", "name email")
    .sort({ createdAt: -1 });

  return NextResponse.json({ measurements });
}

// Customer adds their own measurement
export async function POST(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();

  let targetUser = user;
  if (user.role === "admin" || user.role === "tailor") {
    const customerUser = await User.findOne({ role: "customer" });
    if (customerUser) {
      targetUser = customerUser;
    }
  }

  const customer = await getOrCreateCustomerForUser(targetUser);

  const { garmentType, ...rest } = body;
  if (!garmentType) {
    return NextResponse.json({ message: "Garment type is required" }, { status: 400 });
  }

  const measurement = await Measurement.create({
    customerId: customer._id,
    garmentType,
    ...rest,
  });

  const populated = await Measurement.findById(measurement._id).populate("customerId", "name email");
  return NextResponse.json({ measurement: populated, message: "Measurement saved" }, { status: 201 });
}
