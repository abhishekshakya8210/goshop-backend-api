import mongoose from "mongoose";
import Product from "../model/productmodel.js";
import { deleteFromImageKit, uploadToImageKit } from "../config/imagekit.js";

const parseNonNegativeNumber = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

// Create product (Admin only) 
const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock, image } = req.body || {};

    if (!name || !String(name).trim() || price === undefined || price === null || price === "") {
      return res.status(400).json({
        status: false,
        message: "please enter product name and price",
      });
    }

    const numericPrice = parseNonNegativeNumber(price);
    if (numericPrice === null) {
      return res.status(400).json({
        status: false,
        message: "please enter a valid non-negative price",
      });
    }

    let numericStock = 0;
    if (stock !== undefined && stock !== "") {
      numericStock = parseNonNegativeNumber(stock);
      if (numericStock === null) {
        return res.status(400).json({
          status: false,
          message: "please enter a valid non-negative stock",
        });
      }
    }

    let imageUrl = image ? String(image).trim() : "";
    let imageFileId = "";

    if (req.file) {
      const uploaded = await uploadToImageKit(req.file);
      imageUrl = uploaded.url || "";
      imageFileId = uploaded.fileId || "";
    }

    const product = await Product.create({
      name: String(name).trim(),
      description,
      price: numericPrice,
      category,
      stock: numericStock,
      image: imageUrl,
      imageFileId,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      status: true,
      message: "product created successfully",
      data: product,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get all products (User and Admin)
const getAllProducts = async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });

    return res.status(200).json({
      status: true,
      message: "products fetched successfully",
      count: products.length,
      data: products,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get single product by ID (User and Admin)
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid product id",
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({
        status: false,
        message: "product not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "product fetched successfully",
      data: product,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Update product (Admin only)
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid product id",
      });
    }

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({
        status: false,
        message: "product not found",
      });
    }

    const body = req.body || {};
    const allowedFields = ["name", "description", "price", "category", "stock", "image"];
    const updates = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0 && !req.file) {
      return res.status(400).json({
        status: false,
        message: "please provide fields or image to update",
      });
    }

    if (updates.price !== undefined) {
      const numericPrice = parseNonNegativeNumber(updates.price);
      if (numericPrice === null) {
        return res.status(400).json({
          status: false,
          message: "please enter a valid non-negative price",
        });
      }
      updates.price = numericPrice;
    }

    if (updates.stock !== undefined) {
      const numericStock = parseNonNegativeNumber(updates.stock);
      if (numericStock === null) {
        return res.status(400).json({
          status: false,
          message: "please enter a valid non-negative stock",
        });
      }
      updates.stock = numericStock;
    }

    if (req.file) {
      const uploaded = await uploadToImageKit(req.file);
      updates.image = uploaded.url || "";
      updates.imageFileId = uploaded.fileId || "";
      await deleteFromImageKit(existingProduct.imageFileId);
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      status: true,
      message: "product updated successfully",
      data: updatedProduct,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Delete product (Admin only)
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid product id",
      });
    }

    const deletedProduct = await Product.findByIdAndDelete(id);
    if (!deletedProduct) {
      return res.status(404).json({
        status: false,
        message: "product not found",
      });
    }

    await deleteFromImageKit(deletedProduct.imageFileId);

    return res.status(200).json({
      status: true,
      message: "product deleted successfully",
      data: deletedProduct,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

export {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
