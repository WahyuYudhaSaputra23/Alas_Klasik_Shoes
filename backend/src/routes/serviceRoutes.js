const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { uploadSingle, handleUploadError } = require('../middlewares/uploadMiddleware');
const { body, param, query } = require('express-validator');

// Validation rules
const createServiceValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Service name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  body('price')
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),  body('duration')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer (in minutes)'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category must not exceed 50 characters')
];

const updateServiceValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Service name must be between 2 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must not exceed 500 characters'),
  body('price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Price must be a positive number'),  body('duration')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer (in minutes)'),
  body('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category must not exceed 50 characters'),
  body('is_active')
    .optional()
    .isBoolean()
    .withMessage('is_active must be a boolean value')
];

const serviceIdValidation = [
  param('id').isInt({ min: 1 }).withMessage('Service ID must be a positive integer')
];

const categoryValidation = [
  query('category')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Category must not exceed 50 characters')
];

// Public routes (no authentication required)
router.get('/', categoryValidation, serviceController.getAllServices);
router.get('/categories', serviceController.getServiceCategories);
router.get('/popular', serviceController.getPopularServices);
router.get('/:id', serviceIdValidation, serviceController.getService);

// Protected routes (admin/employee access required)
router.post('/', authenticate, authorize('admin', 'employee'), uploadSingle('image'), createServiceValidation, serviceController.createService);
router.put('/:id', authenticate, authorize('admin', 'employee'), serviceIdValidation, uploadSingle('image'), updateServiceValidation, serviceController.updateService);
router.delete('/:id', authenticate, authorize('admin', 'employee'), serviceIdValidation, serviceController.deleteService);
router.put('/:id/toggle-status', authenticate, authorize('admin', 'employee'), serviceIdValidation, serviceController.toggleServiceStatus);

// Error handling for file uploads
router.use(handleUploadError);

module.exports = router;
