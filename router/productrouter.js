import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controller/productcontroller.js";
import { verifyToken, authorizeRoles } from "../middleware/authmiddleware.js";
import { uploadProductImage } from "../middleware/uploadmiddleware.js";

const router = express.Router();

// User and Admin can view products
router.get("/products", verifyToken, authorizeRoles("user", "admin"), getAllProducts);
router.get("/products/:id", verifyToken, authorizeRoles("user", "admin"), getProductById);

// Admin only CRUD operations
router.post("/products", verifyToken, authorizeRoles("admin"), uploadProductImage, createProduct);
router.put("/products/:id", verifyToken, authorizeRoles("admin"), uploadProductImage, updateProduct);
router.delete("/products/:id", verifyToken, authorizeRoles("admin"), deleteProduct);

export default router;
