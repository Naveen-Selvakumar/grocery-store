import express from "express";
import {
  createOrder,
  getMyOrders,
  getOrderHistory,
  getOrderById,
  predictQuantity,
  smartReorder,
  getAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
  deleteOrder
} from "../controllers/orderController.js";

import { protect, admin } from "../middleware/authMiddleware.js";

const router = express.Router();

// **USER ROUTES**
router.post("/", protect, createOrder);

// Order history with pagination and filtering
router.get("/history", protect, getOrderHistory);

// Get specific order by ID
router.get("/:orderId", protect, getOrderById);

// AI-based quantity prediction for a product
router.get("/:productId/predict-quantity", protect, predictQuantity);

// Smart reorder with AI predictions
router.post("/:orderId/reorder", protect, smartReorder);

// Legacy endpoint for backward compatibility
router.get("/my", protect, getMyOrders);

// Payment update
router.put("/:id/payment", protect, updatePaymentStatus);

// **ADMIN ROUTES**
router.get("/", protect, admin, getAllOrders);
router.put("/:id", protect, admin, updateOrderStatus);
router.delete("/:id", protect, admin, deleteOrder);

export default router;
