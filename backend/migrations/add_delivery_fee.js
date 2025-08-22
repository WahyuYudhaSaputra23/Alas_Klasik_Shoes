// Migration to add delivery_fee column to orders table
const database = require('../src/config/database');

async function addDeliveryFeeColumn() {
  // Connect to database first
  await database.connect();
  const connection = await database.getPool().getConnection();
  
  try {
    // Check if column already exists
    const [columns] = await connection.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'orders' 
      AND TABLE_SCHEMA = DATABASE() 
      AND COLUMN_NAME = 'delivery_fee'
    `);
    
    if (columns.length === 0) {
      // Add delivery_fee column
      await connection.execute(`
        ALTER TABLE orders 
        ADD COLUMN delivery_fee DECIMAL(10,2) DEFAULT 0.00 COMMENT 'Delivery/pickup fee'
        AFTER total_price
      `);
      
      console.log('✅ Successfully added delivery_fee column to orders table');
    } else {
      console.log('ℹ️ delivery_fee column already exists in orders table');
    }
    
  } catch (error) {
    console.error('❌ Error adding delivery_fee column:', error);
    throw error;
  } finally {
    connection.release();
    await database.closeConnection();
  }
}

// Run migration if called directly
if (require.main === module) {
  addDeliveryFeeColumn()
    .then(() => {
      console.log('Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = addDeliveryFeeColumn;
