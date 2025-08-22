const mysql = require('mysql2/promise');
const config = require('../src/config/index.js');

async function runMigration() {
  let connection;
  
  try {
    console.log('🔄 Starting payment method migration...');
    
    // Create connection with proper database name
    const dbConfig = {
      host: config.database.host,
      port: config.database.port,
      user: config.database.user,
      password: config.database.password,
      database: config.database.name
    };
    
    connection = await mysql.createConnection(dbConfig);
    
    // Add payment_method column
    console.log('📝 Adding payment_method column...');
    await connection.execute(`
      ALTER TABLE orders 
      ADD COLUMN IF NOT EXISTS payment_method ENUM('cash', 'transfer', 'qris', 'ewallet') DEFAULT 'cash' 
      AFTER payment_status
    `);
    
    console.log('✅ Payment method migration completed successfully!');
    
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
