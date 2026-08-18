const express = require("express");
const cors = require("cors");

const { env, validateEnv } = require("./config/env");
const connectDB = require("./config/db");
const apiRoutes = require("./routes");
const { UPLOADS_DIR } = require("./middleware/upload");
const { notFound, errorHandler } = require("./middleware/errorHandler");

// Fail fast if required env vars are missing
validateEnv();

const app = express();

// ---------- Global middleware ----------
const corsOptions =
  env.corsOrigin === "*"
    ? { origin: true }
    : { origin: env.corsOrigin.split(",").map((o) => o.trim()) };
app.use(cors(corsOptions));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve uploaded images statically: GET /uploads/<filename>
app.use("/uploads", express.static(UPLOADS_DIR));

// ---------- Routes ----------
app.use("/api/v1", apiRoutes);

// ---------- Error handling ----------
app.use(notFound);
app.use(errorHandler);

// ---------- Boot ----------
async function start() {
  const server = app.listen(env.port, () => {
    console.log(`Backend running in ${env.nodeEnv} mode on port ${env.port}`);
    console.log(`OCR service target: ${env.ocrServiceUrl}`);
  });

  connectDB().catch((err) => {
    console.warn("MongoDB connection background error:", err.message);
  });

  // Graceful shutdown
  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start();

module.exports = app;
