import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Fabric from "@/models/Fabric";
import FabricSelection from "@/models/FabricSelection";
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

// POST /api/fabric-selections
export async function POST(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const body = await req.json();
    const { fabricId, notes } = body;
    const quantity = Number(body.quantity);

    if (!fabricId) {
      return NextResponse.json({ message: "Valid fabric ID is required" }, { status: 400 });
    }

    if (isNaN(quantity) || quantity <= 0) {
      return NextResponse.json(
        { message: "Please specify a quantity greater than 0 meters" },
        { status: 400 }
      );
    }

    const fabric = await Fabric.findById(fabricId);
    if (!fabric) {
      return NextResponse.json({ message: "Fabric not found in catalog" }, { status: 404 });
    }

    if (quantity > fabric.availableQuantity) {
      return NextResponse.json(
        {
          message: `Requested quantity (${quantity}m) exceeds available stock (${fabric.availableQuantity}m)`,
        },
        { status: 400 }
      );
    }

    // Determine target customer user
    let targetUser = user;
    if (user.role === "admin" || user.role === "tailor") {
      // If admin tests selecting fabrics, attribute to customer (e.g. Exam)
      const customerUser = await User.findOne({ role: "customer" });
      if (customerUser) {
        targetUser = customerUser;
      }
    }

    const customer = await getOrCreateCustomerForUser(targetUser);
    const pricePerMeter = fabric.pricePerMeter;
    const totalPrice = Number((pricePerMeter * quantity).toFixed(2));

    const selection = await FabricSelection.create({
      userId: targetUser._id,
      customerId: customer._id,
      fabricId: fabric._id,
      quantity,
      pricePerMeter,
      totalPrice,
      notes: notes ? String(notes).trim() : "",
    });

    const populated = await FabricSelection.findById(selection._id)
      .populate("fabricId")
      .populate("userId", "name email phone")
      .populate("customerId", "name email phone");

    return NextResponse.json(
      {
        selection: populated,
        message: `${fabric.name} (${quantity}m) added to your selected fabrics`,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ message: err.message || "Failed to select fabric" }, { status: 500 });
  }
}
