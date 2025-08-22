# Alas Klasik - Shoes Cleaning Service Management System API

A comprehensive RESTful API backend for managing shoes cleaning service operations, built with Express.js, MySQL, and modern security practices.

## 🚀 Features

### Core Functionality
- **User Management**: Registration, authentication, role-based access control
- **Service Management**: CRUD operations for cleaning services with categorization
- **Order Management**: Complete order lifecycle from creation to completion
- **Dashboard & Analytics**: Comprehensive reporting and business insights
- **Payment Tracking**: Payment status management and financial reporting

### Security & Performance
- **JWT Authentication**: Secure token-based authentication
- **Password Security**: Bcrypt hashing with salt rounds
- **Rate Limiting**: API abuse prevention with configurable limits
- **Input Validation**: Comprehensive request validation with express-validator
- **CORS Protection**: Configurable cross-origin resource sharing
- **Security Headers**: Helmet.js for security best practices
- **Request Compression**: Gzip compression for better performance

### Technical Features
- **Modular Architecture**: Clean separation of concerns
- **Error Handling**: Centralized error management with custom error types
- **Database Connection**: MySQL with connection pooling
- **Environment Configuration**: Flexible configuration management
- **Graceful Shutdown**: Proper cleanup on application termination
- **Health Monitoring**: Health check endpoint for monitoring
- **Request Logging**: Morgan HTTP request logger

## 📋 Prerequisites

- **Node.js** >= 16.0.0
- **MySQL** >= 8.0
- **npm** or **yarn**

## ⚙️ Installation

1. **Clone and Navigate**
   ```bash
   cd backend
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   # Server Configuration
   PORT=3000
   NODE_ENV=development
   
   # Database Configuration
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=your_username
   DB_PASSWORD=your_password
   DB_NAME=alas_klasik_db
   
   # JWT Configuration
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRE=7d
   
   # CORS Configuration
   CORS_ORIGIN=http://localhost:3000,http://localhost:5173
   
   # Rate Limiting
   RATE_LIMIT_WINDOW_MS=900000
   RATE_LIMIT_MAX_REQUESTS=100
   RATE_LIMIT_AUTH_WINDOW_MS=900000
   RATE_LIMIT_AUTH_MAX_ATTEMPTS=5
   ```

4. **Database Setup**
   - Create MySQL database: `CREATE DATABASE alas_klasik_db;`
   - Run seeder to create tables and sample data:
   ```bash
   npm run seed
   ```

5. **Start Development Server**
   ```bash
   npm run dev
   ```

## 🗃️ Database Schema

