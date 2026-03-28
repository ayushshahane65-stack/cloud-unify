/* ===================================================
   CloudUnify — JWT Authentication Middleware
   =================================================== */

const jwt = require('jsonwebtoken');
const { config } = require('../config');

/**
 * Middleware that verifies JWT tokens on protected routes.
 * Skips authentication for:
 *   - /api/auth/* routes (login, register, etc.)
 *   - Static file requests (handled by express.static before this)
 */
function authMiddleware(req, res, next) {
  // Skip auth for authentication endpoints
  if (req.path.startsWith('/api/auth')) {
    return next();
  }

  // Only protect /api/* routes
  if (!req.path.startsWith('/api/')) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: true,
      message: 'Authentication required. Please log in.',
      code: 'AUTH_REQUIRED',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
    };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: true,
        message: 'Session expired. Please log in again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      error: true,
      message: 'Invalid authentication token.',
      code: 'INVALID_TOKEN',
    });
  }
}

module.exports = { authMiddleware };
