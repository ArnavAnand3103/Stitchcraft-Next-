import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import FabricSelection from "@/models/FabricSelection";
import { requireAuth } from "@/lib/auth";

// GET /api/fabric-selections/my
export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const selections = await FabricSelection.find({ userId: user._id })
      .populate("fabricId")
      .sort({ createdAt: -1 });

    const totalCost = selections.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const totalMeters = selections.reduce((sum, item) => sum + (item.quantity || 0), 0);

    return NextResponse.json({
      selections,
      count: selections.length,
      totalCost: Number(totalCost.toFixed(2)),
      totalMeters: Number(totalMeters.toFixed(2)),
    });
  } catch (err) {
    return NextResponse.json(
      { message: err.message || "Failed to fetch fabric selections" },
      { status: 500 }
    );
  }
}
