import express from "express";
import logger from "../config/logger.js";

const router = express.Router();

// basic health check endpoint
router.get("/health", (req, res) => {
  logger.info("health check requested", { correlationId: req.correlationId });
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// get contract status - keeping original logic
router.get("/status", (req, res) => {
  logger.info("status requested", { correlationId: req.correlationId });
  // TODO: move contracts logic here from index.js
  res.json({ message: "status endpoint" });
});

// test endpoint for logging
router.post("/test", (req, res) => {
  logger.info("test endpoint called", { 
    body: req.body, 
    correlationId: req.correlationId 
  });
  res.json({ message: "test successful", correlationId: req.correlationId });
});

export default router;