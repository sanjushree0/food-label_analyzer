const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { generateToken } = require("../utils/jwt");
const { isDbConnected } = require("../config/db");
const bcrypt = require("bcryptjs");

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;

// In-memory user repository fallback when MongoDB is not connected
const memoryUsers = new Map();

async function findMemoryUserByEmail(email) {
  const normEmail = email.toLowerCase().trim();
  for (const user of memoryUsers.values()) {
    if (user.email === normEmail) return user;
  }
  return null;
}

async function findMemoryUserById(id) {
  return memoryUsers.get(id) || null;
}

/**
 * POST /api/v1/auth/register
 * Body: { name, email, password }
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  // Input validation
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    throw ApiError.badRequest("Name is required (minimum 2 characters).");
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    throw ApiError.badRequest("A valid email is required.");
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    throw ApiError.badRequest("Password is required (minimum 6 characters).");
  }

  const cleanEmail = email.toLowerCase().trim();
  const cleanName = name.trim();

  if (isDbConnected()) {
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      throw ApiError.conflict("An account with this email already exists.");
    }

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password,
    });

    const token = generateToken(user._id);

    return sendSuccess(res, {
      statusCode: 201,
      message: "Registration successful.",
      data: {
        token,
        user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt },
      },
    });
  } else {
    const existing = await findMemoryUserByEmail(cleanEmail);
    if (existing) {
      throw ApiError.conflict("An account with this email already exists.");
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const id = "mem_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
    const createdAt = new Date().toISOString();

    const memUser = {
      id,
      _id: id,
      name: cleanName,
      email: cleanEmail,
      password: hashedPassword,
      createdAt,
    };

    memoryUsers.set(id, memUser);

    const token = generateToken(id);

    return sendSuccess(res, {
      statusCode: 201,
      message: "Registration successful.",
      data: {
        token,
        user: { id, name: cleanName, email: cleanEmail, createdAt },
      },
    });
  }
});

/**
 * POST /api/v1/auth/login
 * Body: { email, password }
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !EMAIL_REGEX.test(email)) {
    throw ApiError.badRequest("A valid email is required.");
  }
  if (!password) {
    throw ApiError.badRequest("Password is required.");
  }

  const cleanEmail = email.toLowerCase().trim();

  if (isDbConnected()) {
    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      throw ApiError.unauthorized("Invalid email or password.");
    }

    const token = generateToken(user._id);

    return sendSuccess(res, {
      statusCode: 200,
      message: "Login successful.",
      data: {
        token,
        user: { id: user._id, name: user.name, email: user.email, createdAt: user.createdAt },
      },
    });
  } else {
    const memUser = await findMemoryUserByEmail(cleanEmail);
    const match = memUser ? await bcrypt.compare(password, memUser.password) : false;

    if (!memUser || !match) {
      throw ApiError.unauthorized("Invalid email or password.");
    }

    const token = generateToken(memUser.id);

    return sendSuccess(res, {
      statusCode: 200,
      message: "Login successful.",
      data: {
        token,
        user: { id: memUser.id, name: memUser.name, email: memUser.email, createdAt: memUser.createdAt },
      },
    });
  }
});

/**
 * GET /api/v1/auth/me (protected)
 * Returns the currently authenticated user.
 */
const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: "Current user fetched.",
    data: { user: req.user },
  });
});

module.exports = { register, login, getMe, findMemoryUserById };

