const { getConnection, sql } = require("../config/database");
const { ERROR_MESSAGES, BOOKING_STATUS } = require("../constants/enums");
const BookingService = require("./bookingService");

class AdminBookingService {
  /**
   * Get all bookings with detailed info
   */
  static async getAllBookingsDetailed(filter = {}) {
    try {
      const connection = getConnection();

      let query = `
      SELECT
        b.id,
        b.user_id,
        b.barber_id,
        b.service_id,

        CONVERT(VARCHAR(10), b.booking_date, 23) AS booking_date,

        CONVERT(VARCHAR(5), b.booking_time, 108) AS booking_time,

        b.status,
        b.payment_status,
        b.payment_method,
        b.totalPrice,
        b.created_at,

        cu.name AS customer_name,
        cu.phone AS customer_phone,

        ba.name AS barber_name,
        ba.tier AS barber_tier,

        s.name AS service_name,
        s.price

      FROM Bookings b

      INNER JOIN Users cu 
        ON b.user_id = cu.id

      INNER JOIN Barbers ba 
        ON b.barber_id = ba.id

      INNER JOIN Services s 
        ON b.service_id = s.id

      WHERE 1=1
    `;

      const request = connection.request();

      if (filter.status) {
        query += `
        AND b.status = @status
      `;

        request.input("status", sql.NVarChar, filter.status);
      }

      if (filter.booking_date) {
        query += `
        AND CAST(b.booking_date AS DATE) = @booking_date
      `;

        request.input("booking_date", sql.Date, filter.booking_date);
      }

      if (filter.barber_id) {
        query += `
        AND b.barber_id = @barber_id
      `;

        request.input("barber_id", sql.Int, filter.barber_id);
      }

      if (filter.customerId) {
        query += `
        AND b.user_id = @customerId
      `;

        request.input("customerId", sql.Int, filter.customerId);
      }

      if (filter.payment_status) {
        query += `
        AND b.payment_status = @payment_status
      `;

        request.input("payment_status", sql.NVarChar, filter.payment_status);
      }

      query += `
      ORDER BY 
        b.id DESC
    `;

      const result = await request.query(query);

      return {
        success: true,
        data: result.recordset,
        total_count: result.recordset.length,
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get booking detail
   */
  static async getBookingDetail(bookingId) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      const result = await connection.request().input("id", sql.Int, bookingId)
        .query(`
          SELECT
            b.id,
            b.user_id,
            b.barber_id,
            b.service_id,
            b.booking_date,
            b.booking_time,
            b.status,
            b.payment_status,
            b.payment_method,
            b.totalPrice,
            b.notes,
            b.created_at,
            b.updated_at,
            cu.name as customer_name,
            cu.phone as customer_phone,
            ba.name as barber_name,
            s.name as service_name,
            s.price,
            s.duration,
            (SELECT COUNT(*) FROM Payments WHERE booking_id = @id) as payment_count
          FROM Bookings b
          INNER JOIN Users cu ON b.user_id = cu.id
          INNER JOIN Barbers ba ON b.barber_id = ba.id
          INNER JOIN Services s ON b.service_id = s.id
          WHERE b.id = @id
        `);

      if (result.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      return {
        success: true,
        data: result.recordset[0],
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Force cancel booking (admin override)
   */
  static async forceCancelBooking(bookingId, reason = "") {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Get booking details
      const bookingResult = await connection
        .request()
        .input("id", sql.Int, bookingId)
        .query(
          "SELECT id, status, payment_status FROM Bookings WHERE id = @id",
        );

      if (bookingResult.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const booking = bookingResult.recordset[0];

      // Cancel booking
      await BookingService.cancelBooking(
        bookingId,
        `Admin override: ${reason}`,
      );

      return {
        success: true,
        message: "Booking cancelled by admin",
        data: {
          id: bookingId,
          status: BOOKING_STATUS.CANCELLED,
          reason,
        },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Override booking status (admin)
   */
  static async overrideBookingStatus(bookingId, newStatus) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const validStatuses = Object.values(BOOKING_STATUS);
      if (!validStatuses.includes(newStatus)) {
        throw new Error("Invalid booking status");
      }

      const connection = getConnection();

      // Verify booking exists
      const booking = await connection
        .request()
        .input("id", sql.Int, bookingId)
        .query("SELECT id, status FROM Bookings WHERE id = @id");

      if (booking.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const oldStatus = booking.recordset[0].status;

      const request = connection
        .request()
        .input("id", sql.Int, bookingId)
        .input("status", sql.NVarChar, newStatus);

      let query = `
UPDATE Bookings
SET status = @status
`;

      if (newStatus === BOOKING_STATUS.COMPLETED) {
        query += `,
      payment_status = 'PAID'
  `;
      }

      query += `
WHERE id = @id
`;

      await request.query(query);

      return {
        success: true,
        message: "Booking status updated by admin",
        data: {
          id: bookingId,
          old_status: oldStatus,
          new_status: newStatus,
        },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get bookings by date range
   */
  static async getBookingsByDateRange(startDate, endDate) {
    try {
      if (!startDate || !endDate) {
        throw new Error("startDate and endDate are required");
      }

      const connection = getConnection();

      const result = await connection
        .request()
        .input("startDate", sql.Date, startDate)
        .input("endDate", sql.Date, endDate).query(`
          SELECT
            b.id,
            b.booking_date,
            b.booking_time,
            b.status,
            b.payment_status,
            cu.name as customer_name,
            ba.name as barber_name,
            s.name as service_name,
            s.price,
            b.created_at
          FROM Bookings b
          INNER JOIN Users cu ON b.user_id = cu.id
          INNER JOIN Barbers ba ON b.barber_id = ba.id
          INNER JOIN Services s ON b.service_id = s.id
          WHERE CAST(b.booking_date AS DATE) BETWEEN @startDate AND @endDate
          ORDER BY b.booking_date DESC, b.booking_time DESC
        `);

      return {
        success: true,
        data: result.recordset,
        period: {
          start_date: startDate,
          end_date: endDate,
        },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get unpaid bookings
   */
  static async getUnpaidBookings() {
    try {
      const connection = getConnection();

      const result = await connection.request().query(`
        SELECT
          b.id,
          b.user_id,
          b.barber_id,
          b.booking_date,
          b.booking_time,
          b.status,
          b.deposit_amount,
          b.payment_status,
          cu.name as customer_name,
          ba.name as barber_name,
          b.created_at
        FROM Bookings b
        INNER JOIN Users cu ON b.user_id = cu.id
        INNER JOIN Barbers ba ON b.barber_id = ba.id
        WHERE b.payment_status = 'UNPAID' AND b.status = 'PENDING_PAYMENT'
        ORDER BY b.created_at DESC
      `);

      return {
        success: true,
        data: result.recordset,
        total_count: result.recordset.length,
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get pending bookings (today and upcoming)
   */
  static async getPendingBookings() {
    try {
      const connection = getConnection();

      const result = await connection.request().query(`
        SELECT
          b.id,
          b.booking_date,
          b.booking_time,
          b.status,
          cu.name as customer_name,
          ba.name as barber_name,
          s.name as service_name,
          DATEDIFF(DAY, CAST(GETDATE() AS DATE), b.booking_date) as days_until_booking
        FROM Bookings b
        INNER JOIN Users cu ON b.user_id = cu.id
        INNER JOIN Barbers ba ON b.barber_id = ba.id
        INNER JOIN Services s ON b.service_id = s.id
        WHERE b.status IN ('CONFIRMED', 'PENDING_PAYMENT')
          AND b.booking_date >= CAST(GETDATE() AS DATE)
        ORDER BY b.booking_date ASC, b.booking_time ASC
      `);

      return {
        success: true,
        data: result.recordset,
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get cancelled bookings with reason
   */
  static async getCancelledBookings(limit = 50) {
    try {
      const connection = getConnection();

      const result = await connection.request().input("limit", sql.Int, limit)
        .query(`
          SELECT TOP (@limit)
            b.id,
            b.booking_date,
            b.booking_time,
            b.status,
            cu.name as customer_name,
            ba.name as barber_name,
            s.name as service_name,
            b.updated_at as cancelled_at
          FROM Bookings b
          INNER JOIN Users cu ON b.user_id = cu.id
         INNER JOIN Barbers ba ON b.barber_id = ba.id
          INNER JOIN Services s ON b.service_id = s.id
          WHERE b.status = 'CANCELLED'
          ORDER BY b.updated_at DESC
        `);

      return {
        success: true,
        data: result.recordset,
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
}

module.exports = AdminBookingService;
