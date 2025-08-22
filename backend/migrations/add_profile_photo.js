const mysql = require('mysql2/promise');
const config = require('../src/config/index.js');

/**
 * Migration to add profile_photo column to users table
 */
async function runMigration() {
  let connection;
  
  try {
    console.log('🔄 Starting profile photo migration...');
    
    // Create connection with proper database name
    const dbConfig = {
      host: config.database.host,
      port: config.database.port,
      user: config.database.user,
      password: config.database.password,
      database: config.database.name
    };
    
    connection = await mysql.createConnection(dbConfig);
    
    // Check if profile_photo column already exists
    console.log('🔍 Checking if profile_photo column exists...');
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'users' 
      AND COLUMN_NAME = 'profile_photo'
    `, [config.database.name]);
    
    if (columns.length === 0) {
      // Add profile_photo column
      console.log('📝 Adding profile_photo column...');
      await connection.execute(`
        ALTER TABLE users 
        ADD COLUMN profile_photo VARCHAR(255) NULL COMMENT 'Path to profile photo file'
        AFTER address
      `);
      
      console.log('✅ Successfully added profile_photo column to users table');
    } else {
      console.log('ℹ️ profile_photo column already exists in users table');
    }
    
    console.log('✅ Profile photo migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run migration if called directly
if (require.main === module) {
  runMigration()
    .then(() => {
      console.log('🎉 Migration completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration failed:', error);
      process.exit(1);
    });
}

module.exports = runMigration;
