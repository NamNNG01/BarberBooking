const PaymentService = require("../services/paymentService");
const VNPayService = require("../services/vnpayService");
const BookingService = require("../services/bookingService");
const { getConnection, sql } = require("../config/database");
const {
  ERROR_MESSAGES,
  USER_ROLES,
  BOOKING_STATUS,
  PAYMENT_STATUS,
} = require("../constants/enums");

const vnpayService = new VNPayService();

class PaymentController {
  /**
   * POST /api/payments/create-payment-url
   * Create VNPay payment URL
   */
  static async createPaymentUrl(req, res) {
    try {
      const { booking_id } = req.body;

      if (!booking_id) {
        return res.status(400).json({
          success: false,
          message: "booking_id is required",
        });
      }

      const result = await PaymentService.createPaymentUrl(booking_id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * POST /api/payments/vnpay-callback
   * Handle VNPay callback (mock)
   */
  static async handleVNPayCallback(req, res) {
    try {
      const { booking_id, status, transaction_id } = req.body;

      if (!booking_id || !status) {
        return res.status(400).json({
          success: false,
          message: "booking_id and status are required",
        });
      }

      const callbackData = {
        booking_id: parseInt(booking_id),
        status: status.toUpperCase(),
        transaction_id: transaction_id || `auto-${Date.now()}`,
      };

      const result = await PaymentService.handlePaymentCallback(callbackData);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * POST /api/payments/simulate
   * Simulate payment (for testing)
   */
  static async simulatePayment(req, res) {
    try {
      // Only in development/testing
      if (process.env.NODE_ENV === "production") {
        return res.status(403).json({
          success: false,
          message: "Simulated payments not available in production",
        });
      }

      const { booking_id } = req.body;

      if (!booking_id) {
        return res.status(400).json({
          success: false,
          message: "booking_id is required",
        });
      }

      const result = await PaymentService.simulatePayment(booking_id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * GET /api/payments/history/:booking_id
   * Get payment history for a booking
   */
  static async getPaymentHistory(req, res) {
    try {
      const { booking_id } = req.params;

      const result = await PaymentService.getPaymentHistory(booking_id);
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * POST /api/payments/refund/:booking_id
   * Refund payment (when booking cancelled)
   */
  static async refundPayment(req, res) {
    try {
      const { booking_id } = req.params;

      // Only ADMIN can refund
      if (req.user.role !== USER_ROLES.ADMIN) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN,
        });
      }

      const { allow_refund } = req.body;

      const result = await PaymentService.refundPayment(
        booking_id,
        allow_refund,
      );
      res.status(200).json(result);
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * POST /api/payments/create-vnpay
   * Generate VNPay payment URL for a booking
   */
  static async createVNPayUrl(req, res) {
    try {
      const { bookingId } = req.body;
      const userId = req.user?.id;

      if (!bookingId) {
        return res.status(400).json({
          success: false,
          message: "bookingId is required",
        });
      }

      const connection = getConnection();

      // Get booking details
      const bookingResult = await connection
        .request()
        .input("id", sql.Int, bookingId).query(`
          SELECT id, user_id, barber_id, totalPrice, payment_method, payment_status, status
          FROM Bookings
          WHERE id = @id
        `);

      if (bookingResult.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: ERROR_MESSAGES.NOT_FOUND,
        });
      }

      const booking = bookingResult.recordset[0];

      // Verify user owns this booking
      if (userId && booking.user_id !== userId) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN,
        });
      }

      // Verify payment method is VNPAY
      if (booking.payment_method !== "VNPAY") {
        return res.status(400).json({
          success: false,
          message: "This booking is not set up for VNPAY payment",
        });
      }

      // Generate VNPay payment URL
      const paymentUrlData = await vnpayService.generatePaymentUrl({
        bookingId: bookingId,
        amount: booking.totalPrice,
        customerId: booking.user_id,
      });

      // Store payment record with payment_code
      await connection
        .request()
        .input("booking_id", sql.Int, bookingId)
        .input("amount", sql.Decimal(10, 2), booking.totalPrice)
        .input("payment_method", sql.NVarChar, "VNPAY")
        .input("payment_status", sql.NVarChar, PAYMENT_STATUS.PENDING)
        .input("payment_code", sql.NVarChar, paymentUrlData.data.paymentCode)
        .input("attempt_number", sql.Int, 1)
        .input("retry_count", sql.Int, 0).query(`
          INSERT INTO Payments (booking_id, amount, payment_method, payment_status, payment_code, attempt_number, retry_count)
          VALUES (@booking_id, @amount, @payment_method, @payment_status, @payment_code, @attempt_number, @retry_count)
        `);

      return res.status(200).json({
        success: true,
        message: "VNPay payment URL generated",
        data: {
          bookingId: bookingId,
          paymentUrl: paymentUrlData.data.paymentUrl,
          paymentCode: paymentUrlData.data.paymentCode,
          amount: paymentUrlData.data.amount,
        },
      });
    } catch (error) {
      console.error("Create VNPay URL Error:", error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }

  /**
   * GET /api/payments/vnpay-return
   * Handle VNPay callback/return
   */
  static async handleVNPayReturn(req, res) {
    try {
      // Verify callback
      const verifyResult = await vnpayService.verifyCallback(req.query);

      if (!verifyResult.isValid) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment callback",
          error: verifyResult.error,
        });
      }

      const callbackData = verifyResult.data;
      const bookingId = vnpayService.extractBookingId(callbackData.paymentCode);
      const connection = getConnection();

      // Get booking
      const bookingResult = await connection
        .request()
        .input("id", sql.Int, bookingId).query(`
          SELECT id, payment_status, status
          FROM Bookings
          WHERE id = @id
        `);

      if (bookingResult.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      const booking = bookingResult.recordset[0];

      // Handle payment success
      if (callbackData.isSuccess) {
        // Update booking to CONFIRMED
        await connection
          .request()
          .input("id", sql.Int, bookingId)
          .input("status", sql.NVarChar, BOOKING_STATUS.CONFIRMED)
          .input("payment_status", sql.NVarChar, PAYMENT_STATUS.PAID).query(`
            UPDATE Bookings
            SET status = @status, payment_status = @payment_status
            WHERE id = @id
          `);

        // Update payment record
        await connection
          .request()
          .input("booking_id", sql.Int, bookingId)
          .input("payment_code", sql.NVarChar, callbackData.paymentCode)
          .input("payment_status", sql.NVarChar, PAYMENT_STATUS.PAID)
          .input("transaction_id", sql.NVarChar, callbackData.transactionNo)
          .input("vnpay_response", sql.NVarChar, JSON.stringify(callbackData))
          .query(`
            UPDATE Payments
            SET payment_status = @payment_status,
                transaction_id = @transaction_id,
                vnpay_response = @vnpay_response
            WHERE booking_id = @booking_id AND payment_code = @payment_code
          `);

        // Lock slots
        const bookingDetailsResult = await connection
          .request()
          .input("id", sql.Int, bookingId).query(`
            SELECT barber_id, booking_date, booking_time
            FROM Bookings
            WHERE id = @id
          `);

        if (bookingDetailsResult.recordset.length > 0) {
          const details = bookingDetailsResult.recordset[0];
          await BookingService._lockSlotsForBooking(
            details.barber_id,
            details.booking_date,
            details.booking_time,
            bookingId,
          );
        }

        const appUrl =
          `${process.env.APP_RETURN_URL}` +
          `?success=true` +
          `&bookingId=${bookingId}` +
          `&status=${BOOKING_STATUS.CONFIRMED}` +
          `&paymentStatus=${PAYMENT_STATUS.PAID}`;

        console.log("REDIRECT TO:", appUrl);

        return res.redirect(appUrl);
      } else {
        // Payment failed
        const failureReason = vnpayService.getResponseMessage(
          callbackData.responseCode,
        );

        // Update payment record
        await connection
          .request()
          .input("booking_id", sql.Int, bookingId)
          .input("payment_code", sql.NVarChar, callbackData.paymentCode)
          .input("payment_status", sql.NVarChar, PAYMENT_STATUS.FAILED)
          .input("failed_reason", sql.NVarChar, failureReason)
          .input("vnpay_response", sql.NVarChar, JSON.stringify(callbackData))
          .query(`
    UPDATE Payments
    SET payment_status=@payment_status,
        failed_reason=@failed_reason,
        vnpay_response=@vnpay_response
    WHERE booking_id=@booking_id
      AND payment_code=@payment_code
  `);

        // UPDATE BOOKING -> FAILED / CANCELLED
        await connection
          .request()
          .input("id", sql.Int, bookingId)
          .input("status", sql.NVarChar, BOOKING_STATUS.CANCELLED)
          .input("payment_status", sql.NVarChar, PAYMENT_STATUS.FAILED).query(`
    UPDATE Bookings
    SET status=@status,
        payment_status=@payment_status
    WHERE id=@id
  `);

        const appUrl =
          `${process.env.APP_RETURN_URL}` +
          `?success=false` +
          `&bookingId=${bookingId}` +
          `&status=${BOOKING_STATUS.CANCELLED}` +
          `&paymentStatus=${PAYMENT_STATUS.FAILED}` +
          `&reason=${encodeURIComponent(failureReason)}`;

        console.log("REDIRECT TO:", appUrl);

        return res.redirect(appUrl);
      }
    } catch (error) {
      console.error("VNPay Return Handler Error:", error);
      return res.status(500).json({
        success: false,
        message: "Payment processing error",
        error: error.message,
      });
    }
  }

  /**
   * POST /api/payments/retry/:bookingId
   * Retry VNPAY payment for a failed booking
   */
  static async retryVNPayment(req, res) {
    try {
      const { bookingId } = req.params;
      const userId = req.user?.id;

      if (!bookingId) {
        return res.status(400).json({
          success: false,
          message: "bookingId is required",
        });
      }

      const connection = getConnection();

      // Get booking
      const bookingResult = await connection
        .request()
        .input("id", sql.Int, bookingId).query(`
          SELECT id, user_id, totalPrice, payment_method, status, payment_status
          FROM Bookings
          WHERE id = @id
        `);

      if (bookingResult.recordset.length === 0) {
        return res.status(404).json({
          success: false,
          message: ERROR_MESSAGES.NOT_FOUND,
        });
      }

      const booking = bookingResult.recordset[0];

      // Verify user owns booking
      if (userId && booking.user_id !== userId) {
        return res.status(403).json({
          success: false,
          message: ERROR_MESSAGES.FORBIDDEN,
        });
      }

      // Verify booking is pending with failed payment
      if (booking.status !== BOOKING_STATUS.PENDING) {
        return res.status(400).json({
          success: false,
          message: "Booking is not in pending state",
        });
      }

      if (booking.payment_status !== PAYMENT_STATUS.FAILED) {
        return res.status(400).json({
          success: false,
          message: "No failed payment to retry",
        });
      }

      // Get last payment attempt
      const lastPaymentResult = await connection
        .request()
        .input("booking_id", sql.Int, bookingId).query(`
          SELECT id, retry_count, attempt_number
          FROM Payments
          WHERE booking_id = @booking_id
          ORDER BY created_at DESC
        `);

      let retryCount = 0;
      let attemptNumber = 1;

      if (lastPaymentResult.recordset.length > 0) {
        const lastPayment = lastPaymentResult.recordset[0];
        retryCount = (lastPayment.retry_count || 0) + 1;
        attemptNumber = (lastPayment.attempt_number || 1) + 1;

        // Update last payment retry count
        await connection
          .request()
          .input("id", sql.Int, lastPayment.id)
          .input("retry_count", sql.Int, retryCount).query(`
            UPDATE Payments
            SET retry_count = @retry_count
            WHERE id = @id
          `);
      }

      // Generate new payment URL for retry
      const paymentUrlData = await vnpayService.generatePaymentUrl({
        bookingId: bookingId,
        amount: booking.totalPrice,
        customerId: booking.user_id,
      });

      // Create new payment record for retry
      await connection
        .request()
        .input("booking_id", sql.Int, bookingId)
        .input("amount", sql.Decimal(10, 2), booking.totalPrice)
        .input("payment_method", sql.NVarChar, "VNPAY")
        .input("payment_status", sql.NVarChar, PAYMENT_STATUS.PENDING)
        .input("payment_code", sql.NVarChar, paymentUrlData.data.paymentCode)
        .input("attempt_number", sql.Int, attemptNumber)
        .input("retry_count", sql.Int, retryCount).query(`
          INSERT INTO Payments (booking_id, amount, payment_method, payment_status, payment_code, attempt_number, retry_count)
          VALUES (@booking_id, @amount, @payment_method, @payment_status, @payment_code, @attempt_number, @retry_count)
        `);

      // Update booking payment_status back to PENDING
      await connection
        .request()
        .input("id", sql.Int, bookingId)
        .input("payment_status", sql.NVarChar, PAYMENT_STATUS.PENDING).query(`
          UPDATE Bookings
          SET payment_status = @payment_status
          WHERE id = @id
        `);

      return res.status(200).json({
        success: true,
        message: `Retry attempt #${attemptNumber} - Payment URL generated`,
        data: {
          bookingId: bookingId,
          paymentUrl: paymentUrlData.data.paymentUrl,
          paymentCode: paymentUrlData.data.paymentCode,
          amount: paymentUrlData.data.amount,
          attemptNumber: attemptNumber,
          retryCount: retryCount,
        },
      });
    } catch (error) {
      console.error("Retry VNPay Error:", error);
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
  /**
   * GET /api/payments/mock-page
   * Display mock VNPay payment page
   */
  static async showMockPaymentPage(req, res) {
    try {
      const { booking_id, amount } = req.query;

      if (!booking_id || !amount) {
        return res.status(400).json({
          success: false,
          message: "booking_id and amount are required",
        });
      }

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Mock VNPay Payment</title>
          <style>
            body {
              font-family: Arial;
              margin: 40px;
            }

            .payment-box {
              border: 1px solid #ddd;
              padding: 20px;
              max-width: 500px;
            }

            button {
              padding: 10px 20px;
              margin: 5px;
              cursor: pointer;
            }

            .success {
              background: green;
              color: white;
            }

            .failed {
              background: red;
              color: white;
            }
          </style>
        </head>

        <body>
          <div class="payment-box">
            <h2>Mock VNPay Payment Gateway</h2>

            <p>
              <strong>Booking ID:</strong>
              ${booking_id}
            </p>

            <p>
              <strong>Amount:</strong>
              ${amount} VND
            </p>

            <form action="/api/payments/vnpay-callback" method="POST">

              <input
                type="hidden"
                name="booking_id"
                value="${booking_id}"
              />

              <input
                type="hidden"
                name="amount"
                value="${amount}"
              />

              <input
                type="hidden"
                name="transaction_id"
                value="MOCK_TXN_${booking_id}_${Date.now()}"
              />

              <button
                type="submit"
                name="status"
                value="SUCCESS"
                class="success"
              >
                ✓ Payment Success
              </button>

              <button
                type="submit"
                name="status"
                value="FAILED"
                class="failed"
              >
                ✗ Payment Failed
              </button>

            </form>
          </div>
        </body>

        </html>
      `;

      res.setHeader("Content-Type", "text/html");
      res.send(html);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  }
}

module.exports = PaymentController;
