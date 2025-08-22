const express = require('express');
const router = express.Router();

// API Documentation endpoint
router.get('/', (req, res) => {
  res.json({
    title: 'Alas Klasik API Documentation',
    version: '1.0.0',
    description: 'RESTful API for Shoes Cleaning Service Management System',
    baseUrl: `${req.protocol}://${req.get('host')}/api`,
    endpoints: {
      authentication: {
        'POST /auth/register': 'User registration',
        'POST /auth/login': 'User login',
        'GET /auth/profile': 'Get user profile (requires auth)',
        'PUT /auth/profile': 'Update user profile (requires auth)',
        'PUT /auth/change-password': 'Change password (requires auth)',
        'POST /auth/logout': 'User logout (requires auth)'
      },
      users: {
        'GET /users': 'Get all users (admin only)',
        'GET /users/stats': 'Get user statistics (admin only)',
        'GET /users/:id': 'Get user by ID (admin only)',
        'POST /users': 'Create new user (admin only)',
        'PUT /users/:id': 'Update user (admin only)',
        'DELETE /users/:id': 'Delete user (admin only)'
      },
      services: {
        'GET /services': 'Get all services (public)',
        'GET /services/categories': 'Get services by category (public)',
        'GET /services/popular': 'Get popular services (public)',
        'GET /services/:id': 'Get service by ID (public)',
        'POST /services': 'Create service (admin/employee)',
        'PUT /services/:id': 'Update service (admin/employee)',
        'DELETE /services/:id': 'Delete service (admin/employee)',
        'PUT /services/:id/toggle-status': 'Toggle service status (admin/employee)'
      },
      orders: {
        'GET /orders': 'Get all orders (requires auth)',
        'GET /orders/stats': 'Get order statistics (requires auth)',
        'GET /orders/by-number/:orderNumber': 'Get order by number (public)',
        'GET /orders/:id': 'Get order by ID (requires auth)',
        'POST /orders': 'Create new order (requires auth)',
        'PUT /orders/:id': 'Update order (requires auth)',
        'PUT /orders/:id/status': 'Update order status (requires auth)',
        'PUT /orders/:id/payment': 'Update payment status (requires auth)',
        'DELETE /orders/:id': 'Delete order (requires auth)'
      },
      reports: {
        'GET /reports/dashboard': 'Dashboard summary (admin/employee)',
        'GET /reports/revenue': 'Revenue reports (admin/employee)',
        'GET /reports/orders/trends': 'Order trend analysis (admin/employee)',
        'GET /reports/services/performance': 'Service performance (admin/employee)',
        'GET /reports/customers/insights': 'Customer insights (admin/employee)'
      }
    },
    authentication: {
      type: 'Bearer Token (JWT)',
      header: 'Authorization: Bearer <token>',
      loginEndpoint: '/api/auth/login'
    },
    sampleRequests: {
      login: {
        method: 'POST',
        url: '/api/auth/login',
        body: {
          email: 'admin@alasklasik.com',
          password: 'password123'
        }
      },
      createOrder: {
        method: 'POST',
        url: '/api/orders',
        headers: {
          'Authorization': 'Bearer <your_token>',
          'Content-Type': 'application/json'
        },
        body: {
          customer_name: 'John Doe',
          customer_phone: '+62812345678',
          service_id: 1,
          shoe_type: 'Sneakers',
          shoe_brand: 'Nike',
          shoe_color: 'White'
        }
      }
    },
    errorCodes: {
      200: 'Success',
      201: 'Created',
      400: 'Bad Request',
      401: 'Unauthorized',
      403: 'Forbidden',
      404: 'Not Found',
      422: 'Validation Error',
      429: 'Too Many Requests',
      500: 'Internal Server Error'
    },
    testAccounts: {
      admin: {
        email: 'admin@alasklasik.com',
        password: 'password123',
        role: 'admin'
      },
      employee: {
        email: 'employee1@alasklasik.com',
        password: 'password123',
        role: 'employee'
      },
      customer: {
        email: 'john@example.com',
        password: 'password123',
        role: 'customer'
      }
    }
  });
});

module.exports = router;
