const database = require("../config/database");
const { NotFoundError, ValidationError } = require("../utils/errorHandler");

class Service {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.price = parseFloat(data.price);
    this.duration = data.duration;
    this.category = data.category;
    this.image = data.image;
    this.is_active = Boolean(data.is_active);
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create new service
  static async create(serviceData) {
    const connection = await database.getPool().getConnection();

    const [result] = await connection.execute(
      `INSERT INTO services (name, description, price, duration, category, image, is_active) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        serviceData.name,
        serviceData.description || null,
        serviceData.price,
        serviceData.duration || null,
        serviceData.category || null, // Changed from 'basic' to null
        serviceData.image || null,
        serviceData.is_active !== undefined
          ? serviceData.is_active
            ? 1
            : 0
          : 1,
      ]
    );

    connection.release();
    return await this.findById(result.insertId);
  }
  // Find service by ID
  static async findById(id) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(
      "SELECT * FROM services WHERE id = ?",
      [id]
    );

    connection.release();

    if (rows.length === 0) {
      throw new NotFoundError("Service not found");
    }

    return new Service(rows[0]);
  }
  // Get all services with optional filtering
  static async findAll(options = {}) {
    const connection = await database.getPool().getConnection();
    const {
      page = 1,
      limit = 10,
      search = "",
      category = "",
      active_only = false,
    } = options;

    const offset = (page - 1) * limit;

    let query = "SELECT * FROM services WHERE 1=1";
    let countQuery = "SELECT COUNT(*) as total FROM services WHERE 1=1";
    let params = [];

    if (search) {
      query += " AND (name LIKE ? OR description LIKE ?)";
      countQuery += " AND (name LIKE ? OR description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    if (category) {
      query += " AND category = ?";
      countQuery += " AND category = ?";
      params.push(category);
    }

    if (active_only) {
      query += " AND is_active = true";
      countQuery += " AND is_active = true";
    }

    query += " ORDER BY created_at DESC LIMIT ? OFFSET ?";
    const countParams = [...params];
    params.push(limit, offset);

    const [rows] = await connection.execute(query, params);
    const [countResult] = await connection.execute(countQuery, countParams);

    connection.release();

    return {
      services: rows.map((row) => new Service(row)),
      total: countResult[0].total,
      page: parseInt(page),
      totalPages: Math.ceil(countResult[0].total / limit),
    };
  }
  // Get active services only (for public access)
  static async getActiveServices() {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(
      "SELECT * FROM services WHERE is_active = true ORDER BY name ASC"
    );

    connection.release();
    return rows.map((row) => new Service(row));
  }
  // Update service
  static async update(id, updateData) {
    const connection = await database.getPool().getConnection();

    // Build dynamic update query
    const fields = [];
    const values = [];

    if (updateData.name) {
      fields.push("name = ?");
      values.push(updateData.name);
    }

    if (updateData.description !== undefined) {
      fields.push("description = ?");
      values.push(updateData.description);
    }

    if (updateData.price !== undefined) {
      fields.push("price = ?");
      values.push(updateData.price);
    }

    if (updateData.duration !== undefined) {
      fields.push("duration = ?");
      values.push(updateData.duration);
    }
    if (updateData.category) {
      fields.push("category = ?");
      values.push(updateData.category);
    }

    if (updateData.image !== undefined) {
      fields.push("image = ?");
      values.push(updateData.image);
    }
    if (updateData.is_active !== undefined) {
      fields.push("is_active = ?");
      values.push(updateData.is_active ? 1 : 0);
    }

    if (fields.length === 0) {
      throw new ValidationError("No valid fields to update");
    }

    values.push(id);
    const [result] = await connection.execute(
      `UPDATE services SET ${fields.join(", ")} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      connection.release();
      throw new NotFoundError("Service not found");
    }

    connection.release();
    return await this.findById(id);
  }
  // Delete service
  static async delete(id) {
    const connection = await database.getPool().getConnection();

    // Check if service is used in any orders
    const [orderCheck] = await connection.execute(
      "SELECT COUNT(*) as count FROM orders WHERE service_id = ?",
      [id]
    );

    if (orderCheck[0].count > 0) {
      connection.release();
      // Don't actually delete, just deactivate
      await this.update(id, { is_active: false });
      return { message: "Service deactivated (used in existing orders)" };
    }
    const [result] = await connection.execute(
      "DELETE FROM services WHERE id = ?",
      [id]
    );

    connection.release();

    if (result.affectedRows === 0) {
      throw new NotFoundError("Service not found");
    }

    return { message: "Service deleted successfully" };
  }

  // Get service categories
  static getCategories() {
    return ["basic", "deep_clean", "repaint", "premium"];
  }
  // Service.js
  static async getPopularServices(limit = 8) {
    const conn = await database.getPool().getConnection();
    try {
      const [rows] = await conn.query(
        `
      SELECT
        s.id, s.name, s.description, s.price, s.duration, s.category, s.image, s.is_active,
        COALESCE(t_oi.oi_cnt, 0) + COALESCE(t_o.o_cnt, 0) AS order_count
      FROM services s
      LEFT JOIN (
        -- hitung dari item pesanan (multi-item)
        SELECT oi.service_id, COUNT(*) AS oi_cnt
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        -- Opsional: filter status/paid kalau diperlukan
        -- WHERE o.status NOT IN ('cancelled')
        GROUP BY oi.service_id
      ) AS t_oi ON t_oi.service_id = s.id
      LEFT JOIN (
        -- fallback untuk order lama (single-item) yang simpan service_id di orders
        SELECT o.service_id, COUNT(*) AS o_cnt
        FROM orders o
        WHERE o.service_id IS NOT NULL
        GROUP BY o.service_id
      ) AS t_o ON t_o.service_id = s.id
      WHERE s.is_active = 1
      ORDER BY order_count DESC, s.name ASC
      LIMIT ?
    `,
        [limit]
      );

      // Pastikan order_count numeric
      return rows.map((r) => ({
        ...new Service(r),
        order_count: Number(r.order_count || 0),
      }));
    } finally {
      conn.release();
    }
  }
}

module.exports = Service;
