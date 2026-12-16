const Product = require("../models/product");
const User = require("../models/user");
const { uploadFile } = require("../util/cloudinary");

exports.createProduct = async (req, res) => {
  try {
    const { name, description, price, category, quantity } = req.body;
    const sellerId = req.user.id || req.user._id;

    if (!name || !price || !description || !category) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    let images = [];
    let mainImage = "";

    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) => uploadFile(file.path));
      const uploadResults = await Promise.all(uploadPromises);

      images = uploadResults
        .filter((result) => result !== undefined)
        .map((result) => ({
          img: result.uri,
          public_id: result.public_id,
        }));

      if (images.length > 0) {
        mainImage = images[0].img;
      }
    }

    const newProduct = new Product({
      seller: sellerId,
      name,
      description,
      price,
      category,
      quantity,
      image: mainImage,
      images,
    });

    await newProduct.save();

    const populatedProduct = await Product.findById(newProduct._id).populate(
      "seller",
      "name sellerProfile.storeName"
    );

    return res.status(201).json({
      message: "Product created successfully",
      newProduct: populatedProduct,
    });
  } catch (e) {
    console.log("Error while creating product", e);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.allProducts = async (req, res) => {
  try {
    const products = await Product.find({})
      .populate("seller", "name sellerProfile.storeName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (e) {
    console.log("Error fetching products:", e);
    return res.status(500).json({ message: "Error in getting all products" });
  }
};

// Fetch products belonging to the logged-in seller (for Seller Dashboard)
exports.getMyProducts = async (req, res) => {
  try {
    const sellerId = req.user.id || req.user._id;
    const products = await Product.find({ seller: sellerId })
      .populate("seller", "name sellerProfile.storeName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (e) {
    console.log("Error fetching seller products:", e);
    return res.status(500).json({ message: "Error fetching your products" });
  }
};

// Public vendor storefront: seller info + all their products
exports.getSellerStorefront = async (req, res) => {
  try {
    const { sellerId } = req.params;
    const seller = await User.findById(sellerId).select(
      "name role sellerProfile createdAt"
    );

    if (!seller || (seller.role !== "seller" && seller.role !== "admin")) {
      return res.status(404).json({ message: "Storefront not found" });
    }

    const products = await Product.find({ seller: sellerId })
      .populate("seller", "name sellerProfile.storeName")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      seller,
      count: products.length,
      products,
    });
  } catch (e) {
    console.log("Error fetching storefront:", e);
    return res.status(500).json({ message: "Error loading store" });
  }
};

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id).populate(
      "seller",
      "name sellerProfile.storeName sellerProfile.storeDescription"
    );
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.status(200).json({ message: "Product found", product });
  } catch (e) {
    return res.status(500).json({ message: "Error in getting product by id" });
  }
};

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...(req.body || {}) };

    // Prevent anyone from reassigning product ownership via request body
    delete updates.seller;

    const existingProduct = await Product.findById(id);
    if (!existingProduct) {
      return res.status(404).json({ message: "Product not found" });
    }

    // Ownership check: seller can only update their own product; admin can update any
    const userId = String(req.user.id || req.user._id);
    const isOwner =
      existingProduct.seller && String(existingProduct.seller) === userId;

    if (req.user.role !== "admin" && !isOwner) {
      return res
        .status(403)
        .json({ message: "You are not authorized to edit this product" });
    }

    // 1. Handle New Image Uploads
    let newImages = [];
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) => uploadFile(file.path));
      const uploadResults = await Promise.all(uploadPromises);

      newImages = uploadResults
        .filter((result) => result !== undefined)
        .map((result) => ({
          img: result.uri,
          public_id: result.public_id,
        }));
    }

    if (Object.keys(updates).length === 0 && newImages.length === 0) {
      return res
        .status(400)
        .json({ message: "No update fields or files provided" });
    }

    const query = { $set: updates };

    if (newImages.length > 0) {
      query.$push = { images: { $each: newImages } };
      if (!existingProduct.image && !updates.image) {
        query.$set.image = newImages[0].img;
      }
    }

    const updatedProduct = await Product.findByIdAndUpdate(id, query, {
      new: true,
      runValidators: true,
    }).populate("seller", "name sellerProfile.storeName");

    return res.status(200).json({
      message: "Product updated successfully",
      product: updatedProduct,
    });
  } catch (e) {
    console.error("Error updating product:", e);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const userId = String(req.user.id || req.user._id);
    const isOwner = product.seller && String(product.seller) === userId;

    if (req.user.role !== "admin" && !isOwner) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this product" });
    }

    await Product.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Product deleted successfully",
      deleteProduct: product,
    });
  } catch (e) {
    console.error("Error deleting product:", e);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.deleteAllProducts = async (req, res) => {
  try {
    await Product.deleteMany({});
    return res.status(200).json({
      message: "All products have been deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Error deleting products",
      error: error.message,
    });
  }
};

exports.searchProduct = async (req, res) => {
  try {
    const { key } = req.params;

    const results = await Product.find({
      $or: [
        { name: { $regex: key, $options: "i" } },
        { description: { $regex: key, $options: "i" } },
        { category: { $regex: key, $options: "i" } },
      ],
    }).populate("seller", "name sellerProfile.storeName");

    results.sort((a, b) => {
      const lowerKey = key.toLowerCase();
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();

      const startsA = nameA.startsWith(lowerKey);
      const startsB = nameB.startsWith(lowerKey);

      if (startsA && !startsB) return -1;
      if (!startsA && startsB) return 1;
      return 0;
    });

    return res.status(200).json(results);
  } catch (error) {
    console.log("Search Error:", error);
    return res.status(500).json({ message: "Search failed" });
  }
};