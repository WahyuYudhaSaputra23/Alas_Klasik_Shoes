const bcrypt = require('bcryptjs');
const database = require('../config/database');
const config = require('../config');
const { NotFoundError, ValidationError } = require('../utils/errorHandler');

class User {  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.email = data.email;
    this.password = data.password;
    this.phone = data.phone;
    this.address = data.address;
    this.profile_photo = data.profile_photo;
    this.role = data.role || 'customer';
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Hash password before saving
  static async hashPassword(password) {
    return await bcrypt.hash(password, config.security.bcryptRounds);
  }

  // Compare password
  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
  // Create new user
  static async create(userData) {
    const connection = await database.getPool().getConnection();
      // Check if email already exists
    const [existingUser] = await connection.execute(
      'SELECT email FROM users WHERE email = ?',
      [userData.email]
    );

    if (existingUser.length > 0) {
      connection.release();
      throw new ValidationError('Email already exists');
    }

    // Hash password
    const hashedPassword = await this.hashPassword(userData.password);    const [result] = await connection.execute(
      `INSERT INTO users (name, email, password, phone, address, role) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userData.name,
        userData.email,
        hashedPassword,
        userData.phone || null,
        userData.address || null,
        userData.role || 'customer'
      ]
    );

    connection.release();
    return await this.findById(result.insertId);
  }
  // Find user by ID
  static async findById(id) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(
      'SELECT * FROM users WHERE id = ?',
      [id]
    );

    connection.release();

    if (rows.length === 0) {
      throw new NotFoundError('User not found');
    }

    return new User(rows[0]);
  }
  // Find user by email
  static async findByEmail(email) {
    const connection = await database.getPool().getConnection();
    const [rows] = await connection.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    connection.release();

    if (rows.length === 0) {
      return null;
    }

    return new User(rows[0]);
  }
  // Get all users with pagination
  static async findAll(page = 1, limit = 10, search = '', role = '') {
    const connection = await database.getPool().getConnection();
    const offset = (page - 1) * limit;
    
    let query = 'SELECT * FROM users';
    let countQuery = 'SELECT COUNT(*) as total FROM users';
    let params = [];
    let whereConditions = [];

    if (search) {
      whereConditions.push('(name LIKE ? OR email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }

    if (role) {
      whereConditions.push('role = ?');
      params.push(role);
    }

    if (whereConditions.length > 0) {
      const whereClause = ' WHERE ' + whereConditions.join(' AND ');
      query += whereClause;
      countQuery += whereClause;
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [rows] = await connection.execute(query, params);
    const [countResult] = await connection.execute(countQuery, params.slice(0, -2));

    connection.release();

    return {
      users: rows.map(row => new User(row)),
      total: countResult[0].total,
      page: parseInt(page),
      totalPages: Math.ceil(countResult[0].total / limit)
    };
  }
  // Update user
  static async update(id, updateData) {
    const connection = await database.getPool().getConnection();
    
    // Build dynamic update query
    const fields = [];
    const values = [];
    
    if (updateData.name) {
      fields.push('name = ?');
      values.push(updateData.name);
    }
    
    if (updateData.email) {
      // Check if email already exists (except current user)
      const [existingUser] = await connection.execute(
        'SELECT email FROM users WHERE email = ? AND id != ?',
        [updateData.email, id]
      );      if (existingUser.length > 0) {
        connection.release();
        throw new ValidationError('Email already exists');
      }
      
      fields.push('email = ?');
      values.push(updateData.email);
    }
    
    if (updateData.password) {
      const hashedPassword = await this.hashPassword(updateData.password);
      fields.push('password = ?');
      values.push(hashedPassword);
    }
    
    if (updateData.phone !== undefined) {
      fields.push('phone = ?');
      values.push(updateData.phone);
    }
    
    if (updateData.address !== undefined) {
      fields.push('address = ?');
      values.push(updateData.address);
    }
      if (updateData.role) {
      fields.push('role = ?');
      values.push(updateData.role);
    }

    if (updateData.profile_photo !== undefined) {
      fields.push('profile_photo = ?');
      values.push(updateData.profile_photo);
    }if (fields.length === 0) {
      connection.release();
      throw new ValidationError('No valid fields to update');
    }

    values.push(id);    await connection.execute(
      `UPDATE users SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    connection.release();
    return await this.findById(id);
  }
  // Delete user
  static async delete(id) {
    const connection = await database.getPool().getConnection();
    
    const [result] = await connection.execute(
      'DELETE FROM users WHERE id = ?',
      [id]
    );

    connection.release();

    if (result.affectedRows === 0) {
      throw new NotFoundError('User not found');
    }

    return { message: 'User deleted successfully' };
  }

  // Reset user password
  static async resetPassword(userId, newPassword) {
    const connection = await database.getPool().getConnection();
    
    try {
      const hashedPassword = await this.hashPassword(newPassword);
      
      const [result] = await connection.execute(
        'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
        [hashedPassword, userId]
      );

      connection.release();

      if (result.affectedRows === 0) {
        throw new NotFoundError('User not found');
      }

      return await this.findById(userId);
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Find user by email (for password reset)
  static async findByEmailForReset(email) {
    const connection = await database.getPool().getConnection();
    
    try {
      const [rows] = await connection.execute(
        'SELECT id, name, email, role FROM users WHERE email = ? AND role IN (?, ?)',
        [email, 'customer', 'admin'] // Allow password reset for both customers and admins
      );

      connection.release();

      if (rows.length === 0) {
        return null;
      }

      return {
        id: rows[0].id,
        name: rows[0].name,
        email: rows[0].email,
        role: rows[0].role
      };
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Convert to JSON (exclude password)
  toJSON() {
    const { password, ...userWithoutPassword } = this;
    return userWithoutPassword;
  }
}

module.exports = User;
