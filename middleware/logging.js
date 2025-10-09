import logger from "../config/logger.js";

// basic logging middleware - logs every request
const requestLogger = (req, res, next) => {
  // start timer to measure response time
  const start = Date.now();
  
  // log when request starts using helper method
  logger.logRequest(req, "incoming request");
  
  // listen for response finish to log completion
  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.logRequest(req, `request completed in ${duration}ms`, 'info');
  });
  
  next();
};

export default requestLogger;