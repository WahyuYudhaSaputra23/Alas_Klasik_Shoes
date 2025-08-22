require('dotenv').config();

module.exports = {
  // Server Configuration
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Database Configuration
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    name: process.env.DB_NAME || 'alas_klasik_db',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || ''
  },
  
  // JWT Configuration
  jwt: {
    secret: process.env.JWT_SECRET || 'fallback_secret_key_change_in_production',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },
    // CORS Configuration
  cors: {
    allowedOrigins: process.env.CORS_ORIGIN 
      ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
      : ['http://localhost:3000', 'http://localhost:5173']
  },
  // Rate Limiting Configuration
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 10000, // Further increased for development
    auth: {
      windowMs: parseInt(process.env.RATE_LIMIT_AUTH_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
      max: parseInt(process.env.RATE_LIMIT_AUTH_MAX_ATTEMPTS) || 500 // Significantly increased for development
    }
  },
    // Security Configuration
  security: {
    bcryptRounds: 12,
    sessionSecret: process.env.SESSION_SECRET || 'alas_klasik_session_secret',
    // IP Filtering Configuration
    allowedIPs: process.env.ALLOWED_IPS 
      ? process.env.ALLOWED_IPS.split(',').map(ip => ip.trim())
      : ['127.0.0.1', '::1', '125.166.0.198'], // localhost + your specified IP
    enableIPFiltering: process.env.ENABLE_IP_FILTERING === 'true'
  }
};
