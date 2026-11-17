import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Fabric, { FABRIC_CATEGORIES } from "@/models/Fabric";
import { requireAdmin } from "@/lib/auth";

// GET /api/reports/fabrics
export async function GET(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();

  const [total, outOfStock, categoryAgg] = await Promise.all([
    Fabric.countDocuments(),
    Fabric.countDocuments({ availableQuantity: 0 }),
    Fabric.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const available = total - outOfStock;

  // Build category array with zero fill for all known categories
  const categoryMap = {};
  FABRIC_CATEGORIES.forEach((c) => { categoryMap[c] = 0; });
  categoryAgg.forEach(({ _id, count }) => {
    if (_id) categoryMap[_id] = count;
  });

  const byCategory = Object.entries(categoryMap).map(([name, count]) => ({
    name,
    count,
  }));

  return NextResponse.json({
    total,
    available,
    outOfStock,
    byCategory,
  });
}
