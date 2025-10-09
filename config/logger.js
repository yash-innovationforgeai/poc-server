import winston from "winston";
import path from "path";
import fs from "fs";
import { fileURLToPath } from 'url';

// get current directory for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// create logs directory if it doesn't exist
const logDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

// custom format for structured logging
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss.SSS'
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.printf(({ timestamp, level, message, service, correlationId, userId, ...meta }) => {
    return JSON.stringify({
      timestamp,
      level: level.toUpperCase(),
      service: service || 'backend-api',
      correlationId: correlationId || 'unknown',
      message,
      userId: userId || null,
      metadata: Object.keys(meta).length > 0 ? meta : undefined
    });
  })
);

// create the winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: customFormat,
  defaultMeta: {
    service: 'backend-api',
    version: process.env.npm_package_version || '1.0.0'
  },
  transports: [
    // error logs - separate file for easy monitoring
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      maxsize: 50 * 1024 * 1024, // 50MB
      maxFiles: 5,
      tailable: true
    }),

    // combined logs - all levels
    new winston.transports.File({
      filename: path.join(logDir, 'combined.log'),
      maxsize: 100 * 1024 * 1024, // 100MB
      maxFiles: 10,
      tailable: true
    }),

    // application-specific logs (for business logic)
    new winston.transports.File({
      filename: path.join(logDir, 'application.log'),
      level: 'info',
      maxsize: 50 * 1024 * 1024,
      maxFiles: 7,
      tailable: true
    })
  ],

  // handle uncaught exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logDir, 'exceptions.log')
    })
  ],
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logDir, 'rejections.log')
    })
  ]
});

// add console transport for development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple(),
      winston.format.printf(({ timestamp, level, message, correlationId, service }) => {
        return `${timestamp} [${service}] ${level}: ${message} ${correlationId ? `[${correlationId}]` : ''}`;
      })
    )
  }));
}

// helper methods for common logging patterns
logger.logRequest = (req, message, level = 'info') => {
  logger.log(level, message, {
    correlationId: req.correlationId,
    userId: req.user?.id,
    method: req.method,
    url: req.originalUrl,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });
};

logger.logError = (error, req = null, additionalInfo = {}) => {
  logger.error(error.message || 'Unknown error', {
    correlationId: req?.correlationId,
    userId: req?.user?.id,
    stack: error.stack,
    name: error.name,
    ...additionalInfo
  });
};

logger.logBusinessEvent = (event, data, req = null) => {
  logger.info(`Business Event: ${event}`, {
    correlationId: req?.correlationId,
    userId: req?.user?.id,
    event,
    data
  });
};

export default logger;