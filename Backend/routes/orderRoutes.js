import express from "express";
import {
  createOrder,
  getOrders,
  deleteOrder,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { requireAdmin, requireAuth, requireCustomer } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", requireAuth, getOrders);
router.post("/", requireCustomer, createOrder);
router.patch("/:id/status", requireAdmin, updateOrderStatus);
router.delete("/:id", requireAuth, deleteOrder);

export default router;
