import { Router } from "express";
import {
  getMeasurements,
  getMeasurementStats,
  getMeasurementById,
  createMeasurement,
  updateMeasurement,
  deleteMeasurement,
  getMyMeasurements,
  saveMyMeasurement,
  updateMyMeasurement,
  deleteMyMeasurement,
} from "../controllers/measurementController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

// All routes require login
router.use(protect);

// ─── Customer self-service routes (any logged-in customer) ───────────────────
// GET  /api/measurements/my        → customer sees their own measurements
// POST /api/measurements/my        → customer saves a new measurement
// PUT  /api/measurements/my/:id    → customer updates their own measurement
// DELETE /api/measurements/my/:id  → customer deletes their own measurement
router.get("/my", getMyMeasurements);
router.post("/my", saveMyMeasurement);
router.put("/my/:id", updateMyMeasurement);
router.delete("/my/:id", deleteMyMeasurement);

// ─── Admin-only routes ───────────────────────────────────────────────────────
router.use(authorize("admin"));

router.get("/stats", getMeasurementStats);
router.get("/", getMeasurements);
router.post("/", createMeasurement);
router.get("/:id", getMeasurementById);
router.put("/:id", updateMeasurement);
router.delete("/:id", deleteMeasurement);

export default router;
