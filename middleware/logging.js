import logger from "../config/logger.js";

/**
 * Middleware to log all HTTP requests with timing and response info
 */
const requestLoggingMiddleware = (req, res, next) => {
  const startTime = Date.now();

  // log incoming request
  logger.logRequest(req, `Incoming ${req.method} ${req.originalUrl}`, 'info');

  // capture original res.end to log response
  const originalEnd = res.end;

  res.end = function(chunk, encoding) {
    // calculate response time
    const responseTime = Date.now() - startTime;

    // log response details
    const logLevel = res.statusCode >= 400 ? 'warn' : 'info';
    logger.logRequest(req,
      `Response ${req.method} ${req.originalUrl} - ${res.statusCode} - ${responseTime}ms`,
      logLevel
    );

    // call original end method
    originalEnd.call(this, chunk, encoding);
  };

  next();
};

/**
 * Error logging middleware - must be last in middleware chain
 */
const errorLoggingMiddleware = (err, req, res, next) => {
  // log the error with full context
  logger.logError(err, req, {
    route: req.route?.path,
    params: req.params,
    query: req.query,
    body: req.body
  });

  // don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV !== 'production';

  res.status(err.status || 500).json({
    error: {
      message: isDevelopment ? err.message : 'Internal server error',
      correlationId: req.correlationId,
      ...(isDevelopment && { stack: err.stack })
    }
  });
};

export {
  requestLoggingMiddleware,
  errorLoggingMiddleware
};

// keep backward compatibility with default export
export default requestLoggingMiddleware;