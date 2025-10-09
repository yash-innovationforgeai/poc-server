import express from "express";
import logger from "../config/logger.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const router = express.Router();

// get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// get logs from file - basic version
router.get("/", (req, res) => {
  try {
    const logFile = path.join(__dirname, "../logs", "combined.log");
    if (fs.existsSync(logFile)) {
      const logs = fs.readFileSync(logFile, "utf8").split("\n").filter(line => line.trim());
      res.json({ logs: logs.slice(-50) }); // last 50 lines
    } else {
      res.json({ logs: [], message: "no log file found" });
    }
  } catch (error) {
    logger.logError(error, req, { action: "reading_logs" });
    res.status(500).json({ error: "failed to read logs" });
  }
});

// test different log levels
router.post("/test/:level", (req, res) => {
  const level = req.params.level;
  const message = req.body.message || "test log message";
  
  // log at requested level using business event helper
  if (logger[level]) {
    logger.logBusinessEvent(`test_log_${level}`, { message, testLog: true }, req);
    res.json({ success: true, level, message });
  } else {
    res.status(400).json({ error: "invalid log level" });
  }
});

export default router;