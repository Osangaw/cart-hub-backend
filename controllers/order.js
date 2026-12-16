const Cart = require("../models/cart");
const Order = require("../models/order");
const Product = require("../models/product");

const STAGE_RANK = {
  ordered: 1,
  packed: 2,
  shipped: 3,
  delivered: 4,
};

exports.addOrder = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    if (!userId) {
      return res.status(400).json({ error: "User ID not found in token." });
    }

    const { totalAmount, items, addressId, paymentType, paymentInfo } = req.body;

    if (!items || items.length === 0) {
      return res
        .status(400)
        .json({ message: "Order must contain at least one item" });
    }

    // Define Status
    const orderStatus = [
      { type: "ordered", date: new Date(), isCompleted: true },
      { type: "packed", isCompleted: false },
      { type: "shipped", isCompleted: false },
      { type: "delivered", isCompleted: false },
    ];

    // Define Payment Status
    let paymentStatus = "pending";
    if (paymentType === "cod") {
      paymentStatus = "pending";
    } else if (paymentType === "card") {
      if (!paymentInfo || !paymentInfo.reference) {
        return res
          .status(400)
          .json({ message: "Payment reference required for online orders" });
      }
      paymentStatus = "completed";
    }

    // Lookup products to attach verified seller IDs & decrement stock
    const productIds = items.map((i) => i.productId);
    const dbProducts = await Product.find({ _id: { $in: productIds } });
    const productMap = new Map(dbProducts.map((p) => [String(p._id), p]));

    const enrichedItems = items.map((item) => {
      const dbProd = productMap.get(String(item.productId));
      return {
        productId: item.productId,
        seller: dbProd?.seller || null,
        payablePrice: item.payablePrice,
        purchasedQty: item.purchasedQty,
        itemStatus: "ordered",
      };
    });

    const order = new Order({
      user: userId,
      addressId,
      totalAmount,
      items: enrichedItems,
      paymentStatus,
      paymentType,
      paymentInfo,
      orderStatus,
    });

    const savedOrder = await order.save();

    // Decrement product stock safely
    for (const item of enrichedItems) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { quantity: -Math.abs(Number(item.purchasedQty || 1)) },
      });
    }

    // Clear cart
    await Cart.deleteOne({ userId });

    return res.status(201).json({
      message: "Order placed successfully",
      order: savedOrder,
    });
  } catch (error) {
    console.log("Add Order Error", error);
    return res.status(400).json({ error: error.message });
  }
};

exports.getOrders = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;

    const orders = await Order.find({ user: userId })
      .select(
        "_id paymentStatus paymentType orderStatus items totalAmount createdAt addressId"
      )
      .populate("items.productId", "name image images")
      .populate("items.seller", "name sellerProfile.storeName")
      .populate("addressId")
      .sort({ createdAt: -1 });

    return res.status(200).json({ orders });
  } catch (error) {
    console.log("Get Orders Error:", error);
    return res.status(400).json({ error: error.message });
  }
};

// (Seller) Fetch orders containing the logged-in vendor's products
exports.getSellerOrders = async (req, res) => {
  try {
    const sellerId = String(req.user.id || req.user._id);

    const rawOrders = await Order.find({ "items.seller": sellerId })
      .populate("user", "name email phoneNumber")
      .populate("items.productId", "name image images")
      .populate("addressId")
      .sort({ createdAt: -1 });

    let sellerSales = 0;

    // Filter each order down to this seller's items and calculate their payout total
    const orders = rawOrders.map((orderDoc) => {
      const orderObj = orderDoc.toObject();
      const vendorItems = orderObj.items.filter(
        (item) => item.seller && String(item.seller) === sellerId
      );
      const vendorSubtotal = vendorItems.reduce(
        (sum, item) => sum + item.payablePrice * item.purchasedQty,
        0
      );

      if (orderObj.paymentStatus === "completed") {
        sellerSales += vendorSubtotal;
      }

      return {
        ...orderObj,
        items: vendorItems,
        vendorSubtotal,
      };
    });

    return res.status(200).json({ orders, totalSales: sellerSales });
  } catch (error) {
    console.log("Get Seller Orders Error:", error);
    return res.status(400).json({ error: error.message });
  }
};

