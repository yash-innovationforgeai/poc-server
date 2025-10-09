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

// test error handling - for testing error middleware
router.get("/test-error", (req, res, next) => {
  // simulate an error to test error logging
  const error = new Error("This is a test error for logging");
  error.status = 400;
  next(error);
});

export default router;