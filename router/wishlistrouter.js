import express from "express";
import {
  addToWishlist,
  getWishlist,
  getWishlistById,
  updateWishlist,
  deleteWishlist,
} from "../controller/wishlistcontroller.js";
import { verifyToken, authorizeRoles } from "../middleware/authmiddleware.js";

const router = express.Router();

// User role only CRUD operations
router.post("/wishlist", verifyToken, authorizeRoles("user"), addToWishlist);
router.get("/wishlist", verifyToken, authorizeRoles("user"), getWishlist);
router.get("/wishlist/:id", verifyToken, authorizeRoles("user"), getWishlistById);
router.put("/wishlist/:id", verifyToken, authorizeRoles("user"), updateWishlist);
router.delete("/wishlist/:id", verifyToken, authorizeRoles("user"), deleteWishlist);

export default router;
