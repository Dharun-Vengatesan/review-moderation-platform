/**
 * Express 404 fallback for unknown routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Centralized error handler mapping Mongoose validation, cast, and
 * MongoDB duplicate-key errors into consistent HTTP responses.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    if (keys.includes('user') && keys.includes('itemKey')) {
      return res.status(409).json({
        message: 'You have already submitted a review for this item.',
      });
    }
    if (keys.includes('email')) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
      });
    }
    return res.status(409).json({ message: 'Duplicate resource conflict.' });
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages[0] || 'Validation failed.', errors: messages });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier.' });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[ServerError]', err.message);
  }
  const message = statusCode >= 500 ? 'Internal server error.' : err.message;
  return res.status(statusCode).json({ message });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
