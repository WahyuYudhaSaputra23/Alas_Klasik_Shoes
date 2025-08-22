const database = require('../src/config/database');

async function makeCategoryOptional() {
  // Initialize database connection first
  await database.connect();
  
  const connection = await database.getPool().getConnection();
  
  try {
    // First, let's check the current schema
    const [columns] = await connection.execute(`
      DESCRIBE services
    `);
    
    console.log('Current services table schema:');
    columns.forEach(col => {
      console.log(`${col.Field}: ${col.Type} ${col.Null} ${col.Default}`);
    });
    
    // Modify category column to be optional and allow any string
    await connection.execute(`
      ALTER TABLE services 
      MODIFY COLUMN category VARCHAR(50) NULL DEFAULT NULL
    `);
    
    console.log('Successfully modified category column to be optional VARCHAR(50)');
    
    // Update existing rows with NULL category to have a default value if needed
    await connection.execute(`
      UPDATE services 
      SET category = NULL 
      WHERE category IN ('cleaning', 'repair', 'restoration', 'maintenance')
    `);
    
    console.log('Updated existing category values to NULL');
    
  } catch (error) {
    console.error('Error modifying category column:', error);
    throw error;
  } finally {
    connection.release();
    await database.closeConnection();
  }
}

// Run migration if called directly
if (require.main === module) {
  makeCategoryOptional()
    .then(() => {
      console.log('Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = makeCategoryOptional;
