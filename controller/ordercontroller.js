import mongoose from "mongoose";
import Order from "../model/ordermodel.js";
import Cart from "../model/cartmodel.js";
import Product from "../model/productmodel.js";

const ALLOWED_PAYMENT_METHODS = ["COD", "ONLINE"];
const ALLOWED_ORDER_STATUSES = ["placed", "confirmed", "shipped", "delivered", "cancelled"];
const ALLOWED_PAYMENT_STATUSES = ["pending", "paid", "failed"];

const parsePositiveInt = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 1 ? num : null;
};

// Place order from cart or explicit items (User only)
const placeOrder = async (req, res) => {
  try {
    const body = req.body || {};
    const addr = body.shippingAddress || body;

    const fullName = addr.fullName ? String(addr.fullName).trim() : "";
    const phone = addr.phone ? String(addr.phone).trim() : "";
    const address = addr.address ? String(addr.address).trim() : "";
    const city = addr.city ? String(addr.city).trim() : "";
    const pincode = addr.pincode ? String(addr.pincode).trim() : "";

    if (!fullName || !phone || !address || !city || !pincode) {
      return res.status(400).json({
        status: false,
        message: "please enter shippingAddress (fullName, phone, address, city, pincode)",
      });
    }

    const paymentMethod = body.paymentMethod
      ? String(body.paymentMethod).trim().toUpperCase()
      : "COD";

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({
        status: false,
        message: "paymentMethod must be COD or ONLINE",
      });
    }

    let orderedFromCart = false;
    const orderItems = [];
    const stockUpdates = [];

    if (Array.isArray(body.items) && body.items.length > 0) {
      for (const entry of body.items) {
        const { productId, quantity = 1 } = entry || {};
        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
          return res.status(400).json({
            status: false,
            message: "please provide valid productId for every item",
          });
        }

        const parsedQty = parsePositiveInt(quantity);
        if (parsedQty === null) {
          return res.status(400).json({
            status: false,
            message: "please provide valid quantity (minimum 1) for every item",
          });
        }

        const product = await Product.findById(productId);
        if (!product) {
          return res.status(404).json({
            status: false,
            message: `product not found: ${productId}`,
          });
        }

        if (product.stock > 0 && product.stock < parsedQty) {
          return res.status(400).json({
            status: false,
            message: `only ${product.stock} left in stock for ${product.name}`,
          });
        }

        orderItems.push({
          productId: product._id,
          name: product.name,
          price: product.price,
          quantity: parsedQty,
        });

        if (product.stock >= parsedQty) {
          stockUpdates.push({ productId: product._id, quantity: parsedQty });
        }
      }
    } else {
      orderedFromCart = true;
      const cartItems = await Cart.find({ userId: req.user._id }).populate("productId");

      if (!cartItems.length) {
        return res.status(400).json({
          status: false,
          message: "your cart is empty",
        });
      }

      for (const cartItem of cartItems) {
        const product = cartItem.productId;
        if (!product) {
          return res.status(404).json({
            status: false,
            message: "one of the products in your cart no longer exists",
          });
        }

        if (product.stock > 0 && product.stock < cartItem.quantity) {
          return res.status(400).json({
            status: false,
            message: `only ${product.stock} left in stock for ${product.name}`,
          });
        }

        orderItems.push({
          productId: product._id,
          name: product.name,
          price: product.price,
          quantity: cartItem.quantity,
        });

        if (product.stock >= cartItem.quantity) {
          stockUpdates.push({ productId: product._id, quantity: cartItem.quantity });
        }
      }
    }

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress: { fullName, phone, address, city, pincode },
      paymentMethod,
      paymentStatus: paymentMethod === "ONLINE" ? "paid" : "pending",
      orderStatus: "placed",
    });

    await Promise.all(
      stockUpdates.map(({ productId, quantity }) =>
        Product.findByIdAndUpdate(productId, { $inc: { stock: -quantity } })
      )
    );

    if (orderedFromCart) {
      await Cart.deleteMany({ userId: req.user._id });
    }

    await order.populate([
      { path: "userId", select: "name email role" },
      { path: "items.productId" },
    ]);

    return res.status(201).json({
      status: true,
      message: "order placed successfully",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get logged-in user's orders (User only)
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id })
      .populate("userId", "name email role")
      .populate("items.productId")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      status: true,
      message: "orders fetched successfully",
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get single order by ID (User views own order; Admin views any)
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid order id",
      });
    }

    const filter =
      req.user.role === "admin" ? { _id: id } : { _id: id, userId: req.user._id };

    const order = await Order.findOne(filter)
      .populate("userId", "name email role")
      .populate("items.productId");

    if (!order) {
      return res.status(404).json({
        status: false,
        message: "order not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "order fetched successfully",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Cancel own order (User only)
const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid order id",
      });
    }

    const order = await Order.findOne({ _id: id, userId: req.user._id });
    if (!order) {
      return res.status(404).json({
        status: false,
        message: "order not found",
      });
    }

    if (order.orderStatus === "delivered" || order.orderStatus === "cancelled") {
      return res.status(400).json({
        status: false,
        message: `order cannot be cancelled because it is already ${order.orderStatus}`,
      });
    }

    order.orderStatus = "cancelled";
    await order.save();

    return res.status(200).json({
      status: true,
      message: "order cancelled successfully",
      data: order,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Get all orders (Admin only)
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("userId", "name email role")
      .populate("items.productId")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      status: true,
      message: "all orders fetched successfully",
      count: orders.length,
      data: orders,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Update orderStatus / paymentStatus (Admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { orderStatus, paymentStatus } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid order id",
      });
    }

    if (!orderStatus && !paymentStatus) {
      return res.status(400).json({
        status: false,
        message: "please provide orderStatus or paymentStatus",
      });
    }

    const updates = {};
    if (orderStatus !== undefined) {
      if (!ALLOWED_ORDER_STATUSES.includes(orderStatus)) {
        return res.status(400).json({
          status: false,
          message: `orderStatus must be one of: ${ALLOWED_ORDER_STATUSES.join(", ")}`,
        });
      }
      updates.orderStatus = orderStatus;
    }

    if (paymentStatus !== undefined) {
      if (!ALLOWED_PAYMENT_STATUSES.includes(paymentStatus)) {
        return res.status(400).json({
          status: false,
          message: `paymentStatus must be one of: ${ALLOWED_PAYMENT_STATUSES.join(", ")}`,
        });
      }
      updates.paymentStatus = paymentStatus;
    }

    const updatedOrder = await Order.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate("userId", "name email role")
      .populate("items.productId");

    if (!updatedOrder) {
      return res.status(404).json({
        status: false,
        message: "order not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "order status updated successfully",
      data: updatedOrder,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

// Delete order (Admin only)
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        status: false,
        message: "invalid order id",
      });
    }

    const deletedOrder = await Order.findByIdAndDelete(id);
    if (!deletedOrder) {
      return res.status(404).json({
        status: false,
        message: "order not found",
      });
    }

    return res.status(200).json({
      status: true,
      message: "order deleted successfully",
      data: deletedOrder,
    });
  } catch (error) {
    return res.status(500).json({
      status: false,
      message: error.message,
    });
  }
};

export {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getAllOrders,
  updateOrderStatus,
  deleteOrder,
};
