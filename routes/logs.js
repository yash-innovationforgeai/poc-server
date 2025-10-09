import express from "express";
import logger from "../config/logger.js";
import fs from "fs";
import path from "path";

const router = express.Router();

// get logs from file - basic version
router.get("/", (req, res) => {
  try {
    const logFile = path.join("logs", "app.log");
    if (fs.existsSync(logFile)) {
      const logs = fs.readFileSync(logFile, "utf8").split("\n").filter(line => line.trim());
      res.json({ logs: logs.slice(-50) }); // last 50 lines
    } else {
      res.json({ logs: [], message: "no log file found" });
    }
  } catch (error) {
    logger.error("error reading logs", { error: error.message, correlationId: req.correlationId });
    res.status(500).json({ error: "failed to read logs" });
  }
});

// test different log levels
router.post("/test/:level", (req, res) => {
  const level = req.params.level;
  const message = req.body.message || "test log message";
  
  // log at requested level
  if (logger[level]) {
    logger[level](message, { 
      testLog: true, 
      correlationId: req.correlationId 
    });
    res.json({ success: true, level, message });
  } else {
    res.status(400).json({ error: "invalid log level" });
  }
});

export default router;