const fs = require("fs");
const path = require("path");
const axios = require("axios");
const FormData = require("form-data");
const { env } = require("../config/env");
const ApiError = require("../utils/ApiError");

/**
 * OCR microservice client (FastAPI + PaddleOCR).
 * ALL OCR communication is isolated in this module — nothing else in the
 * backend knows how the OCR service works or what it is built with.
 */

const ocrClient = axios.create({
  baseURL: env.ocrServiceUrl,
  timeout: env.ocrTimeoutMs,
});

/**
 * GET /api/v1/health — check whether the OCR service is reachable.
 */
async function checkOcrHealth() {
  try {
    const { data } = await ocrClient.get("/api/v1/health");
    return { reachable: true, data };
  } catch (error) {
    return { reachable: false, error: error.message };
  }
}

/**
 * POST /api/v1/upload — send a stored image file to the OCR service.
 *
 * @param {string} filePath absolute path of the locally saved image
 * @param {string} originalName original filename (used for the multipart field)
 * @returns {Promise<{rawText: string, cleanText: string, averageConfidence: number, lines: Array, processingTime: number}>}
 */
async function extractTextFromImage(filePath, originalName) {
  const formData = new FormData();
  formData.append("file", fs.createReadStream(filePath), {
    filename: originalName || path.basename(filePath),
  });

  let response;
  try {
    response = await ocrClient.post("/api/v1/upload", formData, {
      headers: formData.getHeaders(),
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });
  } catch (error) {
    if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
      throw ApiError.serviceUnavailable(
        "OCR service is unreachable. Make sure the FastAPI OCR microservice is running."
      );
    }
    if (error.code === "ECONNABORTED") {
      throw ApiError.serviceUnavailable("OCR service timed out while processing the image.");
    }
    const status = error.response?.status || 502;
    const message =
      error.response?.data?.error || error.response?.data?.message || "OCR service returned an error.";
    throw new ApiError(status >= 500 ? 502 : status, message);
  }

  const body = response.data;

  if (!body?.success || !body?.data?.ocr) {
    throw new ApiError(502, body?.message || "OCR service returned an invalid response.");
  }

  const { ocr, processing_time: processingTime } = body.data;

  return {
    rawText: ocr.raw_text || "",
    cleanText: ocr.clean_text || "",
    averageConfidence:
      typeof ocr.average_confidence === "number"
        ? ocr.average_confidence
        : 0,
    lines: Array.isArray(ocr.lines) ? ocr.lines : [],
    processingTime: processingTime ?? null,

    parsedLabel: body.data.parsed_label || null,
    mlFeatures: body.data.ml_features || null,
    analysis: body.data.analysis || null,
    prediction: body.data.prediction || null,
  };
}

module.exports = { checkOcrHealth, extractTextFromImage };
