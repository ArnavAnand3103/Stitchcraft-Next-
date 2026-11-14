import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Fabric from "@/models/Fabric";
import { requireAdmin } from "@/lib/auth";

export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const total = await Fabric.countDocuments();
  const categories = await Fabric.distinct("category");
  const agg = await Fabric.aggregate([{ $group: { _id: null, total: { $sum: "$availableQuantity" } } }]);
  const totalMetersInStock = agg[0]?.total || 0;

  return NextResponse.json({ totalFabrics: total, categoriesCount: categories.length, totalMetersInStock });
}
