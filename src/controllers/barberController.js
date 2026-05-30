const BarberService = require('../services/barberService');
const { USER_ROLES, ERROR_MESSAGES } = require('../constants/enums');

class BarberController {
  /**
   * GET /api/barbers
   * Get all barbers
   */
  static async getAllBarbers(req, res) {
    try {
      const result = await BarberService.getAllBarbers();
      res.status(200).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/barbers/:id
   * Get barber by ID
   */
  static async getBarberById(req, res) {
    try {
      const { id } = req.params;
      const result = await BarberService.getBarberById(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(404).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/barbers
   * Create barber profile (Admin or Self)
   */
  static async createBarber(req, res) {
  try {
    // Only ADMIN can create barber profile
    if (req.user.role !== USER_ROLES.ADMIN) {
      return res.status(403).json({
        success: false,
        message: ERROR_MESSAGES.FORBIDDEN
      });
    }

    const { name, experience, tier } = req.body;

    // validate
    if (!name || name.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'name is required'
      });
    }

    const result = await BarberService.createBarber({
      name,
      experience,
      tier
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
   * PUT /api/barbers/:id
   * Update barber profile
   */
  static async updateBarber(req, res) {
    try {
      const { id } = req.params;
      const updated_ata = req.body;

      // Only ADMIN can update
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await BarberService.updateBarber(id, updated_ata);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * DELETE /api/barbers/:id
   * Delete barber profile
   */
  static async deleteBarber(req, res) {
    try {
      const { id } = req.params;

      // Only ADMIN can delete
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await BarberService.deleteBarber(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/barbers/:id/rating
   * Get barber rating
   */
  static async getBarberRating(req, res) {
    try {
      const { id } = req.params;
      const result = await BarberService.getBarberRating(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/barbers/search
   * Search barbers
   */
  static async searchBarbers(req, res) {
    try {
      const { tier, minRating, minExperience, searchText } = req.query;

      const criteria = {
        tier,
        minRating: minRating ? parseFloat(minRating) : undefined,
        minExperience: minExperience ? parseInt(minExperience) : undefined,
        searchText
      };

      const result = await BarberService.searchBarbers(criteria);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = BarberController;
