const express = require("express");
const authRoutes = require("./authRoutes");
const scanRoutes = require("./scanRoutes");

const router = express.Router();

// API health check for the Node backend itself
router.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend is running.",
    data: { uptime: process.uptime(), timestamp: new Date().toISOString() },
  });
});

router.use("/auth", authRoutes);
router.use("/scan", scanRoutes);

module.exports = router;
