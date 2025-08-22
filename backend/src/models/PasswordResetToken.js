const crypto = require('crypto');
const database = require('../config/database');
const { ValidationError, NotFoundError } = require('../utils/errorHandler');

class PasswordResetToken {
  constructor(data) {
    this.id = data.id;
    this.user_id = data.user_id;
    this.token = data.token;
    this.expires_at = data.expires_at;
    this.used = data.used;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Generate a secure random token
  static generateToken() {
    return crypto.randomBytes(32).toString('hex');
  }

  // Create a new password reset token
  static async create(userId) {
    const connection = await database.getPool().getConnection();
    
    try {
      // Delete any existing unused tokens for this user
      await connection.execute(
        'DELETE FROM password_reset_tokens WHERE user_id = ? AND used = FALSE',
        [userId]
      );

      const token = this.generateToken();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

      console.log('Creating new reset token:', token.substring(0, 8) + '...', 'for user:', userId);
      console.log('Token expires at (local):', expiresAt);
      console.log('Current time (local):', new Date());

      const [result] = await connection.execute(
        `INSERT INTO password_reset_tokens (user_id, token, expires_at) 
         VALUES (?, ?, ?)`,
        [userId, token, expiresAt]
      );

      connection.release();
      return await this.findById(result.insertId);
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Find token by ID
  static async findById(id) {
    const connection = await database.getPool().getConnection();
    
    try {
      const [rows] = await connection.execute(
        'SELECT * FROM password_reset_tokens WHERE id = ?',
        [id]
      );

      connection.release();

      if (rows.length === 0) {
        return null;
      }

      return new PasswordResetToken(rows[0]);
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Find a valid token (not used and not expired)
  static async findValidToken(token) {
    const connection = await database.getPool().getConnection();
    
    try {
      console.log('Searching for token in database:', token ? token.substring(0, 8) + '...' : 'undefined');
      
      // First, let's see if the token exists at all
      const [allTokenRows] = await connection.execute(
        `SELECT prt.*, u.email, u.name, 
                prt.used, 
                prt.expires_at, 
                NOW() as current_db_time,
                (prt.expires_at > NOW()) as is_not_expired
         FROM password_reset_tokens prt 
         JOIN users u ON prt.user_id = u.id
         WHERE prt.token = ?`,
        [token]
      );

      console.log('Token search results:', {
        found: allTokenRows.length > 0,
        tokenData: allTokenRows.length > 0 ? {
          used: allTokenRows[0].used,
          expires_at: allTokenRows[0].expires_at,
          current_db_time: allTokenRows[0].current_db_time,
          is_not_expired: allTokenRows[0].is_not_expired
        } : null
      });

      const [rows] = await connection.execute(
        `SELECT prt.*, u.email, u.name 
         FROM password_reset_tokens prt 
         JOIN users u ON prt.user_id = u.id
         WHERE prt.token = ? AND prt.used = FALSE AND prt.expires_at > NOW()`,
        [token]
      );

      connection.release();

      if (rows.length === 0) {
        console.log('No valid token found (either used, expired, or not exists)');
        return null;
      }

      console.log('Valid token found for user:', rows[0].email);
      const tokenData = new PasswordResetToken(rows[0]);
      tokenData.user = {
        email: rows[0].email,
        name: rows[0].name
      };

      return tokenData;
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Mark token as used
  static async markAsUsed(token) {
    const connection = await database.getPool().getConnection();
    
    try {
      const [result] = await connection.execute(
        'UPDATE password_reset_tokens SET used = TRUE WHERE token = ?',
        [token]
      );

      connection.release();
      return result.affectedRows > 0;
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Clean up expired tokens (can be called periodically)
  static async cleanupExpired() {
    const connection = await database.getPool().getConnection();
    
    try {
      const [result] = await connection.execute(
        'DELETE FROM password_reset_tokens WHERE expires_at < NOW()'
      );

      connection.release();
      return result.affectedRows;
    } catch (error) {
      connection.release();
      throw error;
    }
  }

  // Convert to JSON
  toJSON() {
    return {
      id: this.id,
      user_id: this.user_id,
      expires_at: this.expires_at,
      used: this.used,
      created_at: this.created_at,
      updated_at: this.updated_at
      // Note: We don't expose the actual token for security
    };
  }
}

module.exports = PasswordResetToken;
