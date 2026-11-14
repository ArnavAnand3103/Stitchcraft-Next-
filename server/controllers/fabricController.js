import mongoose from "mongoose";
import Fabric, { FABRIC_CATEGORIES } from "../models/Fabric.js";
import FabricSelection from "../models/FabricSelection.js";
import Customer from "../models/Customer.js";

// Helper: resolve Customer document for a user
const getOrCreateCustomerForUser = async (user) => {
  let customer = await Customer.findOne({ email: user.email });
  if (!customer) {
    customer = await Customer.create({
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      status: "active",
    });
  }
  return customer;
};

// ─── GET /api/fabrics ────────────────────────────────────────────────────────
// Browse fabrics with optional search, category, and color filters
export const getFabrics = async (req, res, next) => {
  try {
    const { search, category, color } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const q = String(search).trim();
      filter.$or = [
        { name: { $regex: q, $options: "i" } },
        { description: { $regex: q, $options: "i" } },
        { color: { $regex: q, $options: "i" } },
      ];
    }

    if (category && category !== "All") {
      filter.category = category;
    }

    if (color && color !== "All") {
      filter.color = { $regex: new RegExp(`^${color.trim()}$`, "i") };
    }

    const fabrics = await Fabric.find(filter).sort({ createdAt: -1 });

    // Distinct colors available in the database for the filter dropdown
    const availableColors = await Fabric.distinct("color");

    res.json({
      fabrics,
      count: fabrics.length,
      availableColors: availableColors.filter(Boolean).sort(),
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/fabrics/stats ──────────────────────────────────────────────────
// Stats for admin overview
export const getFabricStats = async (req, res, next) => {
  try {
    const totalFabrics = await Fabric.countDocuments();
    const categories = await Fabric.distinct("category");
    const categoriesCount = categories.length;

    const stockAgg = await Fabric.aggregate([
      {
        $group: {
          _id: null,
          totalMeters: { $sum: "$availableQuantity" },
          outOfStock: {
            $sum: { $cond: [{ $lte: ["$availableQuantity", 0] }, 1, 0] },
          },
        },
      },
    ]);

    const totalMetersInStock = stockAgg[0]?.totalMeters || 0;
    const outOfStockCount = stockAgg[0]?.outOfStock || 0;

    res.json({
      totalFabrics,
      categoriesCount,
      totalMetersInStock,
      inStockFabrics: totalFabrics - outOfStockCount,
      outOfStockCount,
    });
  } catch (err) {
    next(err);
  }
};

// ─── GET /api/fabrics/:id ────────────────────────────────────────────────────
export const getFabricById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid fabric ID format" });
    }

    const fabric = await Fabric.findById(id);
    if (!fabric) {
      return res.status(404).json({ message: "Fabric not found" });
    }

    res.json({ fabric });
  } catch (err) {
    next(err);
  }
};

// ─── POST /api/fabrics (Admin only) ──────────────────────────────────────────
export const createFabric = async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const category = String(req.body.category || "").trim();
    const color = String(req.body.color || "").trim();
    const description = String(req.body.description || "").trim();
    const imageUrl = String(req.body.imageUrl || "").trim();

    const pricePerMeter = Number(req.body.pricePerMeter);
    const availableQuantity = Number(req.body.availableQuantity);

    if (!name || name.length < 2) {
      return res.status(400).json({ message: "Fabric name must be at least 2 characters" });
    }
    if (!category || !FABRIC_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: `Category must be one of: ${FABRIC_CATEGORIES.join(", ")}`,
      });
    }
    if (!color) {
      return res.status(400).json({ message: "Fabric color is required" });
    }
    if (isNaN(pricePerMeter) || pricePerMeter < 0) {
      return res.status(400).json({ message: "Price per meter must be a non-negative number" });
    }
    if (isNaN(availableQuantity) || availableQuantity < 0) {
      return res.status(400).json({ message: "Available quantity must be a non-negative number" });
    }

    const fabric = await Fabric.create({
      name,
      category,
      color,
      description,
      pricePerMeter,
      availableQuantity,
      imageUrl,
    });

    res.status(201).json({
      fabric,
      message: "Fabric added to catalog successfully",
    });
  } catch (err) {
    next(err);
  }
};

