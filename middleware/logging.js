import logger from "../config/logger.js";

// basic logging middleware - logs every request
const requestLogger = (req, res, next) => {
  // start timer to measure response time
  const start = Date.now();
  
  // log when request starts
  logger.info("incoming request", {
    method: req.method,
    url: req.url,
    correlationId: req.correlationId
  });
  
  // listen for response finish to log completion
  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info("request completed", {
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      correlationId: req.correlationId
    });
  });
  
  next();
};

export default requestLogger;