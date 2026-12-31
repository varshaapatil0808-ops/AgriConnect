// AgriConnect - Auth & Role-Based Access Control (RBAC) Middleware
// Developer: Varsha Patil

const jwt = require('jsonwebtoken');
const db = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'agriconnect_jwt_secret_change_in_production';

function verifyToken(req, res, next) {
  // Check Authorization header first, then cookie
  let token = null;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) {
    token = req.cookies?.agriconnect_token;
  }

  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    req.user = null;
    res.clearCookie('agriconnect_token');
    next();
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    const isApi = (req.originalUrl || req.path).startsWith('/api/');
    if (!isApi && req.accepts('html') && !req.xhr) {
      return res.redirect('/portal');
    }
    return res.status(401).json({ success: false, error: 'Authentication required. Please log in.' });
  }
  next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      const isApi = (req.originalUrl || req.path).startsWith('/api/');
      if (!isApi && req.accepts('html') && !req.xhr) {
        return res.redirect('/portal');
      }
      return res.status(401).json({ success: false, error: 'Authentication required.' });
    }

    const roleName = req.user.roleName; // 'farmer', 'owner', 'operator', 'admin'
    if (roleName === 'admin' || allowedRoles.includes(roleName)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      error: `Access Denied. Role '${roleName}' is not authorized to access this resource. Required: ${allowedRoles.join(' or ')}.`
    });
  };
}

module.exports = {
  JWT_SECRET,
  verifyToken,
  requireAuth,
  requireRole
};
