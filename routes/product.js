const express = require("express");
const {
  createProduct,
  searchProduct,
  allProducts,
  getMyProducts,
  getSellerStorefront,
  getProductById,
  deleteProduct,
  updateProduct,
  deleteAllProducts,
} = require("../controllers/product");
const { auth, isSellerOrAdmin, isAdmin } = require("../middleware");
const multer = require("multer");
const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    // Replace spaces with hyphens to avoid URL issues
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "-"));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// --- PUBLIC STOREFRONT ROUTES ---
router.get("/all", allProducts);
router.get("/search/:key", searchProduct);
router.get("/store/:sellerId", getSellerStorefront);
router.get("/getById/:id", getProductById);

// --- SELLER & ADMIN PROTECTED ROUTES ---
router.get("/my-products", auth, isSellerOrAdmin, getMyProducts);
router.post("/add", auth, isSellerOrAdmin, upload.array("images"), createProduct);
router.patch(
  "/update/:id",
  auth,
  isSellerOrAdmin,
  upload.any(), // Accepts both "images" and "productPicture"
  updateProduct
);
router.delete("/delete/:id", auth, isSellerOrAdmin, deleteProduct);

// --- ADMIN-ONLY DANGER ZONE ---
router.delete("/deleteAll", auth, isAdmin, deleteAllProducts);

module.exports = router;