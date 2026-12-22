import mongoose from "mongoose";
import Wishlist from "../model/wishlistmodel.js";
import Product from "../model/productmodel.js";

// Add product to wishlist (User only)
const addToWishlist = async (req, res) => {
  try {
    const { productId } = req.body || {};

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        status: false,
        message: "please enter a valid productId",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        status: false,
        message: "product not found",
      });
    }

    const existing = await Wishlist.findOne({
      userId: req.user._id,
      productId,
    });
    if (existing) {
      return res.status(409).json({
        status: false,
        message: "product already in wishlist",
      });
    }

    const wishlistItem = await Wishlist.create({
      userId: req.user._id,
      productId,
    });

    await wishlistItem.populate([
      { path: "userId", select: "name email role" },
      { path: "productId" },
    ]);

    return res.status(201).json({
      status: true,
      message: "product added to wishlist",
      data: wishlistItem,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get logged-in user's wishlist (User only)
const getWishlist = async (req, res) => {
  try {
    const items = await Wishlist.find({ userId: req.user._id })
      .populate("userId", "name email role")
      .populate("productId")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      status: true,
      message: "wishlist fetched successfully",
      count: items.length,
      data: items,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get single wishlist item by ID (User only)
const getWishlistById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid wishlist id",
      });
    }

    const item = await Wishlist.findOne({ _id: id, userId: req.user._id })
      .populate("userId", "name email role")
      .populate("productId");

    if (!item) {
      return res.status(404).json({
        status: false,
        message: "wishlist item not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "wishlist item fetched successfully",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Update wishlist item productId (User only)
const updateWishlist = async (req, res) => {
  try {
    const { id } = req.params;
    const { productId } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid wishlist id",
      });
    }

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        status: false,
        message: "please enter a valid productId",
      });
    }

    const existingItem = await Wishlist.findOne({
      _id: id,
      userId: req.user._id,
    });
    if (!existingItem) {
      return res.status(404).json({
        status: false,
        message: "wishlist item not found",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        status: false,
        message: "product not found",
      });
    }

    const duplicate = await Wishlist.findOne({
      userId: req.user._id,
      productId,
      _id: { $ne: id },
    });
    if (duplicate) {
      return res.status(409).json({
        status: false,
        message: "product already in wishlist",
      });
    }

    existingItem.productId = productId;
    await existingItem.save();

    await existingItem.populate([
      { path: "userId", select: "name email role" },
      { path: "productId" },
    ]);

    return res.status(200).json({
      status: true,
      message: "wishlist updated successfully",
      data: existingItem,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Delete wishlist item by wishlist ID or product ID (User only)
const deleteWishlist = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid wishlist id",
      });
    }

    const deletedItem = await Wishlist.findOneAndDelete({
      userId: req.user._id,
      $or: [{ _id: id }, { productId: id }],
    });

    if (!deletedItem) {
      return res.status(404).json({
        status: false,
        message: "wishlist item not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "wishlist item deleted successfully",
      data: deletedItem,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

export {
  addToWishlist,
  getWishlist,
  getWishlistById,
  updateWishlist,
  deleteWishlist,
};
