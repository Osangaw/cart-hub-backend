const User = require("../models/user");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Token = require("../models/token");
const sendEmail = require("../util/mailService");
const Product = require("../models/product");
const Order = require("../models/order")


const generateToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

function randomNumber() {
  return Math.floor(100000 + Math.random() * 900000);
}

exports.signUp = async (req, res) => {
  try {
    const {
      name,
      email,
      phoneNumber,
      password,
      role,
      storeName,
      storeDescription,
    } = req.body;

    if (!name || !email || !phoneNumber || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Security: Only allow 'user' or 'seller' during self-registration (never 'admin')
    const assignedRole = role === "seller" ? "seller" : "user";

    if (assignedRole === "seller" && !storeName?.trim()) {
      return res
        .status(400)
        .json({ message: "Store name is required for seller accounts" });
    }

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase().trim() }, { phoneNumber: String(phoneNumber).trim() }],
    });

    if (existingUser) {
      return res
        .status(400)
        .json({ message: "An account with this email or phone number already exists" });
    }

    if (assignedRole === "seller") {
      const existingStore = await User.findOne({
        "sellerProfile.storeName": new RegExp(`^${storeName.trim()}$`, "i"),
      });
      if (existingStore) {
        return res
          .status(400)
          .json({ message: "That store name is already taken. Please choose another." });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const encryptedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phoneNumber: String(phoneNumber).trim(),
      password: encryptedPassword,
      role: assignedRole,
      sellerProfile:
        assignedRole === "seller"
          ? {
              storeName: storeName.trim(),
              storeDescription: storeDescription?.trim() || "",
              isApproved: true,
            }
          : undefined,
    });

    await newUser.save();

    return res.status(201).json({
      message:
        assignedRole === "seller"
          ? "Seller account registered successfully"
          : "User registered successfully",
    });
  } catch (e) {
    console.log("Error while signing up", e);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.signIn = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email?.toLowerCase().trim() });
    if (!user) {
      return res
        .status(400)
        .json({ message: `User with ${email} does not exist` });
    }

    const result = await bcrypt.compare(password, user.password);
    if (!result) {
      return res.status(400).json({ message: "Invalid Password" });
    }

    const token = generateToken(user);

    // Strip password hash before sending user object to Redux/localStorage
    const safeUser = user.toObject();
    delete safeUser.password;

    return res.status(200).json({
      message: "User signed in successfully",
      user: safeUser,
      token,
    });
  } catch (err) {
    console.log("Unable to sign in", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

// Upgrade an existing Buyer ('user') account into a Vendor ('seller')
exports.becomeSeller = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const { storeName, storeDescription } = req.body;

    if (!storeName || !storeName.trim()) {
      return res.status(400).json({ message: "Store name is required" });
    }

    const storeTaken = await User.findOne({
      _id: { $ne: userId },
      "sellerProfile.storeName": new RegExp(`^${storeName.trim()}$`, "i"),
    });
    if (storeTaken) {
      return res
        .status(400)
        .json({ message: "That store name is already in use" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        role: "seller",
        sellerProfile: {
          storeName: storeName.trim(),
          storeDescription: storeDescription?.trim() || "",
          isApproved: true,
        },
      },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const token = generateToken(updatedUser);

    return res.status(200).json({
      message: "Your store is now active!",
      user: updatedUser,
      token,
    });
  } catch (err) {
    console.log("Become Seller Error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

exports.verifyEmail = async (req, res) => {
  const { email, verifyToken } = req.body;
  try {
    const tokenDoc = await Token.findOne({ email });
    if (!tokenDoc) {
      return res
        .status(400)
        .json({ message: `User with ${email} does not exist` });
    }

    if (tokenDoc.token === verifyToken) {
      const user = await User.findOne({ email });
      user.isVerified = true;
      await Token.findOneAndDelete({ email });
      await user.save();
      return res.status(200).json({ message: "Email verified successfully" });
    } else {
      return res.status(400).json({ message: "Email verification failed" });
    }
  } catch (err) {
    console.log("Error in email verification", err);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ message: "User with this email does not exist" });
    }

    const otp = randomNumber();
    await Token.deleteMany({ email });
    const newToken = new Token({ email, token: otp });
    await newToken.save();

    await sendEmail(email, otp, "Password Reset Request");

    return res.status(200).json({ message: "OTP sent successfully" });
  } catch (error) {
    console.log("Forgot Password Error:", error);
    return res
      .status(500)
      .json({ message: "Something went wrong, please try again." });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const validToken = await Token.findOne({ email });
    if (!validToken || validToken.token !== otp.toString()) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    const salt = await bcrypt.genSalt(10);
    const encryptedPassword = await bcrypt.hash(newPassword, salt);

    const user = await User.findOneAndUpdate(
      { email },
      { password: encryptedPassword }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    await Token.findOneAndDelete({ email });

    return res.status(200).json({ message: "Password Changed Successfully" });
  } catch (error) {
    console.log("Reset Password Error:", error);
    return res
      .status(500)
      .json({ message: "Something went wrong, please try again." });
  }
};

exports.getAllSellers = async (req, res) => {
  try {
    const sellers = await User.find({ role: "seller" })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    const sellerIds = sellers.map((s) => s._id);

    // Aggregate product counts per seller
    const productCounts = await Product.aggregate([
      { $match: { seller: {$in: sellerIds } } },
      { $group: { _id: "$seller", count: { $sum: 1 } } },
    ]);
    const productMap = Object.fromEntries(
      productCounts.map((p) => [String(p._id), p.count])
    );

    // Aggregate order counts & revenue per seller
    const orderStats = await Order.aggregate([
      { $unwind: "$items" },
      { $match: { "items.seller": { $in: sellerIds } } },
      {
        $group: {
          _id: "$items.seller",
          orders: { $addToSet: "$_id" },
          revenue: {
            $sum: {$cond: [
                { $ne: ["$items.itemStatus", "cancelled"] },
                { $multiply: ["$items.payablePrice", "$items.purchasedQty"] },
                0,
              ],
            },
          },
        },
      },
    ]);
    const orderMap = Object.fromEntries(
      orderStats.map((o) => [
        String(o._id),
        { orderCount: o.orders.length, revenue: o.revenue },
      ])
    );

    const enrichedSellers = sellers.map((seller) => {
      const id = String(seller._id);
      return {
        ...seller,
        productCount: productMap[id] || 0,
        orderCount: orderMap[id]?.orderCount || 0,
        totalRevenue: orderMap[id]?.revenue || 0,
      };
    });

    return res.status(200).json({ sellers: enrichedSellers });
  } catch (err) {
    console.log("Get All Sellers Error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};