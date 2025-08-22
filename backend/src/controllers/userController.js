const { validationResult } = require('express-validator');
const User = require('../models/User');
const { ValidationError } = require('../utils/errorHandler');
const { catchAsync } = require('../middlewares/errorMiddleware');
const { getFileUrl, deleteFile } = require('../middlewares/uploadMiddleware');
const path = require('path');

// Get all users (admin only)
const getAllUsers = catchAsync(async (req, res, next) => {
  const { page = 1, limit = 10, search = '', role = '' } = req.query;
  
  const result = await User.findAll(
    parseInt(page),
    parseInt(limit),
    search,
    role
  );

  res.status(200).json({
    status: 'success',
    data: {
      users: result.users.map(user => user.toJSON()),
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        limit: parseInt(limit)
      }
    }
  });
});

// Get single user (admin only)
const getUser = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.params.id);
  
  res.status(200).json({
    status: 'success',
    data: {
      user: user.toJSON()
    }
  });
});

// Create new user (admin only)
const createUser = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, email, password, phone, address, role } = req.body;

  const newUser = await User.create({
    name,
    email,
    password,
    phone,
    address,
    role: role || 'customer'
  });

  res.status(201).json({
    status: 'success',
    data: {
      user: newUser.toJSON()
    }
  });
});

// Update user (admin only)
const updateUser = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, email, phone, address, role, password } = req.body;

  const updatedUser = await User.update(req.params.id, {
    name,
    email,
    phone,
    address,
    role,
    ...(password && { password })
  });

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser.toJSON()
    }
  });
});

// Delete user (admin only)
const deleteUser = catchAsync(async (req, res, next) => {
  // Prevent admin from deleting themselves
  if (req.user.id === parseInt(req.params.id)) {
    throw new ValidationError('You cannot delete your own account');
  }

  const result = await User.delete(req.params.id);

  res.status(200).json({
    status: 'success',
    message: result.message
  });
});

// Get user statistics (admin only)
const getUserStats = catchAsync(async (req, res, next) => {
  const { users } = await User.findAll(1, 1000); // Get all users for stats
  
  const stats = {
    total_users: users.length,
    admin_count: users.filter(user => user.role === 'admin').length,
    customer_count: users.filter(user => user.role === 'customer').length,
    recent_registrations: users.filter(user => {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      return new Date(user.created_at) > oneWeekAgo;
    }).length
  };

  res.status(200).json({
    status: 'success',
    data: {
      statistics: stats
    }
  });
});

// Customer Profile Management - Get own profile
const getMyProfile = catchAsync(async (req, res, next) => {
  const user = await User.findById(req.user.id);
  
  res.status(200).json({
    status: 'success',
    data: {
      user: user.toJSON()
    }
  });
});

// Customer Profile Management - Update own profile
const updateMyProfile = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, email, phone, address } = req.body;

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
    },
    message: 'Profile updated successfully'
  });
});

// Customer Profile Management - Change password
const changeMyPassword = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { currentPassword, newPassword } = req.body;

  // Get current user
  const user = await User.findById(req.user.id);

  // Verify current password
  const isCurrentPasswordValid = await User.comparePassword(currentPassword, user.password);
  if (!isCurrentPasswordValid) {
    throw new ValidationError('Current password is incorrect');
  }

  // Update password
  await User.update(req.user.id, {
    password: newPassword
  });

  res.status(200).json({
    status: 'success',
    message: 'Password changed successfully'  });
});

// Customer Profile Management - Update profile photo
const updateProfilePhoto = catchAsync(async (req, res, next) => {
  // Check if file was uploaded
  if (!req.file) {
    throw new ValidationError('No profile photo uploaded');
  }

  // Get current user to check for existing profile photo
  const user = await User.findById(req.user.id);

  // Delete old profile photo if it exists
  if (user.profile_photo) {
    const oldPhotoPath = user.profile_photo.replace(/^.*\/uploads\//, '');
    const fullOldPhotoPath = path.join(__dirname, '../../uploads/', oldPhotoPath);
    deleteFile(fullOldPhotoPath);
  }

  // Generate new profile photo URL
  const profilePhotoUrl = getFileUrl(req, `profile-photos/${req.file.filename}`);

  // Update user with new profile photo
  const updatedUser = await User.update(req.user.id, {
    profile_photo: profilePhotoUrl
  });

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser.toJSON(),
      profile_photo: profilePhotoUrl
    },
    message: 'Profile photo updated successfully'
  });
});

module.exports = {
  getAllUsers,
  getUserById: getUser,
  createUser,
  updateUser,
  deleteUser,
  getUserStats,
  getMyProfile,
  updateMyProfile,
  changeMyPassword,
  updateProfilePhoto
};