// (Admin)
exports.allOrders = async (req, res) => {
  try {
    const orders = await Order.find({})
      .populate("user", "name email")
      .populate("items.productId", "name image images")
      .populate("items.seller", "name sellerProfile.storeName")
      .populate("addressId")
      .sort({ createdAt: -1 });

    const totalSales = orders.reduce((acc, order) => {
      return order.paymentStatus === "completed" ? acc + order.totalAmount : acc;
    }, 0);

    return res.status(200).json({ orders, totalSales });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

// Supports both Admin (full order) and Seller (their own items inside the order)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId, type } = req.body;
    const targetOrderId = orderId || req.params.id;
    const userId = String(req.user.id || req.user._id);
    const isAdminUser = req.user.role === "admin";

    const order = await Order.findById(targetOrderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    // Verify seller actually has items in this order
    if (!isAdminUser) {
      const hasSellerItems = order.items.some(
        (item) => item.seller && String(item.seller) === userId
      );
      if (!hasSellerItems) {
        return res
          .status(403)
          .json({ message: "Not authorized to update this order" });
      }
    }

    // SPECIAL HANDLING FOR CANCELLATION
    if (type === "cancelled") {
      if (!isAdminUser) {
        return res
          .status(403)
          .json({ message: "Only admins can cancel an entire order" });
      }

      if (order.paymentStatus !== "cancelled") {
        for (const item of order.items) {
          if (item.itemStatus !== "cancelled" && item.productId) {
            await Product.findByIdAndUpdate(item.productId, {
              $inc: { quantity: Math.abs(Number(item.purchasedQty || 1)) },
            });
          }
        }
      }

      order.paymentStatus = "cancelled";
      order.items.forEach((item) => {
        item.itemStatus = "cancelled";
      });
      order.orderStatus = [
        { type: "ordered", isCompleted: true, date: order.createdAt },
        { type: "cancelled", isCompleted: true, date: new Date() },
      ];

      const updatedOrder = await order.save();
      return res
        .status(200)
        .json({ message: "Order cancelled by admin", order: updatedOrder });
    }

    // Update itemStatus for either all items (admin) or this seller's items (seller)
    order.items.forEach((item) => {
      if (isAdminUser || (item.seller && String(item.seller) === userId)) {
        item.itemStatus = type;
      }
    });

    // Advance orderStatus steps sequentially once all active items reach `type`
    const targetRank = STAGE_RANK[type] || 1;
    const allItemsReachedStage = order.items.every(
      (item) =>
        item.itemStatus === "cancelled" ||
        (STAGE_RANK[item.itemStatus] || 1) >= targetRank
    );

    if (allItemsReachedStage) {
      order.orderStatus.forEach((step) => {
        const stepRank = STAGE_RANK[step.type] || 1;
        if (stepRank <= targetRank && !step.isCompleted) {
          step.isCompleted = true;
          step.date = new Date();
        }
      });
    }

    const updatedOrder = await order.save();
    return res
      .status(200)
      .json({ message: "Status updated", order: updatedOrder });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

exports.cancelOrder = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: "Order ID is required" });
    }

    const order = await Order.findOne({ _id: orderId, user: userId });

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    if (order.paymentStatus === "cancelled") {
      return res.status(400).json({ error: "Order is already cancelled." });
    }

    const isShipped = order.orderStatus.find(
      (status) =>
        (status.type === "shipped" || status.type === "delivered") &&
        status.isCompleted === true
    );

    if (isShipped) {
      return res.status(400).json({
        error: "Cannot cancel order. It has already been shipped or delivered.",
      });
    }

    // Restock active items before marking cancelled
    for (const item of order.items) {
      if (item.itemStatus !== "cancelled" && item.productId) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { quantity: Math.abs(Number(item.purchasedQty || 1)) },
        });
      }
    }

    order.paymentStatus = "cancelled";
    order.items.forEach((item) => {
      item.itemStatus = "cancelled";
    });
    order.orderStatus = [
      { type: "ordered", isCompleted: true, date: order.createdAt },
      { type: "cancelled", isCompleted: true, date: new Date() },
    ];

    await order.save();

    return res
      .status(200)
      .json({ message: "Order cancelled successfully", order });
  } catch (error) {
    console.log("Cancel Order Error:", error);
    return res.status(400).json({ error: error.message });
  }
};

exports.getOrderDetails = async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({ error: "Order ID is required" });
    }

    const order = await Order.findById(orderId)
      .populate("items.productId", "name image images")
      .populate("items.seller", "name sellerProfile.storeName")
      .populate("addressId")
      .populate("user", "name email");

    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    return res.status(200).json({ order });
  } catch (error) {
    console.log("Get Order Details Error:", error);
    return res.status(400).json({ error: error.message });
  }
};