const ServiceService = require('../services/serviceService');
const { USER_ROLES, ERROR_MESSAGES } = require('../constants/enums');

class ServiceController {
  /**
   * GET /api/services
   * Get all services
   */
  static async getAllServices(req, res) {
    try {
      const result = await ServiceService.getAllServices();
      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/services/:id
   * Get service by ID
   */
  static async getServiceById(req, res) {
    try {
      const { id } = req.params;
      const result = await ServiceService.getServiceById(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/services
   * Create new service
   */
  static async createService(req, res) {
    try {
      // Only ADMIN can create service
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const { name, description, price, duration } = req.body;

      if (!name || !price || !duration) {
        return res.status(400).json({
          success: false,
          message: 'name, price, and duration are required'
        });
      }

      const result = await ServiceService.createService({
        name,
        description,
        price,
        duration
      });

      res.status(201).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * PUT /api/services/:id
   * Update service
   */
  static async updateService(req, res) {
    try {
      const { id } = req.params;

      // Only ADMIN can update
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await ServiceService.updateService(id, req.body);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * DELETE /api/services/:id
   * Delete service
   */
  static async deleteService(req, res) {
    try {
      const { id } = req.params;

      // Only ADMIN can delete
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await ServiceService.deleteService(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/services/search
   * Search services
   */
  static async searchServices(req, res) {
    try {
      const { searchText, maxPrice, minPrice, maxDuration } = req.query;

      const criteria = {
        searchText,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxDuration: maxDuration ? parseInt(maxDuration) : undefined
      };

      const result = await ServiceService.searchServices(criteria);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = ServiceController;
