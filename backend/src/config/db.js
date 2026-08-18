const mongoose = require("mongoose");
const { env } = require("./env");

let isConnected = false;

/**
 * Connects to MongoDB using Mongoose.
 * Falls back gracefully to memory store if MongoDB service is unavailable.
 */
async function connectDB() {
  try {
    mongoose.set("strictQuery", true);

    console.log("Connecting to MongoDB URI:", env.mongodbUri);
    const conn = await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 3000,
    });

    isConnected = true;
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    isConnected = false;
    console.warn(`⚠️ MongoDB connection failed (${error.message}). Auth & scan will run with memory fallback.`);
  }

  mongoose.connection.on("connected", () => {
    isConnected = true;
    console.log("✅ MongoDB connected event");
  });

  mongoose.connection.on("disconnected", () => {
    isConnected = false;
    console.warn("❌ MongoDB disconnected event");
  });

  mongoose.connection.on("reconnected", () => {
    isConnected = true;
    console.log("🔄 MongoDB reconnected");
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB error:", err.message);
  });
}

function isDbConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}

module.exports = connectDB;
module.exports.isDbConnected = isDbConnected;

