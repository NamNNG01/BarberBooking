const { getConnection, sql } = require('../config/database');
const { ERROR_MESSAGES, SUCCESS_MESSAGES } = require('../constants/enums');

class ServiceService {
  /**
   * Get all services
   */
  static async getAllServices() {
    try {
      const connection = getConnection();
      const result = await connection.request().query(`
        SELECT id, name, description, price, duration, is_active, created_at, updated_at
        FROM Services
        WHERE is_active = 1
        ORDER BY name ASC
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
   * Get service by ID
   */
  static async getServiceById(service_id) {
    try {
      if (!service_id || isNaN(service_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection.request()
        .input('id', sql.Int, service_id)
        .query(`
          SELECT id, name, description, price, duration, is_active, created_at, updated_at
          FROM Services
          WHERE id = @id
        `);

      if (result.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.SERVICE_NOT_FOUND);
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
   * Create new service
   */
  static async createService(serviceData) {
    try {
      // Validate input
      if (!serviceData.name || !serviceData.price || !serviceData.duration) {
        throw new Error(ERROR_MESSAGES.INVALID_SERVICE_DATA);
      }

      if (serviceData.price <= 0 || serviceData.duration <= 0) {
        throw new Error('Price and duration must be greater than 0');
      }

      const connection = getConnection();

      const result = await connection.request()
        .input('name', sql.NVarChar, serviceData.name)
        .input('description', sql.NVarChar, serviceData.description || null)
        .input('price', sql.Decimal(10, 2), serviceData.price)
        .input('duration', sql.Int, serviceData.duration)
        .query(`
          INSERT INTO Services (name, description, price, duration)
          VALUES (@name, @description, @price, @duration)
          SELECT SCOPE_IDENTITY() as id
        `);

      const service_id = result.recordset[0].id;

      return {
        success: true,
        message: SUCCESS_MESSAGES.SERVICE_CREATED,
        data: {
          id: service_id,
          name: serviceData.name,
          description: serviceData.description,
          price: serviceData.price,
          duration: serviceData.duration
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Update service
   */
  static async updateService(service_id, updated_ata) {
    try {
      if (!service_id || isNaN(service_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify service exists
      const service = await connection.request()
        .input('id', sql.Int, service_id)
        .query('SELECT id FROM Services WHERE id = @id');

      if (service.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.SERVICE_NOT_FOUND);
      }

      // Build update query
      const updateFields = [];
      const request = connection.request();

      if (updated_ata.name !== undefined) {
        updateFields.push('name = @name');
        request.input('name', sql.NVarChar, updated_ata.name);
      }

      if (updated_ata.description !== undefined) {
        updateFields.push('description = @description');
        request.input('description', sql.NVarChar, updated_ata.description);
      }

      if (updated_ata.price !== undefined) {
        if (updated_ata.price <= 0) {
          throw new Error('Price must be greater than 0');
        }
        updateFields.push('price = @price');
        request.input('price', sql.Decimal(10, 2), updated_ata.price);
      }

      if (updated_ata.duration !== undefined) {
        if (updated_ata.duration <= 0) {
          throw new Error('Duration must be greater than 0');
        }
        updateFields.push('duration = @duration');
        request.input('duration', sql.Int, updated_ata.duration);
      }

      if (updated_ata.is_active !== undefined) {
        updateFields.push('is_active = @is_active');
        request.input('is_active', sql.Bit, updated_ata.is_active ? 1 : 0);
      }

      if (updateFields.length === 0) {
        throw new Error('No fields to update');
      }

      updateFields.push('updated_at = GETDATE()');

      request.input('id', sql.Int, service_id);

      await request.query(`
        UPDATE Services
        SET ${updateFields.join(', ')}
        WHERE id = @id
      `);

      // Fetch updated service
      const result = await this.getServiceById(service_id);
      return result;
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Delete service (soft delete)
   */
  static async deleteService(service_id) {
    try {
      if (!service_id || isNaN(service_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Verify service exists
      const service = await connection.request()
        .input('id', sql.Int, service_id)
        .query('SELECT id FROM Services WHERE id = @id');

      if (service.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.SERVICE_NOT_FOUND);
      }

      // Soft delete - mark as inactive
      await connection.request()
        .input('id', sql.Int, service_id)
        .query('UPDATE Services SET is_active = 0 WHERE id = @id');

      return {
        success: true,
        message: 'Service deleted successfully'
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Search services by criteria
   */
  static async searchServices(criteria = {}) {
    try {
      const connection = getConnection();
      let query = `
        SELECT id, name, description, price, duration, is_active, created_at, updated_at
        FROM Services
        WHERE is_active = 1
      `;

      const request = connection.request();

      if (criteria.searchText) {
        query += ' AND name LIKE @searchText';
        request.input('searchText', sql.NVarChar, `%${criteria.searchText}%`);
      }

      if (criteria.maxPrice !== undefined) {
        query += ' AND price <= @maxPrice';
        request.input('maxPrice', sql.Decimal(10, 2), criteria.maxPrice);
      }

      if (criteria.minPrice !== undefined) {
        query += ' AND price >= @minPrice';
        request.input('minPrice', sql.Decimal(10, 2), criteria.minPrice);
      }

      if (criteria.maxDuration !== undefined) {
        query += ' AND duration <= @maxDuration';
        request.input('maxDuration', sql.Int, criteria.maxDuration);
      }

      query += ' ORDER BY price ASC, name ASC';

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
   * Get service price and duration
   */
  static async getServicePriceAndDuration(service_id) {
    try {
      if (!service_id || isNaN(service_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection.request()
        .input('id', sql.Int, service_id)
        .query('SELECT price, duration FROM Services WHERE id = @id');

      if (result.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.SERVICE_NOT_FOUND);
      }

      return {
        success: true,
        data: result.recordset[0]
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
}

module.exports = ServiceService;
