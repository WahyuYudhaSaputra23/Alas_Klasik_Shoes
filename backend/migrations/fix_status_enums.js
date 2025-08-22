const mysql = require('mysql2/promise');
const config = require('../src/config/index.js');

async function runMigration() {
  let connection;
  
  try {
    console.log('🔄 Starting status enums fix migration...');
    
    // Create connection with proper database name
    const dbConfig = {
      host: config.database.host,
      port: config.database.port,
      user: config.database.user,
      password: config.database.password,
      database: config.database.name
    };
    
    connection = await mysql.createConnection(dbConfig);
    
    // Update status ENUM to include all status values we use in the app
    console.log('📝 Updating status ENUM...');
    await connection.execute(`
      ALTER TABLE orders 
      MODIFY COLUMN status ENUM('pending', 'pickup', 'processing', 'completed', 'cancelled') DEFAULT 'pending'
    `);
    
    // Update payment_status ENUM to match what we use in the app
    console.log('📝 Updating payment_status ENUM...');
    await connection.execute(`
      ALTER TABLE orders 
      MODIFY COLUMN payment_status ENUM('unpaid', 'pending_verification', 'paid') DEFAULT 'unpaid'
    `);
    
    // Update any existing 'in_progress' records to 'processing'
    console.log('🔄 Converting existing in_progress to processing...');
    const [result1] = await connection.execute(`
      UPDATE orders SET status = 'processing' WHERE status = 'in_progress'
    `);
    console.log(`✅ Updated ${result1.affectedRows} records with in_progress status`);
    
    // Update any existing 'pending' payment status to 'unpaid'
    console.log('🔄 Converting existing pending payment status to unpaid...');
    const [result2] = await connection.execute(`
      UPDATE orders SET payment_status = 'unpaid' WHERE payment_status = 'pending'
    `);
    console.log(`✅ Updated ${result2.affectedRows} records with pending payment status`);
    
    // Update any existing 'partial' payment status to 'pending_verification'
    console.log('🔄 Converting existing partial payment status to pending_verification...');
    const [result3] = await connection.execute(`
      UPDATE orders SET payment_status = 'pending_verification' WHERE payment_status = 'partial'
    `);
    console.log(`✅ Updated ${result3.affectedRows} records with partial payment status`);
    
    console.log('✅ Status enums fix migration completed successfully!');
    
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
