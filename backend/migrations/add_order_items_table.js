const database = require('../src/config/database');

const addOrderItemsTable = async () => {
  try {
    // Initialize database connection
    await database.connect();
    const pool = database.getPool();

    console.log('Creating order_items table...');
    
    // Create order_items table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS order_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        service_id INT NOT NULL,
        perfume_type VARCHAR(50),
        special_notes TEXT,
        price DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT
      )
    `);

    console.log('✅ order_items table created successfully');
    
    // Migrate existing orders to order_items
    console.log('Migrating existing orders to order_items...');
    
    // Get all existing orders
    const [existingOrders] = await pool.execute(`
      SELECT id, service_id, perfume_type, special_notes, total_price, delivery_fee 
      FROM orders 
      WHERE service_id IS NOT NULL
    `);

    // Insert order items for existing orders
    for (const order of existingOrders) {
      // Calculate actual service price (total_price - delivery_fee)
      const servicePrice = order.total_price - (order.delivery_fee || 0);
      
      await pool.execute(`
        INSERT INTO order_items (order_id, service_id, perfume_type, special_notes, price)
        VALUES (?, ?, ?, ?, ?)
      `, [
        order.id,
        order.service_id,
        order.perfume_type,
        order.special_notes,
        servicePrice
      ]);
    }

    console.log(`✅ Migrated ${existingOrders.length} existing orders to order_items`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
};

module.exports = addOrderItemsTable;

if (require.main === module) {
  addOrderItemsTable()
    .then(() => {
      console.log('✅ Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}
