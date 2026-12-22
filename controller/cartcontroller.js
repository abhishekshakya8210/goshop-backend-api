import mongoose from "mongoose";
import Cart from "../model/cartmodel.js";
import Product from "../model/productmodel.js";

const parsePositiveInt = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 1 ? num : null;
};

// Add product to cart (User only)
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body || {};

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        status: false,
        message: "please enter a valid productId",
      });
    }

    const parsedQty = parsePositiveInt(quantity);
    if (parsedQty === null) {
      return res.status(400).json({
        status: false,
        message: "please enter a valid quantity (minimum 1)",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({
        status: false,
        message: "product not found",
      });
    }

    const existingItem = await Cart.findOne({
      userId: req.user._id,
      productId,
    });

    if (existingItem) {
      existingItem.quantity += parsedQty;
      await existingItem.save();
      await existingItem.populate([
        { path: "userId", select: "name email role" },
        { path: "productId" },
      ]);

      return res.status(200).json({
        status: true,
        message: "cart quantity updated",
        data: existingItem,
      });
    }

    const cartItem = await Cart.create({
      userId: req.user._id,
      productId,
      quantity: parsedQty,
    });

    await cartItem.populate([
      { path: "userId", select: "name email role" },
      { path: "productId" },
    ]);

    return res.status(201).json({
      status: true,
      message: "product added to cart",
      data: cartItem,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get logged-in user's cart (User only)
const getCart = async (req, res) => {
  try {
    const items = await Cart.find({ userId: req.user._id })
      .populate("userId", "name email role")
      .populate("productId")
      .sort({ createdAt: -1 });

    const totalAmount = items.reduce((sum, item) => {
      const price = item.productId?.price || 0;
      return sum + price * item.quantity;
    }, 0);

    return res.status(200).json({
      status: true,
      message: "cart fetched successfully",
      count: items.length,
      totalAmount,
      data: items,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get single cart item by cart ID (User only)
const getCartById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid cart id",
      });
    }

    const item = await Cart.findOne({ _id: id, userId: req.user._id })
      .populate("userId", "name email role")
      .populate("productId");

    if (!item) {
      return res.status(404).json({
        status: false,
        message: "cart item not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "cart item fetched successfully",
      data: item,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Update cart item quantity by cart ID or product ID (User only)
const updateCart = async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid cart id",
      });
    }

    const parsedQty = parsePositiveInt(quantity);
    if (parsedQty === null) {
      return res.status(400).json({
        status: false,
        message: "please enter a valid quantity (minimum 1)",
      });
    }

    const cartItem = await Cart.findOne({
      userId: req.user._id,
      $or: [{ _id: id }, { productId: id }],
    });

    if (!cartItem) {
      return res.status(404).json({
        status: false,
        message: "cart item not found",
      });
    }

    cartItem.quantity = parsedQty;
    await cartItem.save();

    await cartItem.populate([
      { path: "userId", select: "name email role" },
      { path: "productId" },
    ]);

    return res.status(200).json({
      status: true,
      message: "cart updated successfully",
      data: cartItem,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Delete single cart item by cart ID or product ID (User only)
const deleteCart = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid cart id",
      });
    }

    const deletedItem = await Cart.findOneAndDelete({
      userId: req.user._id,
      $or: [{ _id: id }, { productId: id }],
    });

    if (!deletedItem) {
      return res.status(404).json({
        status: false,
        message: "cart item not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "cart item deleted successfully",
      data: deletedItem,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Clear entire cart for logged-in user (User only)
const clearCart = async (req, res) => {
  try {
    const result = await Cart.deleteMany({ userId: req.user._id });

    return res.status(200).json({
      status: true,
      message: "cart cleared successfully",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

export {
  addToCart,
  getCart,
  getCartById,
  updateCart,
  deleteCart,
  clearCart,
};
