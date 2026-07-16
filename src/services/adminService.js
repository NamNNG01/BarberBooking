const { getConnection, sql } = require('../config/database');
const { ERROR_MESSAGES, BOOKING_STATUS, PAYMENT_STATUS } = require('../constants/enums');

class AdminService {
  static async getStatsOverview() {
    try {
      const connection = getConnection();
      const result = await connection.request().query(`
        SELECT
          (SELECT COUNT(*) FROM Users) AS totalUsers,
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER') AS totalCustomers,
          (SELECT COUNT(*) FROM Users WHERE role = 'BARBER') AS totalBarbers,
          (SELECT COUNT(*) FROM Bookings) AS totalBookings,
          (SELECT COUNT(*) FROM Bookings WHERE status = 'COMPLETED') AS completedBookings,
          (SELECT COUNT(*) FROM Bookings WHERE status = 'CANCELLED') AS cancelledBookings,
          (SELECT ISNULL(SUM(CAST(s.price AS DECIMAL(15,2))), 0)
            FROM Bookings b
            INNER JOIN Services s ON b.service_id = s.id
            WHERE b.status = 'COMPLETED') AS totalRevenue,
          (SELECT ISNULL(SUM(CAST(s.price AS DECIMAL(15,2))), 0)
            FROM Bookings b
            INNER JOIN Services s ON b.service_id = s.id
            WHERE b.status = 'COMPLETED'
              AND YEAR(b.booking_date) = YEAR(GETDATE())
              AND MONTH(b.booking_date) = MONTH(GETDATE())) AS monthlyRevenue,
          (SELECT ISNULL(SUM(CAST(s.price AS DECIMAL(15,2))), 0)
            FROM Bookings b
            INNER JOIN Services s ON b.service_id = s.id
            WHERE b.status = 'COMPLETED'
              AND CAST(b.booking_date AS DATE) = CAST(GETDATE() AS DATE)) AS todayRevenue,
          (SELECT TOP 1 br.name
   FROM Bookings b
   INNER JOIN Barbers br ON b.barber_id = br.id
   GROUP BY br.name
   ORDER BY COUNT(*) DESC) AS topBookedBarber
      `);

      return { success: true, data: result.recordset[0] };
    } catch (error) {
      throw new Error(`${ERROR_MESSAGES.DATABASE_ERROR}: ${error.message}`);
    }
  }

  static async getStatsRevenue() {
    try {
      const connection = getConnection();
      const [byDay, byMonth, statusDistribution] = await Promise.all([
        connection.request().query(`
          SELECT
            CAST(b.booking_date AS DATE) AS period,
            ISNULL(SUM(CAST(s.price AS DECIMAL(15,2))), 0) AS revenue,
            COUNT(*) AS completedBookings
          FROM Bookings b
          INNER JOIN Services s ON b.service_id = s.id
          WHERE b.status = 'COMPLETED'
          GROUP BY CAST(b.booking_date AS DATE)
          ORDER BY period DESC
        `),
        connection.request().query(`
          SELECT
            CONCAT(YEAR(b.booking_date), '-', RIGHT('0' + CAST(MONTH(b.booking_date) AS VARCHAR(2)), 2)) AS period,
            ISNULL(SUM(CAST(s.price AS DECIMAL(15,2))), 0) AS revenue,
            COUNT(*) AS completedBookings
          FROM Bookings b
          INNER JOIN Services s ON b.service_id = s.id
          WHERE b.status = 'COMPLETED'
          GROUP BY YEAR(b.booking_date), MONTH(b.booking_date)
          ORDER BY YEAR(b.booking_date) DESC, MONTH(b.booking_date) DESC
        `),
        connection.request().query(`
          SELECT status, COUNT(*) AS count
          FROM Bookings
          GROUP BY status
        `)
      ]);

      return {
        success: true,
        data: {
          byDay: byDay.recordset,
          byMonth: byMonth.recordset,
          statusDistribution: statusDistribution.recordset
        }
      };
    } catch (error) {
      throw new Error(`${ERROR_MESSAGES.DATABASE_ERROR}: ${error.message}`);
    }
  }

  static async getStatsTopBarbers(limit = 10) {
    const connection = getConnection();

    const result = await connection.request()
      .input('limit', sql.Int, Number(limit) || 10)
      .query(`
      SELECT TOP (@limit)
        br.id,
        br.name,
        br.experience,
        br.rating,
        COUNT(b.id) AS bookingCount,
        SUM(CASE WHEN b.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completedBookings,
        ISNULL(SUM(CASE WHEN b.status = 'COMPLETED' THEN s.price ELSE 0 END), 0) AS revenue
      FROM Barbers br
      LEFT JOIN Bookings b ON br.id = b.barber_id
      LEFT JOIN Services s ON b.service_id = s.id
      GROUP BY br.id, br.name, br.experience, br.rating
      ORDER BY bookingCount DESC, br.rating DESC
    `);

    return { success: true, data: result.recordset };
  }

