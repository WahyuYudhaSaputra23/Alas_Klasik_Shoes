const database = require('../config/database');
const { NotFoundError, ValidationError } = require('../utils/errorHandler');

class OrderItem {
  constructor(data) {
    this.id = data.id;
    this.order_id = data.order_id;
    this.service_id = data.service_id;
    this.perfume_type = data.perfume_type;
    this.special_notes = data.special_notes;
    this.price = parseFloat(data.price);
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Service details (if joined)
    this.service_name = data.service_name;
    this.service_category = data.service_category;
    this.service_duration = data.service_duration;
  }

  // Create new order item
  static async create(itemData) {
    const connection = await database.getPool().getConnection();
    
    const [result] = await connection.execute(
      `INSERT INTO order_items (
        order_id, service_id, perfume_type, special_notes, price
      ) VALUES (?, ?, ?, ?, ?)`,
      [
        itemData.order_id,
        itemData.service_id,
        itemData.perfume_type || null,
        itemData.special_notes || null,
        itemData.price
      ]
    );

    connection.release();
    return await this.findById(result.insertId);
  }

  // Find order item by ID
  static async findById(id) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(`
      SELECT oi.*, s.name as service_name, s.category as service_category, s.duration as service_duration
      FROM order_items oi
      LEFT JOIN services s ON oi.service_id = s.id
      WHERE oi.id = ?
    `, [id]);

    if (rows.length === 0) {
      connection.release();
      throw new NotFoundError('Order item not found');
    }

    connection.release();
    return new OrderItem(rows[0]);
  }

  // Find all items for an order
  static async findByOrderId(orderId) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(`
      SELECT oi.*, s.name as service_name, s.category as service_category, s.duration as service_duration
      FROM order_items oi
      LEFT JOIN services s ON oi.service_id = s.id
      WHERE oi.order_id = ?
      ORDER BY oi.created_at ASC
    `, [orderId]);

    connection.release();
    return rows.map(row => new OrderItem(row));
  }

  // Update order item
  static async update(id, updateData) {
    const connection = await database.getPool().getConnection();
    
    const updateFields = [];
    const updateValues = [];
    
    // Build dynamic update query
    const allowedFields = ['service_id', 'perfume_type', 'special_notes', 'price'];
    
    allowedFields.forEach(field => {
      if (updateData.hasOwnProperty(field)) {
        updateFields.push(`${field} = ?`);
        updateValues.push(updateData[field]);
      }
    });
    
    if (updateFields.length === 0) {
      connection.release();
      throw new ValidationError('No valid fields to update');
    }
    
    updateFields.push('updated_at = CURRENT_TIMESTAMP');
    updateValues.push(id);
    
    const query = `UPDATE order_items SET ${updateFields.join(', ')} WHERE id = ?`;
    
    const [result] = await connection.execute(query, updateValues);
    
    if (result.affectedRows === 0) {
      connection.release();
      throw new NotFoundError('Order item not found');
    }
    
    connection.release();
    return await this.findById(id);
  }

  // Delete order item
  static async delete(id) {
    const connection = await database.getPool().getConnection();
    
    const [result] = await connection.execute(
      'DELETE FROM order_items WHERE id = ?',
      [id]
    );
    
    if (result.affectedRows === 0) {
      connection.release();
      throw new NotFoundError('Order item not found');
    }
    
    connection.release();
    return true;
  }

  // Delete all items for an order
  static async deleteByOrderId(orderId) {
    const connection = await database.getPool().getConnection();
    
    const [result] = await connection.execute(
      'DELETE FROM order_items WHERE order_id = ?',
      [orderId]
    );
    
    connection.release();
    return result.affectedRows;
  }

  // Calculate total price for all items in an order
  static async calculateOrderTotal(orderId) {
    const connection = await database.getPool().getConnection();
    
    const [rows] = await connection.execute(
      'SELECT SUM(price) as total FROM order_items WHERE order_id = ?',
      [orderId]
    );
    
    connection.release();
    return parseFloat(rows[0].total || 0);
  }
}

module.exports = OrderItem;
