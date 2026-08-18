const jwt = require("jsonwebtoken");
const { env } = require("../config/env");

/**
 * Sign a JWT containing the user's id.
 */
function generateToken(userId) {
  return jwt.sign({ id: userId }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * Verify a JWT and return its decoded payload.
 * Throws jsonwebtoken errors (TokenExpiredError, JsonWebTokenError) on failure.
 */
function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = { generateToken, verifyToken };