  /**
   * Get dashboard statistics
   */
  static async getDashboardStats() {
    try {
      const connection = getConnection();

      // Get total counts
      const countsResult = await connection.request().query(`
        SELECT
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER') as total_customers,
(SELECT COUNT(*) FROM Barbers) as total_barbers,
          (SELECT COUNT(*) FROM Services) as total_services,
          (SELECT COUNT(*) FROM Bookings) as total_bookings,
          (SELECT COUNT(*) FROM Bookings WHERE status = 'CONFIRMED') as confirmed_bookings,
          (SELECT COUNT(*) FROM Bookings WHERE status = 'COMPLETED') as completed_bookings,
          (SELECT COUNT(*) FROM Bookings WHERE status = 'CANCELLED') as cancelled_bookings
      `);

      // Get revenue
      const revenueResult = await connection.request().query(`
        SELECT
          SUM(CAST(p.amount AS DECIMAL(15,2))) as total_revenue,
          COUNT(p.id) as total_payments,
          (SELECT COUNT(*) FROM Payments WHERE payment_status = 'PAID') as paid_payments,
          (SELECT COUNT(*) FROM Payments WHERE payment_status = 'UNPAID') as unpaid_payments
        FROM Payments p
      `);

      // Get today's stats
      const todayResult = await connection.request().query(`
        SELECT
          COUNT(*) as today_bookings,
          (SELECT COUNT(*) FROM Bookings WHERE CAST(booking_date AS DATE) = CAST(GETDATE() AS DATE) AND status = 'COMPLETED') as today_completed
        FROM Bookings
        WHERE CAST(booking_date AS DATE) = CAST(GETDATE() AS DATE)
      `);

      const stats = countsResult.recordset[0];
      const revenue = revenueResult.recordset[0];
      const today = todayResult.recordset[0];

      return {
        success: true,
        data: {
          users: {
            total_customers: stats.total_customers || 0,
            total_barbers: stats.total_barbers || 0
          },
          services: stats.total_services || 0,
          bookings: {
            total: stats.total_bookings || 0,
            confirmed: stats.confirmed_bookings || 0,
            completed: stats.completed_bookings || 0,
            cancelled: stats.cancelled_bookings || 0
          },
          revenue: {
            total: revenue.total_revenue || 0,
            total_payments: revenue.total_payments || 0,
            paid_payments: revenue.paid_payments || 0,
            unpaid_payments: revenue.unpaid_payments || 0
          },
          today: {
            bookings: today.today_bookings || 0,
            completed: today.today_completed || 0
          }
        }
      };
    } catch (error) {
      throw new Error(`${ERROR_MESSAGES.DATABASE_ERROR}: ${error.message}`);
    }
  }

