import express from "express";
import cors from "cors";
import correlationIdMiddleware from "./middleware/correlationId.js";
import { requestLoggingMiddleware, errorLoggingMiddleware } from "./middleware/logging.js";
import apiRoutes from "./routes/api.js";
import logRoutes from "./routes/logs.js";

// create express app
const app = express();

// basic middleware
app.use(cors());
app.use(express.json());

// add correlation id to every request
app.use(correlationIdMiddleware);

// log all requests with enhanced timing
app.use(requestLoggingMiddleware);

// route handlers
app.use("/api", apiRoutes);
app.use("/logs", logRoutes);

// error logging middleware - must be last
app.use(errorLoggingMiddleware);

export default app;