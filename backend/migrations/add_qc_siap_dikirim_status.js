const mysql = require('mysql2/promise');
const config = require('../src/config/index.js');

async function runMigration() {
  let connection;
  
  try {
    console.log('🔄 Starting add QC and Siap Dikirim status migration...');
    
    // Create connection with proper database name
    const dbConfig = {
      host: config.database.host,
      port: config.database.port,
      user: config.database.user,
      password: config.database.password,
      database: config.database.name
    };
    
    connection = await mysql.createConnection(dbConfig);
    
    // Update status ENUM to include QC and Siap Dikirim status
    console.log('📝 Updating status ENUM to include QC and Siap Dikirim...');
    await connection.execute(`
      ALTER TABLE orders 
      MODIFY COLUMN status ENUM('pending', 'pickup', 'processing', 'qc', 'siap_dikirim', 'completed', 'cancelled') DEFAULT 'pending'
    `);
    
    console.log('✅ Status ENUM updated successfully!');
    console.log('📋 Available status values: pending, pickup, processing, qc, siap_dikirim, completed, cancelled');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  runMigration()
    .then(() => {
      console.log('✅ Migration completed successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}

module.exports = runMigration;
