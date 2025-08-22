const database = require("../config/database");
const { NotFoundError, ValidationError } = require("../utils/errorHandler");
const OrderItem = require("./OrderItem");

class Order {
  constructor(data) {
    this.id = data.id;
    this.order_number = data.order_number;
    this.customer_name = data.customer_name;
    this.customer_email = data.customer_email;
    this.customer_phone = data.customer_phone;
    this.customer_address = data.customer_address;
    this.service_id = data.service_id;
    this.shoe_type = data.shoe_type;
    this.shoe_brand = data.shoe_brand;
    this.shoe_color = data.shoe_color;
    this.perfume_type = data.perfume_type;
    this.special_notes = data.special_notes;
    this.status = data.status;
    this.payment_status = data.payment_status;
    this.payment_method = data.payment_method;
    this.payment_proof = data.payment_proof;
    this.total_price = parseFloat(data.total_price);
    this.delivery_fee = parseFloat(data.delivery_fee || 0);
    this.pickup_date = data.pickup_date;
    this.pickup_time_slot = data.pickup_time_slot;
    this.completion_date = data.completion_date;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    // Service details (if joined)
    this.service_name = data.service_name;
    this.service_category = data.service_category;
    this.service_duration = data.service_duration;
  }

  // Generate unique order number
  static generateOrderNumber() {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.random().toString(36).substr(2, 3).toUpperCase();
    return `#${timestamp}${random}`;
  } // Create new order with items
  static async create(orderData) {
    const connection = await database.getPool().getConnection();

    try {
      await connection.beginTransaction();

      // Generate unique order number
      let orderNumber;
      let isUnique = false;

      while (!isUnique) {
        orderNumber = this.generateOrderNumber();
        const [existing] = await connection.execute(
          "SELECT order_number FROM orders WHERE order_number = ?",
          [orderNumber]
        );
        isUnique = existing.length === 0;
      } // Calculate estimated completion (3 days from now as default)
      const estimatedCompletion = new Date();
      estimatedCompletion.setDate(estimatedCompletion.getDate() + 3);

      // Determine service_id for the order record
      let orderServiceId = null;
      if (
        orderData.items &&
        Array.isArray(orderData.items) &&
        orderData.items.length > 0
      ) {
        // For multiple items, set service_id to null since we're using order_items table
        orderServiceId = null;
      } else if (orderData.service_id) {
        // Single item mode - use the provided service_id
        orderServiceId = orderData.service_id;
      }

      // Create the order (without service-specific fields for backward compatibility)
      const [result] = await connection.execute(
        `INSERT INTO orders (
    order_number, customer_name, customer_email, customer_phone, customer_address,
    service_id, shoe_type, shoe_brand, shoe_color, perfume_type, special_notes,
    status, payment_status, payment_method, payment_proof, total_price, delivery_fee,
    pickup_date, pickup_time_slot, completion_date
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderNumber,
          orderData.customer_name,
          orderData.customer_email || null,
          orderData.customer_phone,
          orderData.customer_address || null,
          orderServiceId, // null untuk multi-item, atau service_id
          orderData.shoe_type || "shoes",
          orderData.shoe_brand || null,
          orderData.shoe_color || null,
          orderData.perfume_type || null,
          orderData.special_notes || null,
          orderData.status || "pending",
          orderData.payment_status || "unpaid",
          orderData.payment_method || null,
          orderData.payment_proof || null,
          orderData.total_price,
          orderData.delivery_fee || 0,
          orderData.pickup_date || null,
          orderData.pickup_time_slot || null, // << nilai slot ikut tersimpan
          orderData.completion_date || null,
        ]
      );

      const orderId = result.insertId; // Create order items if provided
      if (orderData.items && Array.isArray(orderData.items)) {
        for (const item of orderData.items) {
          await connection.execute(
            `INSERT INTO order_items (order_id, service_id, perfume_type, special_notes, price)
             VALUES (?, ?, ?, ?, ?)`,
            [
              orderId,
              item.service_id,
              item.perfume_type || null,
              item.special_notes || null,
              item.price,
            ]
          );
        }
        // Mirror parfum & catatan dari item pertama ke tabel orders (kompatibilitas lama)
        if (orderData.items && orderData.items.length > 0) {
          const first = orderData.items[0] || {};
          await connection.execute(
            "UPDATE orders SET perfume_type = ?, special_notes = ? WHERE id = ?",
            [first.perfume_type ?? null, first.special_notes ?? null, orderId]
          );
        }

        // Mirror service_id dari item pertama ke header orders (opsional/kompatibilitas)
        if (orderData.items && orderData.items.length > 0) {
          const first = orderData.items[0] || {};
          await connection.execute(
            "UPDATE orders SET service_id = ? WHERE id = ?",
            [first.service_id ?? null, orderId]
          );
        }
      } else if (orderData.service_id) {
        // Backward compatibility: create single item from order data
        await connection.execute(
          `INSERT INTO order_items (order_id, service_id, perfume_type, special_notes, price)
           VALUES (?, ?, ?, ?, ?)`,
          [
            orderId,
            orderData.service_id,
            orderData.perfume_type || null,
            orderData.special_notes || null,
            orderData.total_price - (orderData.delivery_fee || 0),
          ]
        );
      }

      await connection.commit();
      connection.release();

      return await this.findById(orderId);
    } catch (error) {
      await connection.rollback();
      connection.release();
      throw error;
    }
  } // Find order by ID with service details and items
  static async findById(id) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(
      `
      SELECT o.*, s.name as service_name, s.category as service_category, s.duration as service_duration
      FROM orders o
      LEFT JOIN services s ON o.service_id = s.id      WHERE o.id = ?
    `,
      [id]
    );

    if (rows.length === 0) {
      connection.release();
      throw new NotFoundError("Order not found");
    }

    connection.release();
    const order = new Order(rows[0]);

    // Load order items
    order.items = await OrderItem.findByOrderId(id);

    return order;
  } // Find order by order number
  static async findByOrderNumber(orderNumber) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(
      `
      SELECT o.*, s.name as service_name, s.category as service_category, s.duration as service_duration
      FROM orders o
      LEFT JOIN services s ON o.service_id = s.id      WHERE o.order_number = ?
    `,
      [orderNumber]
    );

    if (rows.length === 0) {
      connection.release();
      throw new NotFoundError("Order not found");
    }

    connection.release();
    const order = new Order(rows[0]);

    // Load order items
    order.items = await OrderItem.findByOrderId(order.id);
    return order;
  }

  // Find orders by customer email
  static async findByCustomerEmail(email, options = {}) {
    const { page = 1, limit = 10, status = "" } = options;
    const offset = (page - 1) * limit;

    const connection = await database.getPool().getConnection();

    let query = `
      SELECT o.*, s.name as service_name, s.category as service_category, s.duration as service_duration
      FROM orders o
      LEFT JOIN services s ON o.service_id = s.id
      WHERE o.customer_email = ?
    `;

    let countQuery =
      "SELECT COUNT(*) as total FROM orders o WHERE o.customer_email = ?";
    const params = [email];

    if (status) {
      query += " AND o.status = ?";
      countQuery += " AND o.status = ?";
      params.push(status);
    }

    query += " ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
    const countParams = [...params];
    params.push(limit, offset);

    const [rows] = await connection.execute(query, params);
    const [countResult] = await connection.execute(countQuery, countParams);

    // Load order items for each order
    const orders = [];
    for (const row of rows) {
      const order = new Order(row);
      order.items = await OrderItem.findByOrderId(order.id);
      orders.push(order);
    }
    connection.release();

    return {
      orders: orders,
      total: countResult[0].total,
      page: parseInt(page),
      totalPages: Math.ceil(countResult[0].total / limit),
    };
  }

  // Get all orders with filtering and pagination
  static async findAll(options = {}) {
    const connection = await database.getPool().getConnection();
    const {
      page = 1,
      limit = 10,
      search = "",
      status = "",
      payment_status = "",
      customer_phone = "",
      start_date = "",
      end_date = "",
    } = options;

    const offset = (page - 1) * limit;
    let query = `
      SELECT o.*, s.name as service_name, s.category as service_category, s.duration as service_duration
      FROM orders o
      LEFT JOIN services s ON o.service_id = s.id
      WHERE 1=1
    `;
    let countQuery = "SELECT COUNT(*) as total FROM orders o WHERE 1=1";
    let params = [];

    if (search) {
      query +=
        " AND (o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)";
      countQuery +=
        " AND (o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)";
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status) {
      query += " AND o.status = ?";
      countQuery += " AND o.status = ?";
      params.push(status);
    }

    if (payment_status) {
      query += " AND o.payment_status = ?";
      countQuery += " AND o.payment_status = ?";
      params.push(payment_status);
    }

    if (customer_phone) {
      query += " AND o.customer_phone = ?";
      countQuery += " AND o.customer_phone = ?";
      params.push(customer_phone);
    }
    if (start_date) {
      query += " AND DATE(o.created_at) >= ?";
      countQuery += " AND DATE(o.created_at) >= ?";
      params.push(start_date);
    }

    if (end_date) {
      query += " AND DATE(o.created_at) <= ?";
      countQuery += " AND DATE(o.created_at) <= ?";
      params.push(end_date);
    }

    query += " ORDER BY o.created_at DESC LIMIT ? OFFSET ?";
    const countParams = [...params];
    params.push(limit, offset);
    const [rows] = await connection.execute(query, params);
    const [countResult] = await connection.execute(countQuery, countParams);

    connection.release();

    // Load order items for each order
    const ordersWithItems = await Promise.all(
      rows.map(async (orderRow) => {
        const order = new Order(orderRow);
        order.items = await OrderItem.findByOrderId(order.id);
        return order;
      })
    );

    return {
      orders: ordersWithItems,
      total: countResult[0].total,
      page: parseInt(page),
      totalPages: Math.ceil(countResult[0].total / limit),
    };
  }
  // Update order
  static async update(id, updateData) {
    const connection = await database.getPool().getConnection();

    // Build dynamic update query
    const fields = [];
    const values = [];
    const allowedFields = [
      "customer_name",
      "customer_phone",
      "customer_address",
      "service_id",
      "shoe_brand",
      "shoe_color",
      "shoe_size",
      "perfume_type",
      "special_notes",
      "status",
      "payment_status",
      "payment_method",
      "payment_proof",
      "total_price",
      "delivery_fee",
      "pickup_time_slot",
      "completion_date",
      "estimated_completion",
    ];
    allowedFields.forEach((field) => {
      if (updateData.hasOwnProperty(field)) {
        fields.push(`${field} = ?`);
        values.push(updateData[field]);
      }
    });

    if (fields.length === 0) {
      throw new ValidationError("No valid fields to update");
    }

    values.push(id);

    const [result] = await connection.execute(
      `UPDATE orders SET ${fields.join(", ")} WHERE id = ?`,
      values
    );
    if (result.affectedRows === 0) {
      connection.release();
      throw new NotFoundError("Order not found");
    }

    connection.release();
    return await this.findById(id);
  }

  // Update order status only
  static async updateStatus(id, status) {
    const update = { status };
    if (status === "completed") {
      update.completion_date = new Date();
    }
    return await this.update(id, update);
  }

  // Update payment status only
  static async updatePaymentStatus(id, paymentStatus) {
    return await this.update(id, { payment_status: paymentStatus });
  }
  // Delete order
  static async delete(id) {
    const connection = await database.getPool().getConnection();

    const [result] = await connection.execute(
      "DELETE FROM orders WHERE id = ?",
      [id]
    );
    if (result.affectedRows === 0) {
      connection.release();
      throw new NotFoundError("Order not found");
    }

    connection.release();
    return { message: "Order deleted successfully" };
  } // Get order statistics
  static async getStatistics() {
    const connection = await database.getPool().getConnection();

    const [stats] = await connection.execute(`
      SELECT 
        COUNT(*) as total_orders,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders,
        COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders,
        COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as paid_orders,
        SUM(CASE WHEN payment_status = 'paid' THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as total_revenue,
        AVG(total_price + COALESCE(delivery_fee, 0)) as average_order_value,
        -- Today's revenue (order price + delivery fee)
        SUM(CASE WHEN payment_status = 'paid' AND DATE(created_at) = CURDATE() THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as today_revenue,
        -- This week's revenue (Monday to Sunday)
        SUM(CASE WHEN payment_status = 'paid' AND YEARWEEK(created_at, 1) = YEARWEEK(CURDATE(), 1) THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as weekly_revenue,
        -- This month's revenue
        SUM(CASE WHEN payment_status = 'paid' AND YEAR(created_at) = YEAR(CURDATE()) AND MONTH(created_at) = MONTH(CURDATE()) THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as monthly_revenue
      FROM orders
    `);

    connection.release();
    return stats[0];
  } // Get orders trend for last 7 days
  static async getOrdersTrend(days = 7) {
    const connection = await database.getPool().getConnection();

    const [trend] = await connection.execute(
      `
      SELECT 
        DATE(created_at) as date,
        COUNT(*) as order_count,
        SUM(CASE WHEN payment_status = 'paid' THEN (total_price + COALESCE(delivery_fee, 0)) ELSE 0 END) as revenue
      FROM orders 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `,
      [days]
    );

    connection.release();
    return trend;
  }
  // Get status options
  static getStatusOptions() {
    return [
      "pending",
      "pickup",
      "processing",
      "qc",
      "siap_dikirim",
      "completed",
      "cancelled",
    ];
  }

  // Get payment status options
  static getPaymentStatusOptions() {
    return ["unpaid", "pending_verification", "paid"];
  }
}

module.exports = Order;
