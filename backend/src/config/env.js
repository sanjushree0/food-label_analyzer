const dotenv = require("dotenv");

dotenv.config();

/**
 * Centralized, validated environment configuration.
 * Every other module reads env values from here — never from process.env directly.
 */
const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  baseUrl: process.env.BASE_URL || `http://localhost:${process.env.PORT || 5000}`,
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/food_label_reader",
  jwtSecret: process.env.JWT_SECRET || "nutriscan_secret_jwt_key_2026",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  ocrServiceUrl: process.env.OCR_SERVICE_URL || "http://localhost:8000",
  ocrTimeoutMs: Number(process.env.OCR_TIMEOUT_MS) || 60000,
  corsOrigin: process.env.CORS_ORIGIN || "*",
};

/**
 * Check environment configuration and log warnings if using defaults.
 */
function validateEnv() {
  if (!process.env.MONGODB_URI) {
    console.log("ℹ️ MONGODB_URI not in process.env, using default local URI.");
  }
  if (!process.env.JWT_SECRET) {
    console.log("ℹ️ JWT_SECRET not in process.env, using default secret key.");
  }
}

module.exports = { env, validateEnv };

