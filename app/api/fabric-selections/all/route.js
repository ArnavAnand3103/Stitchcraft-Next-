import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import FabricSelection from "@/models/FabricSelection";
import Fabric from "@/models/Fabric";
import User from "@/models/User";
import Customer from "@/models/Customer";
import { requireAdmin } from "@/lib/auth";

// GET /api/fabric-selections/all (Admin only)
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const selections = await FabricSelection.find()
      .populate("fabricId")
      .populate("userId", "name email phone")
      .populate("customerId", "name email phone")
      .sort({ createdAt: -1 });

    const totalRevenue = selections.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const totalMetersSelected = selections.reduce((sum, item) => sum + (item.quantity || 0), 0);

    const distinctUserIds = new Set(
      selections
        .map((s) => String(s.userId?._id || s.customerId?._id || s.userId || ""))
        .filter(Boolean)
    );

    return NextResponse.json({
      selections,
      count: selections.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalMetersSelected: Number(totalMetersSelected.toFixed(2)),
      uniqueCustomers: distinctUserIds.size,
    });
  } catch (err) {
    return NextResponse.json(
      { message: err.message || "Failed to fetch all fabric selections" },
      { status: 500 }
    );
  }
}
