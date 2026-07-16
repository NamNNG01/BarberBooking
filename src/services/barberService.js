const { getConnection, sql } = require('../config/database');
const { ERROR_MESSAGES, SUCCESS_MESSAGES, BARBER_TIER } = require('../constants/enums');

class BarberService {
  /**
   * Get all barbers
   */
  static async getAllBarbers() {
    try {
      const connection = getConnection();
      const result = await connection.request().query(`
    SELECT
      id,
      name,
      experience,
      rating,
      tier,
      is_active,
      created_at,
      updated_at
    FROM Barbers
    WHERE is_active = 1
    ORDER BY rating DESC, experience DESC
  `);

      return {
        success: true,
        data: result.recordset
      };
    } catch (error) {
      throw new Error(`${ERROR_MESSAGES.DATABASE_ERROR}: ${error.message}`);
    }
  }

  /**
   * Get barber by ID
   */
  static async getBarberById(barber_id) {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection.request()
        .input('id', sql.Int, barber_id)
        .query(`
         SELECT *
FROM Barbers
WHERE id = @id
        `);

      if (result.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.BARBER_NOT_FOUND);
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
   * Create barber profile
   * Called after user registration with BARBER role
   */
  static async createBarber(data) {
    const connection = getConnection();

    const result = await connection.request()
      .input('name', sql.NVarChar, data.name)
      .input('experience', sql.Int, data.experience || 0)
      .input('rating', sql.Decimal(3, 2), data.rating || 0)
      .input('tier', sql.NVarChar, data.tier || 'NORMAL')
      .query(`
      INSERT INTO Barbers (name, experience, rating, tier)
      VALUES (@name, @experience, @rating, @tier);

      SELECT SCOPE_IDENTITY() as id;
    `);

    return {
      success: true,
      message: 'Barber created',
      data: {
        id: result.recordset[0].id,
        ...data
      }
    };
  }

  /**
   * Update barber profile
   */
  static async updateBarber(id, data) {
    const connection = getConnection();

    const fields = [];
    const req = connection.request();

    if (data.name !== undefined) {
      fields.push('name = @name');
      req.input('name', sql.NVarChar, data.name);
    }

    if (data.experience !== undefined) {
      fields.push('experience = @experience');
      req.input('experience', sql.Int, data.experience);
    }

    if (data.rating !== undefined) {
      fields.push('rating = @rating');
      req.input('rating', sql.Decimal(3, 2), data.rating);
    }

    if (data.tier !== undefined) {
      fields.push('tier = @tier');
      req.input('tier', sql.NVarChar, data.tier);
    }

    if (data.is_active !== undefined) {
      fields.push('is_active = @is_active');
      req.input('is_active', sql.Bit, data.is_active ? 1 : 0);
    }

    req.input('id', sql.Int, id);

    await req.query(`
    UPDATE Barbers
    SET ${fields.join(', ')}, updated_at = GETDATE()
    WHERE id = @id
  `);

    return this.getBarberById(id);
  }

  /**
   * Delete barber profile
   */
  static async deleteBarber(barber_id) {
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

      // Delete barber
      await connection.request()
        .input('id', sql.Int, barber_id)
        .query('DELETE FROM Barbers WHERE id = @id');

      return {
        success: true,
        message: 'Barber deleted successfully'
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get barber's average rating
   */
  static async getBarberRating(barber_id) {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection.request()
        .input('barber_id', sql.Int, barber_id)
        .query(`
          SELECT
            AVG(CAST(rating AS DECIMAL(3,2))) as average_rating,
            COUNT(*) as total_ratings
          FROM Ratings
          WHERE barber_id = @barber_id
        `);

      return {
        success: true,
        data: {
          average_rating: result.recordset[0].average_rating || 0,
          total_ratings: result.recordset[0].total_ratings || 0
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Update barber rating after booking completed
   */
  static async updateBarberRating(barber_id, newRating) {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Get average rating
      const ratingResult = await connection.request()
        .input('barber_id', sql.Int, barber_id)
        .query(`
          SELECT AVG(CAST(rating AS DECIMAL(3,2))) as average_rating
          FROM Ratings
          WHERE barber_id = @barber_id
        `);

      const averageRating = ratingResult.recordset[0].average_rating || 0;

      // Update barber's rating
      await connection.request()
        .input('id', sql.Int, barber_id)
        .input('rating', sql.Decimal(3, 2), averageRating)
        .query(`
          UPDATE Barbers
          SET rating = @rating
          WHERE id = @id
        `);

      return {
        success: true,
        data: { rating: averageRating }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Search barbers by criteria
   */
  static async searchBarbers(criteria = {}) {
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
        created_at
      FROM Barbers
      WHERE 1=1
    `;

    const request = connection.request();

    if (criteria.tier) {
      query += ' AND tier = @tier';
      request.input('tier', sql.NVarChar, criteria.tier);
    }

    if (criteria.minRating) {
      query += ' AND rating >= @minRating';
      request.input('minRating', sql.Decimal(3,2), criteria.minRating);
    }

    if (criteria.minExperience) {
      query += ' AND experience >= @minExperience';
      request.input('minExperience', sql.Int, criteria.minExperience);
    }

    if (criteria.searchText) {
      query += ' AND name LIKE @searchText';
      request.input('searchText', sql.NVarChar, `%${criteria.searchText}%`);
    }

    query += ' ORDER BY rating DESC, experience DESC';

    const result = await request.query(query);

    return {
      success: true,
      data: result.recordset
    };
  } catch (error) {
    throw new Error(error.message);
  }
}
}

module.exports = BarberService;
