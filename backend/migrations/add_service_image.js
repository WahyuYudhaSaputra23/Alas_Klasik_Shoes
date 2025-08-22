const database = require('../src/config/database');

async function addImageToServices() {
  // Initialize database connection first
  await database.connect();
  
  const connection = await database.getPool().getConnection();
  
  try {
    // Add image column to services table
    await connection.execute(`
      ALTER TABLE services 
      ADD COLUMN image VARCHAR(255) NULL AFTER category
    `);
    
    console.log('Successfully added image column to services table');
  } catch (error) {
    console.error('Error adding image column:', error);
    throw error;
  } finally {
    connection.release();
    await database.closeConnection();
  }
}

// Run migration if called directly
if (require.main === module) {
  addImageToServices()
    .then(() => {
      console.log('Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Migration failed:', error);
      process.exit(1);
    });
}

module.exports = addImageToServices;