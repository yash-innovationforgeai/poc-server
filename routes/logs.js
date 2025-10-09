import express from "express";
import logger from "../config/logger.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from 'url';

const router = express.Router();

// get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * POST /logs/test - Generate test logs of different levels
 */
router.post('/test', (req, res) => {
  const { level, message, count = 1 } = req.body;

  logger.logRequest(req, `Generating ${count} test logs at ${level} level`);

  for (let i = 0; i < count; i++) {
    const testMessage = message || `Test ${level} log #${i + 1}`;

    switch (level) {
      case 'info':
        logger.info(testMessage, {
          correlationId: req.correlationId,
          testData: { iteration: i + 1, timestamp: new Date() }
        });
        break;

      case 'warn':
        logger.warn(testMessage, {
          correlationId: req.correlationId,
          warning: 'This is a test warning',
          testData: { iteration: i + 1 }
        });
        break;

      case 'error':
        logger.error(testMessage, {
          correlationId: req.correlationId,
          error: 'This is a test error',
          stack: new Error().stack,
          testData: { iteration: i + 1 }
        });
        break;

      default:
        logger.info(`Unknown log level: ${level}`, {
          correlationId: req.correlationId
        });
    }
  }

  res.json({
    success: true,
    message: `Generated ${count} ${level} logs`,
    correlationId: req.correlationId
  });
});

/**
 * GET /logs/stats - Get logging statistics
 */
router.get('/stats', (req, res) => {
  try {
    const logDir = path.join(__dirname, '../logs');
    const stats = {};

    // get file sizes
    const files = ['combined.log', 'error.log', 'application.log'];

    files.forEach(file => {
      const filePath = path.join(logDir, file);
      if (fs.existsSync(filePath)) {
        const stat = fs.statSync(filePath);
        stats[file] = {
          size: `${(stat.size / 1024 / 1024).toFixed(2)} MB`,
          modified: stat.mtime
        };
      } else {
        stats[file] = { size: '0 MB', modified: null };
      }
    });

    logger.logRequest(req, 'Log statistics requested');

    res.json({
      success: true,
      data: stats,
      correlationId: req.correlationId
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({ error: 'Failed to get log stats' });
  }
});

// get logs from file - basic version (keeping original feature)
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

// test different log levels (keeping original feature) 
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