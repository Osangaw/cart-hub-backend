const express = require("express");
const {
  addOrder,
  getOrders,
  getSellerOrders,
  allOrders,
  updateOrderStatus,
  cancelOrder,
  getOrderDetails,
} = require("../controllers/order");
const { auth, isAdmin, isSellerOrAdmin } = require("../middleware");
const router = express.Router();

router.post("/add", auth, addOrder);
router.get("/get", auth, getOrders);
router.post("/cancel", auth, cancelOrder);
router.post("/get-order-details", auth, getOrderDetails);

router.get("/seller-orders", auth, isSellerOrAdmin, getSellerOrders);
router.patch("/updateStatus/:id", auth, isSellerOrAdmin, updateOrderStatus);

router.get("/all", auth, isAdmin, allOrders);

module.exports = router;