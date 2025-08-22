const mysql = require('mysql2/promise');
const config = require('../src/config/index.js');

/**
 * Migration to add payment_proof column to orders table
 */
async function runMigration() {
  let connection;
  
  try {
    console.log('🔄 Starting payment proof migration...');
    
    // Create connection with proper database name
    const dbConfig = {
      host: config.database.host,
      port: config.database.port,
      user: config.database.user,
      password: config.database.password,
      database: config.database.name
    };
    
    connection = await mysql.createConnection(dbConfig);
    
    // Check if payment_proof column already exists
    console.log('🔍 Checking if payment_proof column exists...');
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = ? 
      AND TABLE_NAME = 'orders' 
      AND COLUMN_NAME = 'payment_proof'
    `, [config.database.name]);
    
    if (columns.length === 0) {
      // Add payment_proof column
      console.log('📝 Adding payment_proof column...');
      await connection.execute(`
        ALTER TABLE orders 
        ADD COLUMN payment_proof VARCHAR(255) NULL COMMENT 'Path to payment proof file'
        AFTER payment_method
      `);
      
      console.log('✅ Successfully added payment_proof column to orders table');
    } else {
      console.log('ℹ️ payment_proof column already exists in orders table');
    }
    
    console.log('✅ Payment proof migration completed successfully!');
    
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
