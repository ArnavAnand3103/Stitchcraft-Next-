import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Fabric from "@/models/Fabric";
import { requireAuth, requireAdmin } from "@/lib/auth";

export async function GET(req) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "";
  const color = searchParams.get("color") || "";

  const query = {};
  if (search) query.name = { $regex: search, $options: "i" };
  if (category) query.category = category;
  if (color) query.color = { $regex: color, $options: "i" };

  const fabrics = await Fabric.find(query).sort({ createdAt: -1 });
  return NextResponse.json({ fabrics });
}

export async function POST(req) {
  const { user, errorResponse } = await requireAdmin(req);
  if (errorResponse) return errorResponse;

  await connectDB();
  const body = await req.json();
  const { name, category, color, description, pricePerMeter, availableQuantity, imageUrl } = body;

  if (!name || !category || !color || pricePerMeter === undefined || availableQuantity === undefined) {
    return NextResponse.json({ message: "Name, category, color, price and quantity are required" }, { status: 400 });
  }

  const fabric = await Fabric.create({ name, category, color, description, pricePerMeter, availableQuantity, imageUrl });
  return NextResponse.json({ fabric, message: "Fabric added" }, { status: 201 });
}
