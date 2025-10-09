import express from "express";
import logger from "../config/logger.js";

const router = express.Router();

// simulate user data (in real app, this would be from database)
const users = [
  { id: 1, name: 'John Doe', email: 'john@example.com' },
  { id: 2, name: 'Jane Smith', email: 'jane@example.com' },
  { id: 3, name: 'Bob Johnson', email: 'bob@example.com' }
];

/**
 * GET /api/users - Get all users
 */
router.get('/users', (req, res) => {
  try {
    // log business event
    logger.logBusinessEvent('users_list_requested',
      { requestedBy: req.ip }, req);

    // simulate some processing time
    setTimeout(() => {
      logger.logRequest(req, `Returning ${users.length} users`, 'info');
      res.json({
        success: true,
        data: users,
        correlationId: req.correlationId
      });
    }, Math.random() * 100); // random delay 0-100ms

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * GET /api/users/:id - Get specific user
 */
router.get('/users/:id', (req, res) => {
  try {
    const userId = parseInt(req.params.id);

    logger.logBusinessEvent('user_details_requested',
      { userId, requestedBy: req.ip }, req);

    const user = users.find(u => u.id === userId);

    if (!user) {
      logger.logRequest(req, `User ${userId} not found`, 'warn');
      return res.status(404).json({
        error: 'User not found',
        correlationId: req.correlationId
      });
    }

    logger.logRequest(req, `Returning user ${userId}`, 'info');
    res.json({
      success: true,
      data: user,
      correlationId: req.correlationId
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

/**
 * POST /api/users - Create new user
 */
router.post('/users', (req, res) => {
  try {
    const { name, email } = req.body;

    // validate input
    if (!name || !email) {
      logger.logRequest(req, 'User creation failed - missing required fields', 'warn');
      return res.status(400).json({
        error: 'Name and email are required',
        correlationId: req.correlationId
      });
    }

    // create new user
    const newUser = {
      id: users.length + 1,
      name,
      email
    };

    users.push(newUser);

    // log successful creation
    logger.logBusinessEvent('user_created',
      { userId: newUser.id, name, email }, req);

    res.status(201).json({
      success: true,
      data: newUser,
      correlationId: req.correlationId
    });

  } catch (error) {
    logger.logError(error, req);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

/**
 * POST /api/simulate-error - Intentionally trigger error for testing
 */
router.post('/simulate-error', (req, res) => {
  const errorType = req.body.type || 'generic';

  logger.logRequest(req, `Simulating ${errorType} error`, 'warn');

  switch (errorType) {
    case 'validation':
      const validationError = new Error('Validation failed');
      validationError.status = 400;
      throw validationError;

    case 'not-found':
      const notFoundError = new Error('Resource not found');
      notFoundError.status = 404;
      throw notFoundError;

    case 'database':
      const dbError = new Error('Database connection failed');
      dbError.code = 'ECONNRESET';
      throw dbError;

    default:
      throw new Error('Simulated generic error');
  }
});

// basic health check endpoint
router.get("/health", (req, res) => {
  logger.logRequest(req, "health check requested");
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// get contract status - keeping original logic
router.get("/status", (req, res) => {
  logger.logRequest(req, "status requested");
  // TODO: move contracts logic here from index.js
  res.json({ message: "status endpoint" });
});

// test endpoint for logging
router.post("/test", (req, res) => {
  logger.logBusinessEvent("api_test_called", req.body, req);
  res.json({ message: "test successful", correlationId: req.correlationId });
});

// test error handling - for testing error middleware
router.get("/test-error", (req, res, next) => {
  // simulate an error to test error logging
  const error = new Error("This is a test error for logging");
  error.status = 400;
  next(error);
});

export default router;