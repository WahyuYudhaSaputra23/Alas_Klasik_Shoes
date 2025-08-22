const mysql = require('mysql2/promise');
const config = require('./index');

class Database {
  constructor() {
    this.pool = null;
  }
  async connect() {
    try {
      this.pool = mysql.createPool({
        host: config.database.host,
        port: config.database.port,
        user: config.database.user,
        password: config.database.password,
        database: config.database.name,
        charset: 'utf8mb4',
        timezone: '+00:00',
        connectionLimit: 10,
        queueLimit: 0,
        idleTimeout: 60000,
        acquireTimeout: 60000
      });
      
      // Test the connection
      const connection = await this.pool.getConnection();
      await connection.ping();
      connection.release();
      
      console.log('✅ Database connected successfully');
      return this.pool;
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      throw error;
    }
  }

  async closeConnection() {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
      console.log('🔌 Database connection pool closed');
    }
  }

  getPool() {
    return this.pool;
  }

  // Initialize database tables (run once)
  async initializeTables() {
    try {
      if (!this.pool) {
        await this.connect();
      }

      // Users table
      await this.pool.execute(`
        CREATE TABLE IF NOT EXISTS users (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          email VARCHAR(100) UNIQUE NOT NULL,
          password VARCHAR(255) NOT NULL,
          phone VARCHAR(20),
          address TEXT,
          role ENUM('admin', 'employee', 'customer') DEFAULT 'customer',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);

      // Services table
      await this.pool.execute(`
        CREATE TABLE IF NOT EXISTS services (
          id INT AUTO_INCREMENT PRIMARY KEY,
          name VARCHAR(100) NOT NULL,
          description TEXT,
          price DECIMAL(10,2) NOT NULL,
          duration INT NOT NULL COMMENT 'Duration in minutes',
          category ENUM('cleaning', 'repair', 'restoration', 'maintenance') NOT NULL,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
      `);      // Orders table
      await this.pool.execute(`
        CREATE TABLE IF NOT EXISTS orders (
          id INT AUTO_INCREMENT PRIMARY KEY,
          order_number VARCHAR(20) UNIQUE NOT NULL,
          customer_name VARCHAR(100) NOT NULL,
          customer_email VARCHAR(100),
          customer_phone VARCHAR(20) NOT NULL,
          customer_address TEXT,
          service_id INT NOT NULL,
          shoe_type VARCHAR(50) NOT NULL,
          shoe_brand VARCHAR(50),
          shoe_color VARCHAR(30),
          perfume_type VARCHAR(50),
          special_notes TEXT,          status ENUM('pending', 'pickup', 'processing', 'qc', 'siap_dikirim', 'completed', 'cancelled') DEFAULT 'pending',
          payment_status ENUM('unpaid', 'pending_verification', 'paid') DEFAULT 'unpaid',
          total_price DECIMAL(10,2) NOT NULL,
          delivery_fee DECIMAL(10,2) DEFAULT 0.00 COMMENT 'Delivery/pickup fee',
          pickup_date DATETIME,
          completion_date DATETIME,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT
        )
      `);

      console.log('✅ Database tables initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize tables:', error.message);
      throw error;
    }
  }
}

module.exports = new Database();
