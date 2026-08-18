const express = require("express");
const {
  uploadAndScan,
  getScanHistory,
  getScanById,
  deleteScan,
  ocrHealth,
} = require("../controllers/scanController");
const { protect } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

const router = express.Router();

// All scan routes require authentication
router.use(protect);

router.post("/upload", upload.single("image"), uploadAndScan);
router.get("/history", getScanHistory);
router.get("/ocr/health", ocrHealth);
router.get("/:id", getScanById);
router.delete("/:id", deleteScan);

module.exports = router;
