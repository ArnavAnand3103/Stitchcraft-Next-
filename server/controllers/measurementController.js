import mongoose from "mongoose";
import Measurement from "../models/Measurement.js";
import Customer from "../models/Customer.js";

const VALID_GARMENTS = [
  "Shirt",
  "T-Shirt",
  "Trouser",
  "Jeans",
  "Kurta",
  "Suit",
  "Blouse",
  "Dress",
  "Other",
];

const MEASUREMENT_FIELDS = [
  "chest",
  "waist",
  "hip",
  "shoulder",
  "neck",
  "sleeveLength",
  "armLength",
  "shirtLength",
  "trouserLength",
  "inseam",
];

// Helper to parse numeric measurement values
const parseMeasurementValue = (val) => {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (isNaN(num)) throw new Error("Measurement values must be valid numbers");
  if (num < 0) throw new Error("Measurement values cannot be negative");
  return num;
};

// Helper: find or create a Customer record for a logged-in user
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

// ─── Customer self-service: GET /api/measurements/my ────────────────────────
export const getMyMeasurements = async (req, res, next) => {
  try {
    const customer = await getOrCreateCustomerForUser(req.user);
    const measurements = await Measurement.find({ customerId: customer._id })
      .populate("customerId", "name email phone")
      .sort({ createdAt: -1 });
    res.json({ measurements, count: measurements.length });
  } catch (err) {
    next(err);
  }
};

// ─── Customer self-service: POST /api/measurements/my ───────────────────────
export const saveMyMeasurement = async (req, res, next) => {
  try {
    const customer = await getOrCreateCustomerForUser(req.user);
    const { garmentType, measurementDate, notes } = req.body;

    if (!garmentType || !VALID_GARMENTS.includes(garmentType)) {
      return res.status(400).json({
        message: `Garment type is required and must be one of: ${VALID_GARMENTS.join(", ")}`,
      });
    }

    const newRecord = {
      customerId: customer._id,
      garmentType,
      measurementDate: measurementDate ? new Date(measurementDate) : new Date(),
      notes: notes ? String(notes).trim() : "",
    };

    for (const field of MEASUREMENT_FIELDS) {
      if (req.body[field] !== undefined) {
        newRecord[field] = parseMeasurementValue(req.body[field]);
      }
    }

    let measurement = await Measurement.create(newRecord);
    measurement = await measurement.populate("customerId", "name email phone");

    res.status(201).json({
      measurement,
      message: "Your measurements have been saved successfully",
    });
  } catch (err) {
    if (err.message && err.message.includes("Measurement")) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

// ─── Customer self-service: PUT /api/measurements/my/:id ────────────────────
export const updateMyMeasurement = async (req, res, next) => {
  try {
    const customer = await getOrCreateCustomerForUser(req.user);
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid measurement ID" });
    }

    const measurement = await Measurement.findById(id);
    if (!measurement) {
      return res.status(404).json({ message: "Measurement record not found" });
    }

    // Customers can only edit their OWN measurements
    if (String(measurement.customerId) !== String(customer._id)) {
      return res.status(403).json({ message: "You can only edit your own measurements" });
    }

    const { garmentType, measurementDate, notes } = req.body;

    if (garmentType) {
      if (!VALID_GARMENTS.includes(garmentType)) {
        return res.status(400).json({
          message: `Garment type must be one of: ${VALID_GARMENTS.join(", ")}`,
        });
      }
      measurement.garmentType = garmentType;
    }

    if (measurementDate !== undefined) {
      measurement.measurementDate = measurementDate ? new Date(measurementDate) : new Date();
    }

    if (notes !== undefined) {
      measurement.notes = String(notes).trim();
    }

    for (const field of MEASUREMENT_FIELDS) {
      if (req.body[field] !== undefined) {
        measurement[field] = parseMeasurementValue(req.body[field]);
      }
    }

    await measurement.save();
    await measurement.populate("customerId", "name email phone");

    res.json({
      measurement,
      message: "Your measurements have been updated successfully",
    });
  } catch (err) {
    if (err.message && err.message.includes("Measurement")) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

// ─── Customer self-service: DELETE /api/measurements/my/:id ─────────────────
export const deleteMyMeasurement = async (req, res, next) => {
  try {
    const customer = await getOrCreateCustomerForUser(req.user);
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid measurement ID" });
    }

    const measurement = await Measurement.findById(id);
    if (!measurement) {
      return res.status(404).json({ message: "Measurement record not found" });
    }

    if (String(measurement.customerId) !== String(customer._id)) {
      return res.status(403).json({ message: "You can only delete your own measurements" });
    }

    await measurement.deleteOne();
    res.json({ message: "Measurement record deleted successfully" });
  } catch (err) {
    next(err);
  }
};

// ─── Admin routes below ──────────────────────────────────────────────────────

// GET /api/measurements
export const getMeasurements = async (req, res, next) => {
  try {
    const filter = {};
    const { garmentType, search } = req.query;

    if (garmentType && garmentType !== "All") {
      filter.garmentType = garmentType;
    }

    if (search && String(search).trim()) {
      const queryStr = String(search).trim();
      const matchingCustomers = await Customer.find({
        $or: [
          { name: { $regex: queryStr, $options: "i" } },
          { email: { $regex: queryStr, $options: "i" } },
        ],
      }).select("_id");

      const customerIds = matchingCustomers.map((c) => c._id);
      filter.customerId = { $in: customerIds };
    }

    const measurements = await Measurement.find(filter)
      .populate("customerId", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ measurements, count: measurements.length });
  } catch (err) {
    next(err);
  }
};

// GET /api/measurements/stats
export const getMeasurementStats = async (req, res, next) => {
  try {
    const totalMeasurements = await Measurement.countDocuments();
    const distinctCustomers = await Measurement.distinct("customerId");
    const totalCustomersMeasured = distinctCustomers.length;

    // Recent measurements in the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const recentMeasurements = await Measurement.countDocuments({
      createdAt: { $gte: thirtyDaysAgo },
    });

    res.json({
      totalMeasurements,
      totalCustomersMeasured,
      recentMeasurements,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/measurements/:id
export const getMeasurementById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid measurement ID format" });
    }

    const measurement = await Measurement.findById(id).populate(
      "customerId",
      "name email phone"
    );

    if (!measurement) {
      return res.status(404).json({ message: "Measurement record not found" });
    }

    res.json({ measurement });
  } catch (err) {
    next(err);
  }
};

