const database = require('../src/config/database');

async function up() {
  const connection = await database.getPool().getConnection();
  
  try {
    // Create password_reset_tokens table
    await connection.execute(`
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
      )
    `);
    
    console.log('✅ password_reset_tokens table created successfully');
  } catch (error) {
    console.error('❌ Error creating password_reset_tokens table:', error);
    throw error;
  } finally {
    connection.release();
  }
}

async function down() {
  const connection = await database.getPool().getConnection();
  
  try {
    await connection.execute('DROP TABLE IF EXISTS password_reset_tokens');
    console.log('✅ password_reset_tokens table dropped successfully');
  } catch (error) {
    console.error('❌ Error dropping password_reset_tokens table:', error);
    throw error;
  } finally {
    connection.release();
  }
}

module.exports = { up, down };
