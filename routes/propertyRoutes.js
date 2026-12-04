import express from "express";
import {
  getProperties,
  getPropertyById,
  createProperty,
  updateProperty,
  deleteProperty,
  getCategories,
  renameCategory,
} from "../controllers/propertyController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Public
router.get("/", getProperties);
router.get("/categories", getCategories); // MUST be before /:id
router.get("/:id", getPropertyById);

// Protected (admin only)
router.post("/", protect, upload.array("images", 10), createProperty);
router.put("/categories/rename", protect, renameCategory); // MUST be before /:id
router.put("/:id", protect, upload.array("images", 10), updateProperty);
router.delete("/:id", protect, deleteProperty);

export default router;