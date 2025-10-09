import express from "express";
import cors from "cors";
import correlationIdMiddleware from "./middleware/correlationId.js";
import { requestLoggingMiddleware, errorLoggingMiddleware } from "./middleware/logging.js";
import logger from "./config/logger.js";

// import routes
import apiRoutes from "./routes/api.js";
import logRoutes from "./routes/logs.js";

const app = express();

// middleware setup (ORDER MATTERS!)
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS setup
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  exposedHeaders: ['X-Correlation-ID']
}));

// add correlation ID to every request (BEFORE logging)
app.use(correlationIdMiddleware);

// log all requests (AFTER correlation ID)
app.use(requestLoggingMiddleware);

// main health check endpoint (before other routes)
app.get('/health-check', (req, res) => {
  logger.logRequest(req, 'Main health check requested');
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    correlationId: req.correlationId
  });
});

// API routes
app.use('/api', apiRoutes);
app.use('/logs', logRoutes);

// 404 handler
app.use((req, res) => {
  logger.logRequest(req, `Route not found: ${req.originalUrl}`, 'warn');
  res.status(404).json({
    error: 'Route not found',
    correlationId: req.correlationId
  });
});

// error handling middleware (MUST BE LAST)
app.use(errorLoggingMiddleware);

export default app;