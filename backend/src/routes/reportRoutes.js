const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { query } = require('express-validator');

// Validation rules
const dateRangeValidation = [
  query('start_date')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid date (YYYY-MM-DD)'),
  query('end_date')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid date (YYYY-MM-DD)')
];

const periodValidation = [
  query('period')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', 'yearly'])
    .withMessage('Period must be daily, weekly, monthly, or yearly')
];

const limitValidation = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

// All report routes require authentication and admin/employee access
router.get('/dashboard', authenticate, authorize('admin', 'employee'), reportController.getSummary);
router.get('/revenue', authenticate, authorize('admin', 'employee'), dateRangeValidation, periodValidation, reportController.getRevenueReport);
router.get('/trend', authenticate, authorize('admin', 'employee'), reportController.getTrend);
router.get('/popular-services', authenticate, authorize('admin', 'employee'), limitValidation, reportController.getPopularServices);
router.get('/transactions', authenticate, authorize('admin', 'employee'), reportController.getTransactions);
router.get('/customers', authenticate, authorize('admin', 'employee'), reportController.getCustomerInsights);
router.get('/services', authenticate, authorize('admin', 'employee'), dateRangeValidation, limitValidation, reportController.getServicePerformance);

module.exports = router;
