import { Router } from "express";
import {
  getFabrics,
  getFabricStats,
  getFabricById,
  createFabric,
  updateFabric,
  deleteFabric,
  createFabricSelection,
  getMyFabricSelections,
  getAllFabricSelections,
  deleteFabricSelection,
} from "../controllers/fabricController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

// ─── Fabric Catalog Routes ───────────────────────────────────────────────────
// Anyone authenticated can browse fabrics
router.get("/stats", protect, authorize("admin"), getFabricStats);
router.get("/", protect, getFabrics);
router.get("/:id", protect, getFabricById);

// Admin only fabric management
router.post("/", protect, authorize("admin"), createFabric);
router.put("/:id", protect, authorize("admin"), updateFabric);
router.delete("/:id", protect, authorize("admin"), deleteFabric);

export default router;

// ─── Fabric Selection Routes Router ──────────────────────────────────────────
export const selectionRouter = Router();

selectionRouter.use(protect);
selectionRouter.get("/all", authorize("admin"), getAllFabricSelections);
selectionRouter.post("/", createFabricSelection);
selectionRouter.get("/my", getMyFabricSelections);
selectionRouter.delete("/:id", deleteFabricSelection);
