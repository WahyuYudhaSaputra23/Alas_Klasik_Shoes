require('dotenv').config();
const database = require('./src/config/database');

async function runMigration() {
  console.log('🚀 Starting password_reset_tokens table migration...');
  
  let connection;
  try {
    // Initialize database connection first
    await database.connect();
    console.log('✅ Database connection established');
    
    connection = await database.getPool().getConnection();
    
    // Create password_reset_tokens table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        token VARCHAR(255) NOT NULL UNIQUE,
        expires_at DATETIME NOT NULL,
        used BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_token (token),
        INDEX idx_expires_at (expires_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `;
    
    await connection.execute(createTableSQL);
    console.log('✅ password_reset_tokens table created successfully');
    
    // Verify table was created
    const [tables] = await connection.execute(
      "SHOW TABLES LIKE 'password_reset_tokens'"
    );
    
    if (tables.length > 0) {
      console.log('✅ Table verification successful');
      
      // Show table structure
      const [columns] = await connection.execute(
        "DESCRIBE password_reset_tokens"
      );
      console.log('📋 Table structure:');
      columns.forEach(col => {
        console.log(`   ${col.Field}: ${col.Type} ${col.Null === 'NO' ? 'NOT NULL' : 'NULL'} ${col.Key} ${col.Extra}`);
      });
    } else {
      console.log('❌ Table verification failed');
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('Full error:', error);
  } finally {
    if (connection) {
      connection.release();
      console.log('🔒 Database connection closed');
    }
    
    // Close the database pool
    const pool = database.getPool();
    if (pool) {
      await pool.end();
      console.log('🔒 Database pool closed');
    }
    
    process.exit(0);
  }
}

runMigration();