// ─── PUT /api/fabrics/:id (Admin only) ───────────────────────────────────────
export const updateFabric = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid fabric ID format" });
    }

    const fabric = await Fabric.findById(id);
    if (!fabric) {
      return res.status(404).json({ message: "Fabric not found" });
    }

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name.length < 2) {
        return res.status(400).json({ message: "Fabric name must be at least 2 characters" });
      }
      fabric.name = name;
    }

    if (req.body.category !== undefined) {
      const category = String(req.body.category).trim();
      if (!FABRIC_CATEGORIES.includes(category)) {
        return res.status(400).json({
          message: `Category must be one of: ${FABRIC_CATEGORIES.join(", ")}`,
        });
      }
      fabric.category = category;
    }

    if (req.body.color !== undefined) {
      const color = String(req.body.color).trim();
      if (!color) return res.status(400).json({ message: "Color cannot be empty" });
      fabric.color = color;
    }

    if (req.body.description !== undefined) {
      fabric.description = String(req.body.description).trim();
    }

    if (req.body.imageUrl !== undefined) {
      fabric.imageUrl = String(req.body.imageUrl).trim();
    }

    if (req.body.pricePerMeter !== undefined) {
      const price = Number(req.body.pricePerMeter);
      if (isNaN(price) || price < 0) {
        return res.status(400).json({ message: "Price per meter must be a non-negative number" });
      }
      fabric.pricePerMeter = price;
    }

    if (req.body.availableQuantity !== undefined) {
      const qty = Number(req.body.availableQuantity);
      if (isNaN(qty) || qty < 0) {
        return res.status(400).json({ message: "Available quantity must be a non-negative number" });
      }
      fabric.availableQuantity = qty;
    }

    await fabric.save();

    res.json({
      fabric,
      message: "Fabric details updated successfully",
    });
  } catch (err) {
    next(err);
  }
};

// ─── DELETE /api/fabrics/:id (Admin only) ────────────────────────────────────
export const deleteFabric = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid fabric ID format" });
    }

    const fabric = await Fabric.findByIdAndDelete(id);
    if (!fabric) {
      return res.status(404).json({ message: "Fabric not found" });
    }

    // Optionally remove orphaned selections
    await FabricSelection.deleteMany({ fabricId: id });

    res.json({ message: "Fabric removed from catalog successfully" });
  } catch (err) {
    next(err);
  }
};

// ─── FABRIC SELECTIONS ───────────────────────────────────────────────────────

// POST /api/fabric-selections
// Customer selects a fabric with a requested quantity
export const createFabricSelection = async (req, res, next) => {
  try {
    const { fabricId, notes } = req.body;
    const quantity = Number(req.body.quantity);

    if (!fabricId || !mongoose.Types.ObjectId.isValid(fabricId)) {
      return res.status(400).json({ message: "Valid fabric ID is required" });
    }

    if (isNaN(quantity) || quantity <= 0) {
      return res.status(400).json({ message: "Please specify a quantity greater than 0 meters" });
    }

    const fabric = await Fabric.findById(fabricId);
    if (!fabric) {
      return res.status(404).json({ message: "Fabric not found in catalog" });
    }

    if (quantity > fabric.availableQuantity) {
      return res.status(400).json({
        message: `Requested quantity (${quantity}m) exceeds available stock (${fabric.availableQuantity}m)`,
      });
    }

    const customer = await getOrCreateCustomerForUser(req.user);

    const pricePerMeter = fabric.pricePerMeter;
    const totalPrice = Number((pricePerMeter * quantity).toFixed(2));

    const selection = await FabricSelection.create({
      userId: req.user._id,
      customerId: customer._id,
      fabricId: fabric._id,
      quantity,
      pricePerMeter,
      totalPrice,
      notes: notes ? String(notes).trim() : "",
    });

    const populated = await FabricSelection.findById(selection._id).populate("fabricId");

    res.status(201).json({
      selection: populated,
      message: `${fabric.name} (${quantity}m) added to your selected fabrics`,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/fabric-selections/my
// Customer views their own selections
export const getMyFabricSelections = async (req, res, next) => {
  try {
    const selections = await FabricSelection.find({ userId: req.user._id })
      .populate("fabricId")
      .sort({ createdAt: -1 });

    const totalCost = selections.reduce((sum, item) => sum + (item.totalPrice || 0), 0);
    const totalMeters = selections.reduce((sum, item) => sum + (item.quantity || 0), 0);

    res.json({
      selections,
      count: selections.length,
      totalCost: Number(totalCost.toFixed(2)),
      totalMeters: Number(totalMeters.toFixed(2)),
    });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/fabric-selections/:id
// Customer removes a selection
export const deleteFabricSelection = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid selection ID format" });
    }

    const selection = await FabricSelection.findById(id);
    if (!selection) {
      return res.status(404).json({ message: "Selected fabric record not found" });
    }

    // Only owner or admin can remove
    if (
      String(selection.userId) !== String(req.user._id) &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({ message: "Forbidden" });
    }

    await selection.deleteOne();

    res.json({ message: "Fabric selection removed successfully" });
  } catch (err) {
    next(err);
  }
};

// GET /api/fabric-selections/all (Admin only)
// Administrator views all customer fabric selections
export const getAllFabricSelections = async (req, res, next) => {
  try {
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

    res.json({
      selections,
      count: selections.length,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      totalMetersSelected: Number(totalMetersSelected.toFixed(2)),
      uniqueCustomers: distinctUserIds.size,
    });
  } catch (err) {
    next(err);
  }
};
