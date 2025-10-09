import { v4 as uuidv4 } from "uuid";

/**
 * Middleware to add correlation ID to every request
 * This helps track a single request through the entire system
 */
const correlationIdMiddleware = (req, res, next) => {
  // check if correlation ID exists in headers (from frontend or load balancer)
  const existingCorrelationId = req.headers['x-correlation-id'] ||
                                req.headers['x-request-id'];

  // generate new ID if none exists
  req.correlationId = existingCorrelationId || uuidv4();

  // add to response headers so frontend can track it too
  res.setHeader('X-Correlation-ID', req.correlationId);

  // store in response locals for template access
  res.locals.correlationId = req.correlationId;

  next();
};

export default correlationIdMiddleware;