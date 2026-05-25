const AdminService = require('../services/adminService');
const AdminUserService = require('../services/adminUserService');
const AdminBookingService = require('../services/adminBookingService');
const { ERROR_MESSAGES, USER_ROLES } = require('../constants/enums');

class AdminController {
  static async getStatsOverview(req, res) {
    try {
      const result = await AdminService.getStatsOverview();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async getStatsRevenue(req, res) {
    try {
      const result = await AdminService.getStatsRevenue();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  static async getStatsTopBarbers(req, res) {
    try {
      const result = await AdminService.getStatsTopBarbers(req.query.limit);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({ success: false, message: error.message });
    }
  }

  // ==================== DASHBOARD & ANALYTICS ====================

  /**
   * GET /api/admin/dashboard
   * Get dashboard statistics
   */
  static async getDashboard(req, res) {
    try {
      const result = await AdminService.getDashboardStats();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/revenue-report
   * Get revenue report for date range
   */
  static async getRevenueReport(req, res) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: 'startDate and endDate are required'
        });
      }

      const result = await AdminService.getRevenueReport(startDate, endDate);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/top-barbers
   * Get top performing barbers
   */
  static async getTopBarbers(req, res) {
    try {
      const { limit } = req.query;
      const result = await AdminService.getTopBarbers(limit || 10);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/customer-analytics
   * Get customer analytics
   */
  static async getCustomerAnalytics(req, res) {
    try {
      const result = await AdminService.getCustomerAnalytics();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/booking-analytics
   * Get booking analytics
   */
  static async getBookingAnalytics(req, res) {
    try {
      const result = await AdminService.getBookingAnalytics();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/service-popularity
   * Get service popularity report
   */
  static async getServicePopularity(req, res) {
    try {
      const { limit } = req.query;
      const result = await AdminService.getServicePopularity(limit || 10);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/barber/:id/performance
   * Get barber performance report
   */
  static async getBarberPerformance(req, res) {
    try {
      const { id } = req.params;
      const result = await AdminService.getBarberPerformanceReport(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // ==================== USER MANAGEMENT ====================

  /**
   * GET /api/admin/users
   * Get all users
   */
  static async getAllUsers(req, res) {
    try {
      const { role, status, searchText } = req.query;
      const result = await AdminUserService.getAllUsers({
        role,
        status,
        searchText
      });
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/users/:id
   * Get user by ID
   */
  static async getUserById(req, res) {
    try {
      const { id } = req.params;
      const result = await AdminUserService.getUserById(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/admin/users/:id/lock
   * Lock user account
   */
  static async lockUser(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const result = await AdminUserService.lockUser(id, reason);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/admin/users/:id/unlock
   * Unlock user account
   */
  static async unlockUser(req, res) {
    try {
      const { id } = req.params;
      const result = await AdminUserService.unlockUser(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * DELETE /api/admin/users/:id
   * Delete user
   */
  static async deleteUser(req, res) {
    try {
      const { id } = req.params;
      const result = await AdminUserService.deleteUser(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/user-statistics
   * Get user statistics
   */
  static async getUserStatistics(req, res) {
    try {
      const result = await AdminUserService.getUserStatistics();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // ==================== BARBER MANAGEMENT ====================

  /**
   * GET /api/admin/barbers
   * Get all barbers
   */
  static async getAllBarbers(req, res) {
    try {
      const { tier, is_active, searchText } = req.query;
      const result = await AdminUserService.getAllBarbers({
        tier,
        is_active: is_active === 'true' ? true : is_active === 'false' ? false : undefined,
        searchText
      });
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/admin/barbers/:id/deactivate
   * Deactivate/Ban barber
   */
  static async deactivateBarber(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const result = await AdminUserService.deactivateBarber(id, reason);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/admin/barbers/:id/activate
   * Activate barber
   */
  static async activateBarber(req, res) {
    try {
      const { id } = req.params;
      const result = await AdminUserService.activateBarber(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  // ==================== BOOKING MANAGEMENT ====================

  /**
   * GET /api/admin/bookings
   * Get all bookings
   */
  static async getAllBookings(req, res) {
    try {
      const { status, booking_date, barber_id, customerId, payment_status } = req.query;
      const result = await AdminBookingService.getAllBookingsDetailed({
        status,
        booking_date,
        barber_id,
        customerId,
        payment_status
      });
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/bookings/:id
   * Get booking detail
   */
  static async getBookingDetail(req, res) {
    try {
      const { id } = req.params;
      const result = await AdminBookingService.getBookingDetail(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/admin/bookings/:id/cancel
   * Force cancel booking
   */
  static async forceCancelBooking(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const result = await AdminBookingService.forceCancelBooking(id, reason);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  static async createUser(req, res) {
    try {
      const { name, phone, password, role } = req.body;

      if (!name || !phone || !password || !role) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields'
        });
      }

      const result = await AdminUserService.createUser({
        name,
        phone,
        password,
        role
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
   * PUT /api/admin/bookings/:id/status
   * Override booking status
   */
  static async overrideBookingStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'status is required'
        });
      }

      const result = await AdminBookingService.overrideBookingStatus(id, status);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/bookings/date-range
   * Get bookings by date range
   */
  static async getBookingsByDateRange(req, res) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: 'startDate and endDate are required'
        });
      }

      const result = await AdminBookingService.getBookingsByDateRange(startDate, endDate);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/bookings/unpaid
   * Get unpaid bookings
   */
  static async getUnpaidBookings(req, res) {
    try {
      const result = await AdminBookingService.getUnpaidBookings();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/bookings/pending
   * Get pending bookings
   */
  static async getPendingBookings(req, res) {
    try {
      const result = await AdminBookingService.getPendingBookings();
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/admin/bookings/cancelled
   * Get cancelled bookings
   */
  static async getCancelledBookings(req, res) {
    try {
      const { limit } = req.query;
      const result = await AdminBookingService.getCancelledBookings(limit || 50);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = AdminController;
