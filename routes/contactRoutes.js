import express from "express";
import {
  submitContact,
  getMessages,
  markAsRead,
  replyToMessage,
  deleteMessage,
} from "../controllers/contactController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public
router.post("/", submitContact);

// Admin
router.get("/", protect, getMessages);
router.put("/:id/read", protect, markAsRead);
router.post("/:id/reply", protect, replyToMessage);
router.delete("/:id", protect, deleteMessage);

export default router;