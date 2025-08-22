const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const emailService = require('../utils/emailService');
const config = require('../config');
const { AuthenticationError, ValidationError } = require('../utils/errorHandler');
const { catchAsync } = require('../middlewares/errorMiddleware');

// Generate JWT token
const signToken = (id) => {
  return jwt.sign({ id }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });
};

// Create and send token response
const createSendToken = (user, statusCode, res) => {
  const token = signToken(user.id);
  
  // Remove password from output
  const userOutput = user.toJSON();

  res.status(statusCode).json({
    status: 'success',
    token,
    data: {
      user: userOutput
    }
  });
};

// Login user
const login = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { email, password } = req.body;

  // 1) Check if email and password exist
  if (!email || !password) {
    throw new AuthenticationError('Please provide email and password!');
  }

  // 2) Check if user exists and password is correct
  const user = await User.findByEmail(email);
  if (!user || !(await User.comparePassword(password, user.password))) {
    throw new AuthenticationError('Incorrect email or password');
  }

  // 3) If everything ok, send token to client
  createSendToken(user, 200, res);
});

// Register new user (admin only for creating other admins)
const register = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, email, password, phone, address, role } = req.body;

  // Create new user
  const newUser = await User.create({
    name,
    email,
    password,
    phone,
    address,
    role: role || 'customer'
  });

  // Send token
  createSendToken(newUser, 201, res);
});

// Get current user profile
const getProfile = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  
  res.status(200).json({
    status: 'success',
    data: {
      user: user.toJSON()
    }
  });
});

// Update current user profile
const updateProfile = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, email, phone, address } = req.body;

  // Don't allow password updates through this endpoint
  if (req.body.password) {
    throw new ValidationError('This route is not for password updates. Please use /change-password');
  }

  const updatedUser = await User.update(req.user.id, {
    name,
    email,
    phone,
    address
  });

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser.toJSON()
    }
  });
});

// Change password
const changePassword = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { currentPassword, newPassword } = req.body;

  // 1) Get user from database
  const user = await User.findById(req.user.id);

  // 2) Check if current password is correct
  if (!(await User.comparePassword(currentPassword, user.password))) {
    throw new AuthenticationError('Your current password is incorrect');
  }

  // 3) Update password
  await User.update(req.user.id, { password: newPassword });

  // 4) Send new token
  createSendToken(user, 200, res);
});

// Logout (client-side should remove token)
const logout = (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully'
  });
};

// Verify token (useful for frontend to check if token is still valid)
const verifyToken = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  
  res.status(200).json({
    status: 'success',
    data: {
      user: user.toJSON()
    }
  });
});

// Request password reset
const requestPasswordReset = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { email } = req.body;

  // 1) Check if user exists and is a customer/member/admin
  const user = await User.findByEmailForReset(email);
  if (!user) {
    // Return success even if user doesn't exist to prevent email enumeration
    return res.status(200).json({
      status: 'success',
      message: 'If this email is registered, you will receive a password reset link shortly.'
    });
  }

  // 2) Create password reset token
  const resetToken = await PasswordResetToken.create(user.id);

  // 3) Send reset email
  const emailResult = await emailService.sendPasswordResetEmail(
    user.email,
    user.name,
    resetToken.token,
    user.role // Pass user role to determine correct frontend URL
  );

  if (!emailResult.success) {
    console.error('Failed to send password reset email:', emailResult.error);
    throw new Error('Failed to send password reset email. Please try again later.');
  }

  res.status(200).json({
    status: 'success',
    message: 'Password reset link has been sent to your email address.'
  });
});

// Reset password with token
const resetPassword = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { token, newPassword } = req.body;

  // Debug logging
  console.log('Reset password attempt with token:', token ? token.substring(0, 8) + '...' : 'undefined');

  // 1) Check if token is valid and not expired
  const resetTokenData = await PasswordResetToken.findValidToken(token);
  if (!resetTokenData) {
    console.log('Token validation failed for token:', token ? token.substring(0, 8) + '...' : 'undefined');
    throw new ValidationError('Invalid or expired password reset token');
  }

  console.log('Token validated successfully for user:', resetTokenData.user_id);

  // 2) Reset password
  await User.resetPassword(resetTokenData.user_id, newPassword);

  // 3) Mark token as used
  await PasswordResetToken.markAsUsed(token);

  res.status(200).json({
    status: 'success',
    message: 'Password has been reset successfully. You can now login with your new password.'
  });
});

module.exports = {
  login,
  register,
  getProfile,
  updateProfile,
  changePassword,
  logout,
  verifyToken,
  requestPasswordReset,
  resetPassword
};
