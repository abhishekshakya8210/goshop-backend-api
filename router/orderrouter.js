import express from "express";
import {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
} from "../controller/ordercontroller.js";
import { verifyToken, authorizeRoles } from "../middleware/authmiddleware.js";

const router = express.Router();

// User routes
router.post("/orders", verifyToken, authorizeRoles("user"), placeOrder);
router.get("/orders", verifyToken, authorizeRoles("user"), getMyOrders);
router.get("/orders/:id", verifyToken, authorizeRoles("user", "admin"), getOrderById);
router.put("/orders/:id/cancel", verifyToken, authorizeRoles("user"), cancelOrder);

// Admin routes
router.get("/admin/orders", verifyToken, authorizeRoles("admin"), getAllOrders);
router.put("/admin/orders/:id", verifyToken, authorizeRoles("admin"), updateOrderStatus);
router.delete("/admin/orders/:id", verifyToken, authorizeRoles("admin"), deleteOrder);

export default router;
