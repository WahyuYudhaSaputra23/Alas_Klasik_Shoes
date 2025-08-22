const database = require('../src/config/database');

const makeServiceIdNullable = async () => {
  try {
    // Initialize database connection
    await database.connect();
    const pool = database.getPool();

    console.log('Making service_id nullable in orders table...');
    
    // First, drop the foreign key constraint
    try {
      await pool.execute(`
        ALTER TABLE orders 
        DROP FOREIGN KEY orders_ibfk_1
      `);
      console.log('✅ Dropped foreign key constraint');
    } catch (error) {
      // Foreign key might have different name, try to find it
      console.log('Trying to find foreign key constraint name...');
      const [constraints] = await pool.execute(`
        SELECT CONSTRAINT_NAME 
        FROM information_schema.KEY_COLUMN_USAGE 
        WHERE TABLE_SCHEMA = DATABASE() 
        AND TABLE_NAME = 'orders' 
        AND COLUMN_NAME = 'service_id' 
        AND REFERENCED_TABLE_NAME IS NOT NULL
      `);
      
      if (constraints.length > 0) {
        const constraintName = constraints[0].CONSTRAINT_NAME;
        await pool.execute(`ALTER TABLE orders DROP FOREIGN KEY ${constraintName}`);
        console.log(`✅ Dropped foreign key constraint: ${constraintName}`);
      } else {
        console.log('No foreign key constraint found, continuing...');
      }
    }

    // Make service_id nullable
    await pool.execute(`
      ALTER TABLE orders 
      MODIFY COLUMN service_id INT NULL
    `);
    console.log('✅ Made service_id nullable');

    // Add foreign key constraint back with nullable column
    await pool.execute(`
      ALTER TABLE orders 
      ADD CONSTRAINT fk_orders_service_id 
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
    `);
    console.log('✅ Added foreign key constraint back');

    console.log('✅ Migration completed successfully');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
};

module.exports = makeServiceIdNullable;

if (require.main === module) {
  makeServiceIdNullable()
    .then(() => {
      console.log('✅ Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}
