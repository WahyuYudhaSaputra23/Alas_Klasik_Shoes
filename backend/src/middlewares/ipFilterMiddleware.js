const config = require('../config');

/**
 * IP filtering middleware
 * Restricts API access to specific IP addresses
 */
const ipFilter = (req, res, next) => {
  // Skip IP filtering in development mode for easier testing
  if (config.nodeEnv === 'development' && !config.security.enableIPFiltering) {
    return next();
  }

  // Skip IP filtering if not enabled
  if (!config.security.enableIPFiltering) {
    return next();
  }

  // Get client IP address
  const clientIP = getClientIP(req);
  
  // Check if IP is in allowed list
  if (!config.security.allowedIPs.includes(clientIP)) {
    console.warn(`Access denied for IP: ${clientIP} at ${new Date().toISOString()}`);
    return res.status(403).json({
      status: 'error',
      message: 'Access denied. Your IP address is not authorized to access this API.',
      code: 'IP_NOT_ALLOWED',
      timestamp: new Date().toISOString()
    });
  }

  console.log(`Access granted for IP: ${clientIP} at ${new Date().toISOString()}`);
  next();
};

/**
 * Get client IP address from request
 * Handles various proxy scenarios
 */
const getClientIP = (req) => {
  // Check for IP in various headers (for proxy scenarios)
  return req.ip ||
         req.connection.remoteAddress ||
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         req.headers['x-real-ip'] ||
         req.headers['x-client-ip'] ||
         '127.0.0.1'; // fallback
};

/**
 * Development-only middleware to log all incoming IPs
 * Useful for identifying which IP to whitelist
 */
const logClientIP = (req, res, next) => {
  if (config.nodeEnv === 'development') {
    const clientIP = getClientIP(req);
    console.log(`Incoming request from IP: ${clientIP} to ${req.method} ${req.path}`);
  }
  next();
};

module.exports = {
  ipFilter,
  logClientIP,
  getClientIP
};
