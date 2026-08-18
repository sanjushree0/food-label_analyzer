const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../utils/jwt");
const User = require("../models/User");
const { isDbConnected } = require("../config/db");
const { findMemoryUserById } = require("../controllers/authController");

/**
 * Protect routes: requires a valid "Authorization: Bearer <token>" header.
 * Attaches the authenticated user document to req.user.
 */
const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw ApiError.unauthorized("Authentication required. Provide a Bearer token.");
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Token expired. Please login again.");
    }
    throw ApiError.unauthorized("Invalid token.");
  }

  if (isDbConnected()) {
    const user = await User.findById(decoded.id);
    if (!user) {
      throw ApiError.unauthorized("User belonging to this token no longer exists.");
    }
    req.user = { id: user._id, _id: user._id, name: user.name, email: user.email, createdAt: user.createdAt };
  } else {
    const memUser = await findMemoryUserById(decoded.id);
    if (!memUser) {
      req.user = { id: decoded.id, _id: decoded.id, name: "User", email: "user@example.com" };
    } else {
      req.user = { id: memUser.id, _id: memUser.id, name: memUser.name, email: memUser.email, createdAt: memUser.createdAt };
    }
  }

  next();
});

module.exports = { protect };

