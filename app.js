import express from "express";
import cors from "cors";
import correlationIdMiddleware from "./middleware/correlationId.js";
import requestLogger from "./middleware/logging.js";
import apiRoutes from "./routes/api.js";
import logRoutes from "./routes/logs.js";

// create express app
const app = express();

// basic middleware
app.use(cors());
app.use(express.json());

// add correlation id to every request
app.use(correlationIdMiddleware);

// log all requests
app.use(requestLogger);

// route handlers
app.use("/api", apiRoutes);
app.use("/logs", logRoutes);

export default app;