import express from "express";
import {
  addToCart,
  getCart,
  getCartById,
  updateCart,
  deleteCart,
  clearCart,
} from "../controller/cartcontroller.js";
import { verifyToken, authorizeRoles } from "../middleware/authmiddleware.js";

const router = express.Router();

// User role only Cart CRUD operations
router.post("/cart", verifyToken, authorizeRoles("user"), addToCart);
router.get("/cart", verifyToken, authorizeRoles("user"), getCart);
router.get("/cart/:id", verifyToken, authorizeRoles("user"), getCartById);
router.put("/cart/:id", verifyToken, authorizeRoles("user"), updateCart);
router.delete("/cart/:id", verifyToken, authorizeRoles("user"), deleteCart);
router.delete("/cart", verifyToken, authorizeRoles("user"), clearCart);

export default router;
