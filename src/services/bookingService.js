const { getConnection, sql } = require("../config/database");
const {
  ERROR_MESSAGES,
  SUCCESS_MESSAGES,
  BOOKING_STATUS,
  PAYMENT_STATUS,
  BARBER_TIER,
  PAYMENT_METHOD,
} = require("../constants/enums");
const {
  isValidDateFormat,
  isValidTimeFormat,
  isWithinWorkingHours,
  isFutureDateTime,
  isFutureDate,
  getLockedSlotsForBooking,
  getAvailableSlotsWithStatus,
} = require("../utils/slotUtils");

class BookingService {
  /**
   * Get available slots for a barber on a specific date
   */
  static async getAvailableSlots(barber_id, booking_date) {
    try {
      // Validate input
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      if (!isValidDateFormat(booking_date)) {
        throw new Error(ERROR_MESSAGES.INVALID_BOOKING_DATE);
      }

      if (!isFutureDate(booking_date)) {
        throw new Error("Cannot book past dates");
      }

      const connection = getConnection();

      // Get locked slots for this barber on this date
      const lockedResult = await connection
        .request()
        .input("barber_id", sql.Int, barber_id)
        .input("booking_date", sql.Date, booking_date).query(`
          SELECT slot_time FROM LockedSlots
          WHERE barber_id = @barber_id AND booking_date = @booking_date
          ORDER BY slot_time ASC
        `);

      const lockedSlots = lockedResult.recordset.map((row) =>
        row.slot_time.substring(0, 5),
      );

      // Get available slots
      const slots = getAvailableSlotsWithStatus(lockedSlots);

      return {
        success: true,
        data: slots,
        meta: {
          barber_id: barber_id,
          booking_date: booking_date,
          locked_slots_count: lockedSlots.length,
          available_slots_count: slots.filter((s) => s.available).length,
        },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get occupied slots for a barber on a specific date
   * Returns all slots that are already booked (PENDING or CONFIRMED status)
   * Used by frontend to disable already-booked time slots
   */
  static async getOccupiedSlots(barber_id, booking_date) {
    try {
      // Validate input
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      if (!isValidDateFormat(booking_date)) {
        throw new Error(ERROR_MESSAGES.INVALID_BOOKING_DATE);
      }

      const connection = getConnection();

      // Get all booked slots for this barber on this date
      // Include PENDING and CONFIRMED bookings (reservations)
      const bookedResult = await connection
        .request()
        .input("barber_id", sql.Int, barber_id)
        .input("booking_date", sql.Date, booking_date).query(`
          SELECT LEFT(CONVERT(VARCHAR(8), booking_time, 108), 5) AS booking_time, status, payment_status
          FROM Bookings
          WHERE barber_id = @barber_id
            AND booking_date = @booking_date
            AND (
   status='CONFIRMED'
   OR payment_status='PAID'
)
          ORDER BY booking_time ASC
        `);

      // Convert booking times to simple HH:MM format
      const occupiedSlots = bookedResult.recordset.map((row) => {
        const timeStr = row.booking_time;
        // Extract HH:MM from TIME or string
        return typeof timeStr === "object"
          ? timeStr.toLocaleTimeString("en-US", {
              hour12: false,
              hour: "2-digit",
              minute: "2-digit",
            })
          : timeStr.substring(0, 5);
      });

      return {
        success: true,
        data: {
          barber_id: barber_id,
          booking_date: booking_date,
          occupied_slots: occupiedSlots,
          total_occupied: occupiedSlots.length,
          bookings: bookedResult.recordset,
        },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Confirm booking and lock slots
   * Called after payment success for VNPAY bookings
   */
  static async confirmBooking(bookingId) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Get booking details
      const bookingResult = await connection
        .request()
        .input("id", sql.Int, bookingId).query(`
          SELECT id, barber_id, booking_date, booking_time, status, payment_status
          FROM Bookings
          WHERE id = @id
        `);

      if (bookingResult.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const booking = bookingResult.recordset[0];

      // Update booking status to CONFIRMED and payment to PAID
      await connection
        .request()
        .input("id", sql.Int, bookingId)
        .input("status", sql.NVarChar, BOOKING_STATUS.CONFIRMED)
        .input("payment_status", sql.NVarChar, PAYMENT_STATUS.PAID).query(`
          UPDATE Bookings
          SET status = @status, payment_status = @payment_status
          WHERE id = @id
        `);

      // Lock slots
      await this._lockSlotsForBooking(
        booking.barber_id,
        booking.booking_date,
        booking.booking_time,
        bookingId,
      );

      return {
        success: true,
        message: SUCCESS_MESSAGES.BOOKING_CONFIRMED,
        data: { id: bookingId, status: BOOKING_STATUS.CONFIRMED },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Complete booking
   */
  static async completeBooking(bookingId) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // check current status
      const check = await connection
        .request()
        .input("id", sql.Int, bookingId)
        .query(`SELECT status FROM Bookings WHERE id = @id`);

      if (check.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const currentStatus = check.recordset[0].status;

      if (currentStatus === BOOKING_STATUS.CANCELLED) {
        throw new Error("Cannot complete a cancelled booking");
      }

      if (currentStatus === BOOKING_STATUS.COMPLETED) {
        throw new Error("Booking already completed");
      }

      if (currentStatus !== BOOKING_STATUS.CONFIRMED) {
        throw new Error("Only confirmed booking can be completed");
      }

      const result = await connection
        .request()
        .input("id", sql.Int, bookingId)
        .input("status", sql.NVarChar, BOOKING_STATUS.COMPLETED).query(`
        UPDATE Bookings
        SET status = @status
        WHERE id = @id;

        SELECT * FROM Bookings WHERE id = @id;
      `);

      return {
        success: true,
        message: SUCCESS_MESSAGES.BOOKING_COMPLETED,
        data: result.recordset[0],
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  static async createBooking(user_id, bookingData) {
    try {
      const {
        barber_id,
        service_id,
        booking_date,
        booking_time,
        payment_method,
        notes,
      } = bookingData;

      const connection = getConnection();

      // check barber
      const barber = await connection.request().input("id", sql.Int, barber_id)
        .query(`
        SELECT id
        FROM Barbers
        WHERE id=@id
      `);

      if (!barber.recordset.length) {
        throw new Error(ERROR_MESSAGES.BARBER_NOT_FOUND);
      }

      // check service
      const service = await connection
        .request()
        .input("id", sql.Int, service_id).query(`
        SELECT id, price
        FROM Services
        WHERE id=@id
          AND is_active=1
      `);

      if (!service.recordset.length) {
        throw new Error(ERROR_MESSAGES.SERVICE_NOT_FOUND);
      }

      const price = service.recordset[0].price;

      const formattedTime =
        booking_time.length === 5 ? booking_time + ":00" : booking_time;

      // CHỈ CHẶN SLOT ĐÃ THANH TOÁN / ĐÃ XÁC NHẬN
      const exists = await connection
        .request()
        .input("barber_id", sql.Int, barber_id)
        .input("booking_date", sql.Date, booking_date)
        .input("booking_time", sql.VarChar, formattedTime).query(`
        SELECT id
        FROM Bookings
        WHERE barber_id=@barber_id
          AND booking_date=@booking_date
          AND booking_time=@booking_time
          AND (
              status='CONFIRMED'
              OR payment_status='PAID'
          )
      `);

      if (exists.recordset.length > 0) {
        throw new Error(ERROR_MESSAGES.SLOT_ALREADY_BOOKED);
      }

      // CASH -> xác nhận luôn
      // VNPAY -> chờ thanh toán
      const bookingStatus = BOOKING_STATUS.PENDING;

      const paymentStatus =
        payment_method === "CASH"
          ? PAYMENT_STATUS.PENDING
          : PAYMENT_STATUS.PAID;

      const result = await connection
        .request()
        .input("user_id", sql.Int, user_id)
        .input("barber_id", sql.Int, barber_id)
        .input("service_id", sql.Int, service_id)
        .input("booking_date", sql.Date, booking_date)
        .input("booking_time", sql.VarChar, formattedTime)
        .input("status", sql.NVarChar, bookingStatus)
        .input("payment_status", sql.NVarChar, paymentStatus)
        .input("payment_method", sql.NVarChar, payment_method)
        .input("notes", sql.NVarChar, notes || null)
        .input("totalPrice", sql.Decimal(10, 2), price).query(`
        INSERT INTO Bookings(
          user_id,
          barber_id,
          service_id,
          booking_date,
          booking_time,
          status,
          payment_status,
          payment_method,
          notes,
          totalPrice
        )
        VALUES(
          @user_id,
          @barber_id,
          @service_id,
          @booking_date,
          @booking_time,
          @status,
          @payment_status,
          @payment_method,
          @notes,
          @totalPrice
        );

        SELECT SCOPE_IDENTITY() id;
      `);

      return {
        success: true,
        data: {
          id: result.recordset[0].id,
        },
      };
    } catch (err) {
      throw err;
    }
  }
  /**
   * Cancel booking
   */
  static async cancelBooking(bookingId, reason = "") {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      const bookingResult = await connection
        .request()
        .input("id", sql.Int, bookingId)
        .query(`SELECT status FROM Bookings WHERE id = @id`);

      if (bookingResult.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const currentStatus = bookingResult.recordset[0].status;

      if (currentStatus === BOOKING_STATUS.COMPLETED) {
        throw new Error("Cannot cancel completed booking");
      }

      if (currentStatus === BOOKING_STATUS.CANCELLED) {
        throw new Error("Booking already cancelled");
      }

      await connection
        .request()
        .input("id", sql.Int, bookingId)
        .input("status", sql.NVarChar, BOOKING_STATUS.CANCELLED).query(`
        UPDATE Bookings
        SET status = @status
        WHERE id = @id
      `);

      await connection.request().input("booking_id", sql.Int, bookingId).query(`
      DELETE FROM LockedSlots
      WHERE locked_by_booking_id = @booking_id
  `);

      return {
        success: true,
        message: SUCCESS_MESSAGES.BOOKING_CANCELLED,
        data: { id: bookingId, status: BOOKING_STATUS.CANCELLED },
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get customer bookings
   */
  static async getCustomerBookings(user_id) {
    try {
      if (!user_id || isNaN(user_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection
        .request()
        .input("user_id", sql.Int, user_id).query(`
          SELECT
  b.id,
  b.user_id,
  b.barber_id,
  b.service_id,
  b.booking_date,
  LEFT(CONVERT(VARCHAR(8), b.booking_time, 108), 5) as booking_time,
  b.status,
  b.payment_status,
  b.payment_method,
  b.totalPrice,
  b.created_at,
  br.name as barber_name,
  s.name as service_name,
  s.price
FROM Bookings b
INNER JOIN Barbers br ON b.barber_id = br.id
INNER JOIN Services s ON b.service_id = s.id
WHERE b.user_id = @user_id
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
   * Get barber bookings
   */
  static async getBarberBookings(barber_id) {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection
        .request()
        .input("barber_id", sql.Int, barber_id).query(`
          SELECT
            b.id,
            b.user_id,
            b.barber_id,
            b.service_id,
            b.booking_date,
            LEFT(CONVERT(VARCHAR(8), b.booking_time, 108), 5) as booking_time,
            b.status,
            b.payment_status,
            b.payment_method,
            b.totalPrice,
            b.created_at,
            u.name as customer_name,
            u.phone as customer_phone,
            s.name as service_name,
            s.price,
            s.duration
          FROM Bookings b
          INNER JOIN Users u ON b.user_id = u.id
          INNER JOIN Services s ON b.service_id = s.id
          WHERE b.barber_id = @barber_id
          ORDER BY b.booking_date DESC, b.booking_time DESC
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
   * Get all bookings (admin)
   */
  static async getAllBookings(filter = {}) {
    try {
      const connection = getConnection();

      let query = `
      SELECT
        b.id,
        b.user_id,
        b.barber_id,
        b.service_id,

        CONVERT(VARCHAR(10), b.booking_date, 23) as booking_date,

        CONVERT(VARCHAR(5), b.booking_time, 108) as booking_time,

        b.status,
        b.payment_status,
        b.payment_method,
        b.totalPrice,
        b.created_at,

        cu.name as customer_name,
        br.name as barber_name,
        s.name as service_name,
        s.price

      FROM Bookings b
      INNER JOIN Users cu 
        ON b.user_id = cu.id

      INNER JOIN Barbers br 
        ON b.barber_id = br.id

      INNER JOIN Services s 
        ON b.service_id = s.id

      WHERE 1 = 1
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
        AND b.booking_date = @booking_date
      `;

        request.input("booking_date", sql.Date, filter.booking_date);
      }

      query += `
      ORDER BY 
        b.booking_date DESC,
        b.booking_time DESC
    `;

      const result = await request.query(query);
      console.log(result.recordset[0]);
      return {
        success: true,
        data: result.recordset,
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
  /**
   * Internal function to lock slots for a booking
   */
  static async _lockSlotsForBooking(
    barber_id,
    booking_date,
    booking_time,
    bookingId,
  ) {
    try {
      const lockedSlots = getLockedSlotsForBooking(booking_time);

      const connection = getConnection();

      for (const slot of lockedSlots) {
        const formattedSlot = slot.length === 5 ? slot + ":00" : slot;

        console.log("LOCK SLOT:", formattedSlot);

        await connection
          .request()
          .input("barber_id", sql.Int, barber_id)
          .input("booking_date", sql.Date, booking_date)
          .input("slot_time", sql.VarChar, formattedSlot)
          .input("booking_id", sql.Int, bookingId).query(`
          INSERT INTO LockedSlots (
            barber_id,
            booking_date,
            slot_time,
            lockedByBookingId
          )
          VALUES (
            @barber_id,
            @booking_date,
            @slot_time,
            @booking_id
          )
        `);
      }
    } catch (error) {
      console.error("LOCK SLOT ERROR:", error);

      throw new Error(`Failed to lock slots: ${error.message}`);
    }
  }
}

module.exports = BookingService;
