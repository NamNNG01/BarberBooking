const BookingService = require('../services/bookingService');
const { USER_ROLES, ERROR_MESSAGES } = require('../constants/enums');

class BookingController {
  /**
   * POST /api/bookings
   * Create new booking
   */
  static async createBooking(req, res) {
    try {
      // Only CUSTOMER can create booking
      if (req.user.role !== USER_ROLES.CUSTOMER) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const { barber_id, service_id, booking_date, booking_time, payment_method, notes } = req.body;
      console.log('REQ BODY:', req.body);

      if (!barber_id || !service_id || !booking_date || !booking_time) {
        return res.status(400).json({
          success: false,
          message: 'barber_id, service_id, booking_date, and booking_time are required'
        });
      }

      const result = await BookingService.createBooking(req.user.id, {
        barber_id,
        service_id,
        booking_date,
        booking_time,
        payment_method,
        notes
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
   * GET /api/bookings/available-slots
   * Get available slots for a barber on a date
   */
  static async getAvailableSlots(req, res) {
    try {
      const { barber_id, booking_date } = req.query;

      if (!barber_id || !booking_date) {
        return res.status(400).json({
          success: false,
          message: 'barber_id and booking_date are required'
        });
      }

      const result = await BookingService.getAvailableSlots(barber_id, booking_date);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/bookings/occupied-slots
   * Get occupied slots for a barber on a specific date (for UI to disable booked slots)
   */
  static async getOccupiedSlots(req, res) {
    try {
      const { barber_id, booking_date } = req.query;

      if (!barber_id || !booking_date) {
        return res.status(400).json({
          success: false,
          message: 'barber_id and booking_date are required'
        });
      }

      const result = await BookingService.getOccupiedSlots(barber_id, booking_date);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/bookings/user/:id
   * Get customer's bookings
   */
  static async getCustomerBookings(req, res) {
    try {
      const { id } = req.params;

      // Customer can only see their own bookings
      if (req.user.role === USER_ROLES.CUSTOMER && req.user.id !== parseInt(id)) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await BookingService.getCustomerBookings(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/bookings/barber/:id
   * Get barber's bookings
   */
  static async getBarberBookings(req, res) {
    try {
      const { id } = req.params;

      // Barber can only see their own bookings
      if (req.user.role === USER_ROLES.BARBER && req.user.id !== parseInt(id)) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await BookingService.getBarberBookings(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * GET /api/bookings
   * Get all bookings (admin only)
   */
  static async getAllBookings(req, res) {
    try {
      // Only ADMIN can view all bookings
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const { status, booking_date } = req.query;
      const filter = { status, booking_date };

      const result = await BookingService.getAllBookings(filter);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * PUT /api/bookings/:id/status
   * Update booking status
   */
  static async updateBookingStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'status is required'
        });
      }

      const validStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status'
        });
      }

      // Only ADMIN and BARBER can update status
      if (![USER_ROLES.ADMIN, USER_ROLES.BARBER].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      if (status === 'COMPLETED') {
        const result = await BookingService.completeBooking(id);
        return res.status(200).json(result);
      }

      res.status(200).json({
        success: true,
        message: 'Status update not yet implemented for this status'
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * PUT /api/bookings/:id/cancel
   * Cancel booking
   */
  static async cancelBooking(req, res) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      // Customer can only cancel their own bookings
      // Barber and Admin can cancel any booking
      if (req.user.role === USER_ROLES.CUSTOMER) {
        // Verify ownership (in production, fetch booking and check user_id)
        return res.status(403).json({
          success: false,
          message: 'Cannot verify booking ownership'
        });
      }

      const result = await BookingService.cancelBooking(id, reason);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  /**
   * POST /api/bookings/:id/confirm
   * Confirm booking after payment (for TOP_TIER bookings)
   */
  static async confirmBooking(req, res) {
    try {
      const { id } = req.params;

      // Only authorized users can confirm
      if (![USER_ROLES.ADMIN, USER_ROLES.BARBER].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN
        });
      }

      const result = await BookingService.confirmBooking(id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = BookingController;
