const mongoose = require("mongoose");

const scanHistorySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "userId is required"],
      index: true,
    },
    imageURL: {
      type: String,
      required: [true, "imageURL is required"],
      trim: true,
    },
    extractedText: {
      type: String,
      default: "",
    },
    averageConfidence: {
      type: Number,
      min: 0,
      max: 1,
      default: 0,
    },
    scannedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    versionKey: false,
  }
);

// Fast "my recent scans" queries
scanHistorySchema.index({ userId: 1, scannedAt: -1 });

module.exports = mongoose.model("ScanHistory", scanHistorySchema);