  /**
   * Get revenue report for date range
   */
  static async getRevenueReport(startDate, endDate) {
    try {
      if (!startDate || !endDate) {
        throw new Error('startDate and endDate are required');
      }

      const connection = getConnection();

      const result = await connection.request()
        .input('startDate', sql.Date, startDate)
        .input('endDate', sql.Date, endDate)
        .query(`
          SELECT
            CAST(b.booking_date AS DATE) as date,
            COUNT(b.id) as total_bookings,
            SUM(CAST(p.amount AS DECIMAL(15,2))) as revenue,
            COUNT(CASE WHEN b.status = 'COMPLETED' THEN 1 END) as completed_bookings,
            COUNT(CASE WHEN b.status = 'CANCELLED' THEN 1 END) as cancelled_bookings
          FROM Bookings b
          LEFT JOIN Payments p ON b.id = p.booking_id AND p.payment_status = 'PAID'
          WHERE CAST(b.booking_date AS DATE) BETWEEN @startDate AND @endDate
          GROUP BY CAST(b.booking_date AS DATE)
          ORDER BY CAST(b.booking_date AS DATE) DESC
        `);

      return {
        success: true,
        data: result.recordset,
        period: {
          start_date: startDate,
          end_date: endDate
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get top barbers
   */
  static async getTopBarbers(limit = 10) {
    try {
      if (isNaN(limit) || limit < 1) {
        limit = 10;
      }

      const connection = getConnection();

      const result = await connection.request()
        .input('limit', sql.Int, limit)
        .query(`
          SELECT TOP (@limit)
  b.id,
  b.name,
  b.rating,
  b.experience,
  b.tier,
  (SELECT COUNT(*) FROM Bookings WHERE barber_id = b.id AND status = 'COMPLETED') as total_completed_bookings,
  (SELECT COUNT(*) FROM Ratings WHERE barber_id = b.id) as total_ratings,
  (SELECT AVG(CAST(rating AS DECIMAL(3,2))) FROM Ratings WHERE barber_id = b.id) as average_rating
FROM Barbers b
WHERE b.is_active = 1
ORDER BY b.rating DESC
        `);

      return {
        success: true,
        data: result.recordset
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get customer analytics
   */
  static async getCustomerAnalytics() {
    try {
      const connection = getConnection();

      const result = await connection.request().query(`
        SELECT
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER') as total_customers,
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER' AND status = 'ACTIVE') as active_customers,
          (SELECT COUNT(*) FROM Users WHERE role = 'CUSTOMER' AND status = 'LOCKED') as locked_customers,
          (SELECT COUNT(DISTINCT user_id) FROM Bookings) as customers_with_bookings,
          (SELECT COUNT(DISTINCT user_id) FROM Bookings WHERE status = 'COMPLETED') as customers_with_completed_bookings,
          (SELECT TOP 1 u.name FROM Users u INNER JOIN (
            SELECT user_id, COUNT(*) as booking_count
            FROM Bookings
            GROUP BY user_id
          ) b ON u.id = b.user_id
          ORDER BY booking_count DESC) as top_customer_name,
          (SELECT MAX(booking_count) FROM (
            SELECT user_id, COUNT(*) as booking_count
            FROM Bookings
            GROUP BY user_id
          ) t) as top_customer_booking_count
        FROM Users
        WHERE role = 'CUSTOMER'
      `);

      return {
        success: true,
        data: result.recordset[0]
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get booking analytics
   */
  static async getBookingAnalytics() {
    try {
      const connection = getConnection();

      const result = await connection.request().query(`
        SELECT
          COUNT(*) as total_bookings,
          SUM(CASE WHEN status = 'PENDING_PAYMENT' THEN 1 ELSE 0 END) as pending_payment,
          SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed,
          SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed,
          SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelled,
          CAST(AVG(CAST(DATEDIFF(MINUTE, GETDATE(), booking_date * 1.0) AS DECIMAL)) AS INT) as avg_days_to_booking,
          COUNT(CASE WHEN CAST(booking_date AS DATE) = CAST(GETDATE() AS DATE) THEN 1 END) as today_bookings,
          COUNT(CASE WHEN DATEDIFF(DAY, CAST(GETDATE() AS DATE), booking_date) <= 7 THEN 1 END) as week_bookings,
          COUNT(CASE WHEN DATEDIFF(DAY, CAST(GETDATE() AS DATE), booking_date) <= 30 THEN 1 END) as month_bookings
        FROM Bookings
      `);

      return {
        success: true,
        data: result.recordset[0]
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get service popularity
   */
  static async getServicePopularity(limit = 10) {
    try {
      const connection = getConnection();

      const result = await connection.request()
        .input('limit', sql.Int, limit)
        .query(`
          SELECT TOP (@limit)
            s.id,
            s.name,
            s.price,
            s.duration,
            COUNT(b.id) as booking_count,
            COUNT(CASE WHEN b.status = 'COMPLETED' THEN 1 END) as completed_count,
            SUM(CAST(p.amount AS DECIMAL(15,2))) as total_revenue
          FROM Services s
          LEFT JOIN Bookings b ON s.id = b.service_id
          LEFT JOIN Payments p ON b.id = p.booking_id AND p.payment_status = 'PAID'
          WHERE s.is_active = 1
          GROUP BY s.id, s.name, s.price, s.duration
          ORDER BY booking_count DESC
        `);

      return {
        success: true,
        data: result.recordset
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get barber performance report
   */
  static async getBarberPerformanceReport(barber_id) {
    try {
      if (!barber_id || isNaN(barber_id)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      const result = await connection.request()
        .input('barber_id', sql.Int, barber_id)
        .query(`
         SELECT
  b.id,
  b.name,
  b.experience,
  b.rating,
  b.tier,
  (SELECT COUNT(*) FROM Bookings WHERE barber_id = @barber_id) as total_bookings,
  (SELECT COUNT(*) FROM Bookings WHERE barber_id = @barber_id AND status = 'COMPLETED') as completed_bookings,
  (SELECT COUNT(*) FROM Bookings WHERE barber_id = @barber_id AND status = 'CANCELLED') as cancelled_bookings,
  (SELECT COUNT(*) FROM Ratings WHERE barber_id = @barber_id) as total_ratings,
  (SELECT AVG(CAST(rating AS DECIMAL(3,2))) FROM Ratings WHERE barber_id = @barber_id) as average_rating,
  (SELECT SUM(p.amount)
   FROM Payments p
   INNER JOIN Bookings bk ON p.booking_id = bk.id
   WHERE bk.barber_id = @barber_id AND p.payment_status = 'PAID') as total_revenue,
  (SELECT COUNT(DISTINCT user_id) FROM Bookings WHERE barber_id = @barber_id) as unique_customers
FROM Barbers b
WHERE b.id = @barber_id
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
}

module.exports = AdminService;
