const { getConnection, sql } = require('../config/database');
const { ERROR_MESSAGES, USER_STATUS, USER_ROLES } = require('../constants/enums');
const bcrypt = require('bcryptjs');

class AdminUserService {
  /**
   * Get all users with filter
   */
  static async getAllUsers(filter = {}) {
    try {
      const connection = getConnection();

      let query = `
        SELECT id, name, phone, role, status, created_at, last_login
        FROM Users
        WHERE 1=1
      `;

      const request = connection.request();

      if (filter.role) {
        query += ' AND role = @role';
        request.input('role', sql.NVarChar, filter.role);
      }

      if (filter.status) {
        query += ' AND status = @status';
        request.input('status', sql.NVarChar, filter.status);
      }

      if (filter.searchText) {
        query += ' AND (name LIKE @searchText OR phone LIKE @searchText)';
        request.input('searchText', sql.NVarChar, `%${filter.searchText}%`);
      }

      query += ' ORDER BY created_at DESC';

      const result = await request.query(query);

      return {
        success: true,
        data: result.recordset
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get user by ID
   */
  static async getUserById(user_id) {
    try {
      if (!user_id || isNaN(user_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      const result = await connection.request()
        .input('id', sql.Int, user_id)
        .query(`
          SELECT id, name, phone, role, status, created_at, updated_at, last_login
          FROM Users
          WHERE id = @id
        `);

      if (result.recordset.length === 0) {
        throw new Error('User not found');
      }

      return {
        success: true,
        data: result.recordset[0]
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Lock user account
   */
  static async lockUser(user_id, reason = '') {
    try {
      if (!user_id || isNaN(user_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify user exists
      const user = await connection.request()
        .input('id', sql.Int, user_id)
        .query('SELECT id FROM Users WHERE id = @id');

      if (user.recordset.length === 0) {
        throw new Error('User not found');
      }

      // Lock user
      await connection.request()
        .input('id', sql.Int, user_id)
        .input('status', sql.NVarChar, USER_STATUS.LOCKED)
        .query('UPDATE Users SET status = @status WHERE id = @id');

      return {
        success: true,
        message: 'User account locked successfully',
        data: { id: user_id, status: USER_STATUS.LOCKED, reason }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Unlock user account
   */
  static async unlockUser(user_id) {
    try {
      if (!user_id || isNaN(user_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify user exists
      const user = await connection.request()
        .input('id', sql.Int, user_id)
        .query('SELECT id FROM Users WHERE id = @id');

      if (user.recordset.length === 0) {
        throw new Error('User not found');
      }

      // Unlock user
      await connection.request()
        .input('id', sql.Int, user_id)
        .input('status', sql.NVarChar, USER_STATUS.ACTIVE)
        .query('UPDATE Users SET status = @status WHERE id = @id');

      return {
        success: true,
        message: 'User account unlocked successfully',
        data: { id: user_id, status: USER_STATUS.ACTIVE }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Delete user
   */
  static async deleteUser(user_id) {
    try {
      if (!user_id || isNaN(user_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify user exists
      const user = await connection.request()
        .input('id', sql.Int, user_id)
        .query('SELECT id FROM Users WHERE id = @id');

      if (user.recordset.length === 0) {
        throw new Error('User not found');
      }

      // Delete user (cascade will handle related records)
      await connection.request()
        .input('id', sql.Int, user_id)
        .query('DELETE FROM Users WHERE id = @id');

      return {
        success: true,
        message: 'User deleted successfully'
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get all barbers
   */
  static async getAllBarbers(filter = {}) {
  try {
    const connection = getConnection();

    let query = `
      SELECT
        id,
        name,
        experience,
        rating,
        tier,
        is_active,
        (SELECT COUNT(*) FROM Bookings WHERE barber_id = Barbers.id) as total_bookings,
        (SELECT COUNT(*) FROM Bookings WHERE barber_id = Barbers.id AND status = 'COMPLETED') as completed_bookings,
        created_at
      FROM Barbers
      WHERE 1=1
    `;

    const request = connection.request();

    if (filter.tier) {
      query += ' AND tier = @tier';
      request.input('tier', sql.NVarChar, filter.tier);
    }

    if (filter.is_active !== undefined) {
      query += ' AND is_active = @is_active';
      request.input('is_active', sql.Bit, filter.is_active ? 1 : 0);
    }

    if (filter.searchText) {
      query += ' AND name LIKE @searchText';
      request.input('searchText', sql.NVarChar, `%${filter.searchText}%`);
    }

    query += ' ORDER BY rating DESC, created_at DESC';

    const result = await request.query(query);

    return {
      success: true,
      data: result.recordset
    };

  } catch (error) {
    throw new Error(error.message);
  }
}

  /**
   * Ban/Deactivate barber
   */
  static async deactivateBarber(barber_id, reason = '') {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify barber exists
      const barber = await connection.request()
        .input('id', sql.Int, barber_id)
        .query('SELECT id FROM Barbers WHERE id = @id');

      if (barber.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.BARBER_NOT_FOUND);
      }

      // Deactivate barber
      await connection.request()
        .input('id', sql.Int, barber_id)
        .input('is_active', sql.Bit, 0)
        .query('UPDATE Barbers SET is_active = @is_active WHERE id = @id');

      return {
        success: true,
        message: 'Barber deactivated successfully',
        data: { id: barber_id, is_active: false, reason }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Activate barber
   */
  static async activateBarber(barber_id) {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify barber exists
      const barber = await connection.request()
        .input('id', sql.Int, barber_id)
        .query('SELECT id FROM Barbers WHERE id = @id');

      if (barber.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.BARBER_NOT_FOUND);
      }

      // Activate barber
      await connection.request()
        .input('id', sql.Int, barber_id)
        .input('is_active', sql.Bit, 1)
        .query('UPDATE Barbers SET is_active = @is_active WHERE id = @id');

      return {
        success: true,
        message: 'Barber activated successfully',
        data: { id: barber_id, is_active: true }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get user statistics
   */
  static async getUserStatistics() {
    try {
      const connection = getConnection();

      const result = await connection.request().query(`
        SELECT
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER') as total_customers,
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER' AND status = 'ACTIVE') as active_customers,
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER' AND status = 'LOCKED') as locked_customers,
          (SELECT COUNT(*) FROM Users WHERE role = 'BARBER') as total_barbers,
          (SELECT COUNT(*) FROM Barbers WHERE is_active = 1) as active_barbers,
          (SELECT COUNT(*) FROM Barbers WHERE is_active = 0) as inactive_barbers,
          (SELECT COUNT(*) FROM Users WHERE role = 'ADMIN') as total_admins
      `);

      return {
        success: true,
        data: result.recordset[0]
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
static async createUser({ name, phone, password, role }) {
  try {
    const connection = getConnection();

    // check duplicate phone
    const check = await connection.request()
      .input('phone', sql.NVarChar, phone)
      .query('SELECT id FROM Users WHERE phone = @phone');

    if (check.recordset.length > 0) {
      throw new Error('Phone number already exists');
    }

    // validate role
    const allowedRoles = ['CUSTOMER', 'BARBER', 'ADMIN'];
    if (!allowedRoles.includes(role)) {
      throw new Error('Invalid role');
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await connection.request()
      .input('name', sql.NVarChar, name)
      .input('phone', sql.NVarChar, phone)
      .input('password', sql.NVarChar, hashedPassword)
      .input('role', sql.NVarChar, role)
      .input('status', sql.NVarChar, USER_STATUS.ACTIVE)
      .query(`
        INSERT INTO Users (name, phone, password, role, status)
        VALUES (@name, @phone, @password, @role, @status);

        SELECT SCOPE_IDENTITY() as id;
      `);

    return {
      success: true,
      message: 'User created successfully',
      data: {
        id: result.recordset[0].id,
        name,
        phone,
        role,
        status: USER_STATUS.ACTIVE
      }
    };
  } catch (error) {
    throw new Error(error.message);
  }
}
}


module.exports = AdminUserService;
