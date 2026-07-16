const { getConnection, sql } = require('../config/database');
const { ERROR_MESSAGES, PAYMENT_STATUS, PAYMENT_METHOD } = require('../constants/enums');
const BookingService = require('./bookingService');

class PaymentService {
  /**
   * Create VNPay payment URL
   * Prepare VNPAY payment flow
   */
  static async createPaymentUrl(bookingId, bookingData = {}) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();

      // Get booking details
      const bookingResult = await connection.request()
        .input('id', sql.Int, bookingId)
        .query(`
          SELECT id, totalPrice, payment_method, status
          FROM Bookings
          WHERE id = @id
        `);

      if (bookingResult.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const booking = bookingResult.recordset[0];

      // Validate payment method is VNPAY
      if (booking.payment_method !== PAYMENT_METHOD.VNPAY) {
        throw new Error('Payment URL can only be generated for VNPAY payments');
      }

      if (!booking.totalPrice || booking.totalPrice <= 0) {
        throw new Error('Invalid booking amount');
      }

      // Generate VNPay payment URL
      // In production, this would redirect to VNPay payment gateway
      const paymentUrl = this._generateMockPaymentUrl(bookingId, booking.totalPrice);

      return {
        success: true,
        data: {
          payment_url: paymentUrl,
          booking_id: bookingId,
          amount: booking.totalPrice,
          payment_method: PAYMENT_METHOD.VNPAY,
          message: 'Click the URL to complete payment (Mock Payment Gateway)'
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Handle VNPay callback
   * Mock payment verification
   */
  static async handlePaymentCallback(callbackData) {
    try {
      // Validate callback data
      if (!callbackData.booking_id || !callbackData.status) {
        throw new Error('Invalid callback data');
      }

      const bookingId = callbackData.booking_id;
      const paymentStatus = callbackData.status; // SUCCESS or FAILED

      const connection = getConnection();

      if (paymentStatus === 'SUCCESS') {
        // Mark booking as paid and confirm
        await connection.request()
          .input('id', sql.Int, bookingId)
          .input('payment_status', sql.NVarChar, PAYMENT_STATUS.PAID)
          .query(`
            UPDATE Bookings
            SET payment_status = @payment_status
            WHERE id = @id
          `);

        // Confirm booking (lock slots)
        await BookingService.confirmBooking(bookingId);

        // Record payment
        await this._recordPayment(bookingId, callbackData.transaction_id || 'mock-txn-' + Date.now());

        return {
          success: true,
          message: 'Payment successful and booking confirmed',
          data: {
            booking_id: bookingId,
            payment_status: PAYMENT_STATUS.PAID
          }
        };
      } else {
        // Mark payment as failed
        await connection.request()
          .input('id', sql.Int, bookingId)
          .input('payment_status', sql.NVarChar, PAYMENT_STATUS.FAILED)
          .query(`
            UPDATE Bookings
            SET payment_status = @payment_status
            WHERE id = @id
          `);

        return {
          success: false,
          message: 'Payment failed',
          data: {
            booking_id: bookingId,
            payment_status: PAYMENT_STATUS.FAILED
          }
        };
      }
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Simulate payment (for testing)
   * Success rate: 80%
   */
  static async simulatePayment(bookingId) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      // Randomly decide success (80% success rate)
      const isSuccess = Math.random() < 0.8;

      const callbackData = {
        booking_id: bookingId,
        status: isSuccess ? 'SUCCESS' : 'FAILED',
        transaction_id: 'MOCK_TXN_' + bookingId + '_' + Date.now(),
        timestamp: new Date().toISOString()
      };

      const result = await this.handlePaymentCallback(callbackData);

      return {
        ...result,
        payment_data: {
          transaction_id: callbackData.transaction_id,
          simulated_at: callbackData.timestamp
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Get payment history for a booking
   */
  static async getPaymentHistory(bookingId) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      const connection = getConnection();
      const result = await connection.request()
        .input('booking_id', sql.Int, bookingId)
        .query(`
          SELECT id, booking_id, amount, payment_method, payment_status, transaction_id, created_at, updated_at
          FROM Payments
          WHERE booking_id = @booking_id
          ORDER BY created_at DESC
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
   * Internal function to record payment
   */
  static async _recordPayment(bookingId, transactionId) {
    try {
      const connection = getConnection();

      // Get booking amount and payment method
      const bookingResult = await connection.request()
        .input('id', sql.Int, bookingId)
        .query('SELECT totalPrice, payment_method FROM Bookings WHERE id = @id');

      if (bookingResult.recordset.length === 0) {
        throw new Error(ERROR_MESSAGES.NOT_FOUND);
      }

      const booking = bookingResult.recordset[0];
      const paymentAmount = booking.totalPrice;
      const paymentMethod = booking.payment_method || PAYMENT_METHOD.VNPAY;

      // Record payment
      await connection.request()
        .input('booking_id', sql.Int, bookingId)
        .input('amount', sql.Decimal(10, 2), paymentAmount)
        .input('payment_method', sql.NVarChar, paymentMethod)
        .input('payment_status', sql.NVarChar, PAYMENT_STATUS.PAID)
        .input('transaction_id', sql.NVarChar, transactionId)
        .query(`
          INSERT INTO Payments (booking_id, amount, payment_method, payment_status, transaction_id)
          VALUES (@booking_id, @amount, @payment_method, @payment_status, @transaction_id)
        `);
    } catch (error) {
      throw new Error(`Failed to record payment: ${error.message}`);
    }
  }

  /**
   * Generate mock VNPay payment URL
   */
  static _generateMockPaymentUrl(bookingId, amount) {
    // In production, this would be a real VNPay URL
    const mockPaymentGatewayUrl = process.env.MOCK_PAYMENT_URL || 'http://localhost:3000/api/payments/mock-gateway';

    return `${mockPaymentGatewayUrl}?booking_id=${bookingId}&amount=${amount}&timestamp=${Date.now()}`;
  }

  /**
   * Refund payment (when booking cancelled)
   * All refunds are available now (no more non-refundable deposits for TOP_TIER)
   */
  static async refundPayment(bookingId, allowRefund = false) {
    try {
      if (!bookingId || isNaN(bookingId)) {
        throw new Error(ERROR_MESSAGES.INVALID_INPUT);
      }

      if (!allowRefund) {
        return {
          success: false,
          message: 'Refund is not allowed for this booking',
          refundable: false
        };
      }

      const connection = getConnection();

      // Get payment info
      const paymentResult = await connection.request()
        .input('booking_id', sql.Int, bookingId)
        .query(`
          SELECT id, amount, payment_status
          FROM Payments
          WHERE booking_id = @booking_id
          ORDER BY created_at DESC
        `);

      if (paymentResult.recordset.length === 0) {
        return {
          success: false,
          message: 'No payment found for this booking',
          refundable: false
        };
      }

      const payment = paymentResult.recordset[0];

      if (payment.payment_status !== PAYMENT_STATUS.PAID) {
        return {
          success: false,
          message: 'Payment not marked as completed',
          refundable: false
        };
      }

      // Record refund (would call actual payment gateway in production)
      await connection.request()
        .input('booking_id', sql.Int, bookingId)
        .input('amount', sql.Decimal(10, 2), -payment.amount)
        .input('payment_method', sql.NVarChar, 'VNPAY_REFUND')
        .input('payment_status', sql.NVarChar, 'REFUNDED')
        .input('transaction_id', sql.NVarChar, 'REFUND_' + bookingId + '_' + Date.now())
        .query(`
          INSERT INTO Payments (booking_id, amount, payment_method, payment_status, transaction_id)
          VALUES (@booking_id, @amount, @payment_method, @payment_status, @transaction_id)
        `);

      return {
        success: true,
        message: 'Refund processed successfully',
        data: {
          booking_id: bookingId,
          refund_amount: payment.amount,
          transaction_id: 'REFUND_' + bookingId + '_' + Date.now()
        }
      };
    } catch (error) {
      throw new Error(error.message);
    }
  }
}

module.exports = PaymentService;