### Users Table
```sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  address TEXT,
  role ENUM('admin', 'employee', 'customer') DEFAULT 'customer',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Services Table
```sql
CREATE TABLE services (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  duration INT NOT NULL,
  category ENUM('cleaning', 'repair', 'restoration', 'maintenance') NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

### Orders Table
```sql
CREATE TABLE orders (
  id INT PRIMARY KEY AUTO_INCREMENT,
  order_number VARCHAR(20) UNIQUE NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  customer_email VARCHAR(100),
  customer_phone VARCHAR(20) NOT NULL,
  customer_address TEXT,
  service_id INT NOT NULL,
  shoe_type VARCHAR(50) NOT NULL,
  shoe_brand VARCHAR(50),
  shoe_color VARCHAR(30),
  special_notes TEXT,
  status ENUM('pending', 'in_progress', 'completed', 'cancelled') DEFAULT 'pending',
  payment_status ENUM('pending', 'partial', 'paid') DEFAULT 'pending',
  total_price DECIMAL(10,2) NOT NULL,
  pickup_date DATETIME,
  completion_date DATETIME,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (service_id) REFERENCES services(id)
);
```

## 🛣️ API Endpoints

### Base URL
```
http://localhost:3000/api
```

### Authentication Endpoints
```
POST   /auth/register          # User registration
POST   /auth/login             # User login
GET    /auth/profile           # Get user profile
PUT    /auth/profile           # Update user profile
PUT    /auth/change-password   # Change password
POST   /auth/logout            # User logout
```

### User Management (Admin Only)
```
GET    /users                  # Get all users
GET    /users/stats            # Get user statistics
GET    /users/:id              # Get user by ID
POST   /users                  # Create new user
PUT    /users/:id              # Update user
DELETE /users/:id              # Delete user
```

### Service Management
```
GET    /services               # Get all services (public)
GET    /services/categories    # Get services by category
GET    /services/popular       # Get popular services
GET    /services/:id           # Get service by ID
POST   /services               # Create service (admin/employee)
PUT    /services/:id           # Update service (admin/employee)
DELETE /services/:id           # Delete service (admin/employee)
PUT    /services/:id/toggle-status # Toggle service status
```

### Order Management
```
GET    /orders                 # Get all orders
GET    /orders/stats           # Get order statistics
GET    /orders/by-number/:orderNumber # Get order by number
GET    /orders/:id             # Get order by ID
POST   /orders                 # Create new order
PUT    /orders/:id             # Update order
PUT    /orders/:id/status      # Update order status
PUT    /orders/:id/payment     # Update payment status
DELETE /orders/:id             # Delete order
```

### Reports & Analytics
```
GET    /reports/dashboard          # Dashboard summary
GET    /reports/revenue            # Revenue reports
GET    /reports/orders/trends      # Order trend analysis
GET    /reports/services/performance # Service performance
GET    /reports/customers/insights  # Customer insights
```

## 🔐 Authentication

### JWT Token
All protected endpoints require a JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

### User Roles
- **Admin**: Full access to all endpoints
- **Employee**: Access to orders, services, and reports
- **Customer**: Limited access to own orders and public services

### Sample Login Request
```json
POST /api/auth/login
{
  "email": "admin@alasklasik.com",
  "password": "password123"
}
```

### Sample Response
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "name": "Admin User",
      "email": "admin@alasklasik.com",
      "role": "admin"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

## 📊 Sample API Requests

### Create Order
```json
POST /api/orders
Authorization: Bearer <token>
{
  "customer_name": "John Doe",
  "customer_email": "john@example.com",
  "customer_phone": "+62812345678",
  "customer_address": "Jl. Customer No. 1, Jakarta",
  "service_id": 1,
  "shoe_type": "Sneakers",
  "shoe_brand": "Nike",
  "shoe_color": "White",
  "special_notes": "Handle with care",
  "pickup_date": "2024-01-15T10:00:00Z"
}
```

### Update Order Status
```json
PUT /api/orders/1/status
Authorization: Bearer <token>
{
  "status": "in_progress",
  "notes": "Started cleaning process"
}
```

### Get Dashboard Summary
```json
GET /api/reports/dashboard
Authorization: Bearer <token>

Response:
{
  "success": true,
  "data": {
    "totalOrders": 150,
    "completedOrders": 120,
    "pendingOrders": 20,
    "totalRevenue": 3750000,
    "monthlyRevenue": 1250000,
    "activeServices": 6,
    "totalCustomers": 85,
    "recentOrders": [...],
    "popularServices": [...],
    "monthlyStats": {...}
  }
}
```

## 🧪 Testing

### Sample User Accounts
The seeder creates these test accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@alasklasik.com | password123 |
| Employee | employee1@alasklasik.com | password123 |
| Customer | john@example.com | password123 |

### Health Check
```bash
GET /health

Response:
{
  "status": "OK",
  "timestamp": "2024-01-10T10:00:00.000Z",
  "environment": "development",
  "uptime": 3600
}
```

## 🚦 Error Handling

### Error Response Format
```json
{
  "success": false,
  "error": "Validation Error",
  "message": "Invalid input data",
  "details": [
    {
      "field": "email",
      "message": "Please provide a valid email"
    }
  ],
  "statusCode": 400
}
```

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized
- `403` - Forbidden
- `404` - Not Found
- `422` - Validation Error
- `429` - Too Many Requests
- `500` - Internal Server Error

## 📦 Scripts

```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm run seed       # Seed database with sample data
npm run setup      # Seed database and start development server
```

## 🔧 Configuration

### Environment Variables
All configuration is managed through environment variables. See `.env.example` for available options.

### Rate Limiting
- General API: 100 requests per 15 minutes
- Auth endpoints: 5 attempts per 15 minutes

### CORS
Configure allowed origins in the `CORS_ORIGIN` environment variable (comma-separated).

## 🚀 Production Deployment

1. Set `NODE_ENV=production`
2. Use a process manager like PM2
3. Configure reverse proxy (nginx)
4. Set up SSL/TLS certificates
5. Configure database connection pooling
6. Set up monitoring and logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**Alas Klasik Shoes Cleaning Service Management System**  
Built with ❤️ using Express.js, MySQL, and modern web technologies.
