const database = require('../src/config/database');

/**
 * Migration to add perfume_type column to orders table
 */
async function addPerfumeTypeColumn() {
  try {
    await database.connect();
    const pool = database.getPool();
    
    // Check if column already exists
    const [columns] = await pool.execute(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() 
      AND TABLE_NAME = 'orders' 
      AND COLUMN_NAME = 'perfume_type'
    `);
    
    if (columns.length === 0) {
      // Add perfume_type column after shoe_color
      await pool.execute(`
        ALTER TABLE orders 
        ADD COLUMN perfume_type VARCHAR(50) AFTER shoe_color
      `);
      console.log('✅ Successfully added perfume_type column to orders table');
    } else {
      console.log('ℹ️ perfume_type column already exists in orders table');
    }
    
  } catch (error) {
    console.error('❌ Failed to add perfume_type column:', error.message);
    throw error;
  } finally {
    await database.closeConnection();
  }
}

// Run migration if called directly
if (require.main === module) {
  addPerfumeTypeColumn()
    .then(() => {
      console.log('Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { addPerfumeTypeColumn };
