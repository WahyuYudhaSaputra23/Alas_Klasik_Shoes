const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const config = require('../config');
const database = require('../config/database');
const { AuthenticationError, AuthorizationError } = require('../utils/errorHandler');
const { catchAsync } = require('./errorMiddleware');

// Verify JWT token
const authenticate = catchAsync(async (req, res, next) => {
  // 1) Getting token and check if it exists
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    throw new AuthenticationError('You are not logged in! Please log in to get access.');
  }

  // 2) Verify token
  const decoded = await promisify(jwt.verify)(token, config.jwt.secret);
  // 3) Check if user still exists
  const connection = await database.getPool().getConnection();
  const [rows] = await connection.execute(
    'SELECT * FROM users WHERE id = ?',
    [decoded.id]
  );

  connection.release();

  if (rows.length === 0) {
    throw new AuthenticationError('The user belonging to this token does no longer exist.');
  }

  const currentUser = rows[0];

  // 4) Grant access to protected route
  req.user = currentUser;
  next();
});

// Restrict access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new AuthorizationError('You do not have permission to perform this action');
    }
    next();
  };
};

// Optional authentication (for routes that work with or without auth)
const optionalAuth = catchAsync(async (req, res, next) => {
  let token;
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const decoded = await promisify(jwt.verify)(token, config.jwt.secret);
      const connection = database.getConnection();
      const [rows] = await connection.execute(
        'SELECT * FROM users WHERE id = ?',
        [decoded.id]
      );

      if (rows.length > 0) {
        req.user = rows[0];
      }
    } catch (error) {
      // Token is invalid, but continue without user
      req.user = null;
    }
  }

  next();
});

module.exports = {
  authenticate,
  authorize,
  optionalAuth
};
