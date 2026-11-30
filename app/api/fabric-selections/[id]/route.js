import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import FabricSelection from "@/models/FabricSelection";
import { requireAuth } from "@/lib/auth";

// DELETE /api/fabric-selections/:id
export async function DELETE(req, { params }) {
  const { user, errorResponse } = await requireAuth(req);
  if (errorResponse) return errorResponse;

  try {
    await connectDB();
    const { id } = params;

    const selection = await FabricSelection.findById(id);
    if (!selection) {
      return NextResponse.json({ message: "Selected fabric record not found" }, { status: 404 });
    }

    // Only owner or admin/tailor can remove
    if (String(selection.userId) !== String(user._id) && user.role !== "admin" && user.role !== "tailor") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await selection.deleteOne();

    return NextResponse.json({ message: "Fabric selection removed successfully" });
  } catch (err) {
    return NextResponse.json(
      { message: err.message || "Failed to remove fabric selection" },
      { status: 500 }
    );
  }
}