// POST /api/measurements
export const createMeasurement = async (req, res, next) => {
  try {
    const { customerId, garmentType, measurementDate, notes } = req.body;

    if (!customerId) {
      return res.status(400).json({ message: "Customer selection is required" });
    }
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({ message: "Invalid customer ID" });
    }

    const customerExists = await Customer.findById(customerId);
    if (!customerExists) {
      return res.status(404).json({ message: "Selected customer does not exist" });
    }

    if (!garmentType || !VALID_GARMENTS.includes(garmentType)) {
      return res.status(400).json({
        message: `Garment type is required and must be one of: ${VALID_GARMENTS.join(", ")}`,
      });
    }

    const newRecord = {
      customerId,
      garmentType,
      measurementDate: measurementDate ? new Date(measurementDate) : new Date(),
      notes: notes ? String(notes).trim() : "",
    };

    // Extract & validate numeric measurements
    for (const field of MEASUREMENT_FIELDS) {
      if (req.body[field] !== undefined) {
        newRecord[field] = parseMeasurementValue(req.body[field]);
      }
    }

    let measurement = await Measurement.create(newRecord);
    measurement = await measurement.populate("customerId", "name email phone");

    res.status(201).json({
      measurement,
      message: "Measurement record saved successfully",
    });
  } catch (err) {
    if (err.message && err.message.includes("Measurement")) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

// PUT /api/measurements/:id
export const updateMeasurement = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid measurement ID format" });
    }

    const measurement = await Measurement.findById(id);
    if (!measurement) {
      return res.status(404).json({ message: "Measurement record not found" });
    }

    const { customerId, garmentType, measurementDate, notes } = req.body;

    if (customerId) {
      if (!mongoose.Types.ObjectId.isValid(customerId)) {
        return res.status(400).json({ message: "Invalid customer ID" });
      }
      const customerExists = await Customer.findById(customerId);
      if (!customerExists) {
        return res.status(404).json({ message: "Selected customer does not exist" });
      }
      measurement.customerId = customerId;
    }

    if (garmentType) {
      if (!VALID_GARMENTS.includes(garmentType)) {
        return res.status(400).json({
          message: `Garment type must be one of: ${VALID_GARMENTS.join(", ")}`,
        });
      }
      measurement.garmentType = garmentType;
    }

    if (measurementDate !== undefined) {
      measurement.measurementDate = measurementDate
        ? new Date(measurementDate)
        : new Date();
    }

    if (notes !== undefined) {
      measurement.notes = String(notes).trim();
    }

    for (const field of MEASUREMENT_FIELDS) {
      if (req.body[field] !== undefined) {
        measurement[field] = parseMeasurementValue(req.body[field]);
      }
    }

    await measurement.save();
    await measurement.populate("customerId", "name email phone");

    res.json({
      measurement,
      message: "Measurement record updated successfully",
    });
  } catch (err) {
    if (err.message && err.message.includes("Measurement")) {
      return res.status(400).json({ message: err.message });
    }
    next(err);
  }
};

// DELETE /api/measurements/:id
export const deleteMeasurement = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid measurement ID format" });
    }

    const measurement = await Measurement.findByIdAndDelete(id);
    if (!measurement) {
      return res.status(404).json({ message: "Measurement record not found" });
    }

    res.json({ message: "Measurement record deleted successfully" });
  } catch (err) {
    next(err);
  }
};
