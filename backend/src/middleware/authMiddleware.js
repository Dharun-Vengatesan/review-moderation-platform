const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verify JWT Bearer token (HS256 + tokenVersion) and load the current user from MongoDB.
 */
async function authenticateJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication token is required.' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Authentication token is required.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server JWT configuration is missing.' });
    }

    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.sub).select('-passwordHash -resetPasswordTokenHash');

    if (!user) {
      return res.status(401).json({ message: 'User associated with this token no longer exists.' });
    }

    if (typeof decoded.tv !== 'number' || decoded.tv !== (user.tokenVersion || 0)) {
      return res.status(401).json({ message: 'Session has been revoked. Please log in again.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Authentication token has expired.' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Invalid authentication token.' });
    }
    return next(err);
  }
}

/**
 * Enforce role-based access control (RBAC) for protected endpoints.
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }

    return next();
  };
}

module.exports = {
  authenticateJWT,
  authorizeRoles,
};
