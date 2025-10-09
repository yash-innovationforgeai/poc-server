import express from "express";
import logger from "../config/logger.js";

const router = express.Router();

// basic health check endpoint
router.get("/health", (req, res) => {
  logger.logRequest(req, "health check requested");
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// get contract status - keeping original logic
router.get("/status", (req, res) => {
  logger.logRequest(req, "status requested");
  // TODO: move contracts logic here from index.js
  res.json({ message: "status endpoint" });
});

// test endpoint for logging
router.post("/test", (req, res) => {
  logger.logBusinessEvent("api_test_called", req.body, req);
  res.json({ message: "test successful", correlationId: req.correlationId });
});

export default router;