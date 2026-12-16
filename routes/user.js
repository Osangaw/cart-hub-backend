const express = require("express");
const {
  signUp,
  signIn,
  becomeSeller,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getAllSellers,
} = require("../controllers/user");
const { auth, isAdmin } = require("../middleware");
const router = express.Router();

router.post("/signup", signUp);
router.post("/signin", signIn);
router.post("/become-seller", auth, becomeSeller);
router.post("/verifyEmail", verifyEmail);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/sellers", auth, isAdmin, getAllSellers);

module.exports = router;