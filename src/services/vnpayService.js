const crypto = require("crypto");
const { VNPay, ignoreLogger, ProductCode, VnpLocale } = require("vnpay");
/**
 * VNPay Service for handling VNPay payment integration
 * Uses VNPay sandbox for testing
 */
class VNPayService {
  constructor() {
    this.vnpay = new VNPay({
      tmnCode: process.env.VNP_TMNCODE,
      secureSecret: process.env.VNP_SECRET,

      vnpayHost:
        process.env.VNP_HOST ||
        "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",

      testMode: true,

      hashAlgorithm: "SHA512",

      loggerFn: ignoreLogger,
    });
  }

  /**
   * Generate VNPay payment URL
   * @param {Object} paymentData - Payment data { bookingId, amount, customerId, email, phone }
   * @returns {Object} { paymentUrl, paymentCode }
   */
  async generatePaymentUrl(paymentData) {
    try {
      const {
        bookingId,
        amount,
        customerId,
        email = "customer@barber.com",
        phone = "0000000000",
      } = paymentData;

      if (!bookingId || !amount) {
        throw new Error("Missing required payment data");
      }

      // Generate unique payment code (order ID for VNPay)
      const paymentCode = `BOOKING_${bookingId}_${Date.now()}`;

      // Generate payment URL using vnpay package
      const paymentUrl = this.vnpay.buildPaymentUrl({
        vnp_Amount: amount, // VNPay expects amount in cents
        vnp_CreateDate: this.getDateTime(), // YYYYMMDDHHMISS
        vnp_CurrCode: "VND",
        vnp_IpAddr: "127.0.0.1", // In production, use actual IP from request
        vnp_Locale: "vn",
        vnp_OrderInfo: `Booking #${bookingId} payment`,
        vnp_OrderType: "billpayment",
        vnp_ReturnUrl: process.env.RETURN_URL || "myapp://payment-result",
        vnp_TxnRef: paymentCode, // Unique transaction reference
        vnp_ExpireDate: this.getExpireDateTime(), // Expire in 15 minutes
      });

      return {
        success: true,
        data: {
          paymentUrl: paymentUrl,
          paymentCode: paymentCode,
          amount: amount,
          bookingId: bookingId,
          message: "Payment URL generated successfully",
        },
      };
    } catch (error) {
      console.error("VNPay URL Generation Error:", error);
      throw new Error(`Failed to generate payment URL: ${error.message}`);
    }
  }

  /**
   * Verify VNPay callback response
   * @param {Object} queryData - Query parameters from VNPay callback
   * @returns {Object} { isValid, data }
   */
  async verifyCallback(queryData) {
    try {
      const secureHash = queryData.vnp_SecureHash;

      const verify = this.vnpay.verifyReturnUrl(queryData);

      if (!verify.isVerified) {
        return {
          success: false,
          isValid: false,
          error: "Invalid secure hash",
        };
      }

      const isSuccess = queryData.vnp_ResponseCode === "00";

      return {
        success: true,

        isValid: true,

        data: {
          isSuccess,

          responseCode: queryData.vnp_ResponseCode,

          paymentCode: queryData.vnp_TxnRef,

          transactionNo: queryData.vnp_TransactionNo,

          bankCode: queryData.vnp_BankCode,

          amount: Number(queryData.vnp_Amount),

          payDate: queryData.vnp_PayDate,

          response: queryData,
        },
      };
    } catch (err) {
      throw err;
    }
  }

  /**
   * Extract booking ID from payment code
   * @param {string} paymentCode - Payment code (BOOKING_123_timestamp)
   * @returns {number} bookingId
   */
  extractBookingId(paymentCode) {
    try {
      const parts = paymentCode.split("_");
      if (parts[0] !== "BOOKING") {
        throw new Error("Invalid payment code format");
      }
      return parseInt(parts[1]);
    } catch (error) {
      throw new Error(`Failed to extract booking ID: ${error.message}`);
    }
  }

  /**
   * Get current datetime in VNPay format (YYYYMMDDHHMISS)
   */
  getDateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    const seconds = String(now.getSeconds()).padStart(2, "0");

    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  /**
   * Get expire datetime (15 minutes from now) in VNPay format
   */
  getExpireDateTime() {
    const expireTime = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    const year = expireTime.getFullYear();
    const month = String(expireTime.getMonth() + 1).padStart(2, "0");
    const day = String(expireTime.getDate()).padStart(2, "0");
    const hours = String(expireTime.getHours()).padStart(2, "0");
    const minutes = String(expireTime.getMinutes()).padStart(2, "0");
    const seconds = String(expireTime.getSeconds()).padStart(2, "0");

    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  /**
   * Format response code to human readable message
   */
  getResponseMessage(responseCode) {
    const messages = {
      "00": "Payment successful",
      "01": "Payment failed",
      "02": "Payment failed",
      "04": "Payment canceled",
      "05": "Payment pending",
      "07": "Payment declined",
      "08": "Payment error",
      "09": "Payment timeout",
      10: "Payment unknown error",
      11: "Payment authentication error",
      12: "Payment merchant error",
    };

    return messages[responseCode] || "Unknown payment status";
  }
}

module.exports = VNPayService;
