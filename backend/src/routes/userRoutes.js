const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { uploadSingle, handleUploadError } = require('../middlewares/uploadMiddleware');
const { body, param } = require('express-validator');

// Validation rules
const createUserValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long'),
  body('phone')
    .optional()
    .matches(/^[+]?[\d\s\-()]+$/)
    .withMessage('Please provide a valid phone number'),
  body('role')
    .isIn(['admin', 'employee', 'customer'])
    .withMessage('Role must be admin, employee, or customer')
];

const updateUserValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .matches(/^[+]?[\d\s\-()]+$/)
    .withMessage('Please provide a valid phone number'),
  body('role')
    .optional()
    .isIn(['admin', 'employee', 'customer'])
    .withMessage('Role must be admin, employee, or customer')
];

const userIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('User ID must be a positive integer')
];

// Customer profile validation rules
const updateProfileValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('phone')
    .optional()
    .matches(/^[+]?[\d\s\-()]+$/)
    .withMessage('Please provide a valid phone number'),
  body('address')
    .optional()
    .trim()
    .isLength({ max: 255 })
    .withMessage('Address must not exceed 255 characters')
];

const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('New password must be at least 6 characters long')
];

// Routes - All user management routes require admin access
router.get('/', authenticate, authorize('admin'), userController.getAllUsers);
router.get('/stats', authenticate, authorize('admin'), userController.getUserStats);
router.get('/:id', authenticate, authorize('admin'), userIdValidation, userController.getUserById);
router.post('/', authenticate, authorize('admin'), createUserValidation, userController.createUser);
router.put('/:id', authenticate, authorize('admin'), userIdValidation, updateUserValidation, userController.updateUser);
router.delete('/:id', authenticate, authorize('admin'), userIdValidation, userController.deleteUser);

// Customer profile management routes
router.get('/profile/me', authenticate, userController.getMyProfile);
router.put('/profile/me', authenticate, updateProfileValidation, userController.updateMyProfile);
router.put('/profile/password', authenticate, changePasswordValidation, userController.changeMyPassword);
router.put('/profile/photo', authenticate, uploadSingle('profile_photo'), handleUploadError, userController.updateProfilePhoto);

module.exports = router;
