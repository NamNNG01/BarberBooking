const express = require("express");
const router = express.Router();
const PaymentController = require("../controllers/paymentController");
const { authMiddleware } = require("../middleware/auth");

// ============ NEW VNPAY INTEGRATION ROUTES ============

// POST /api/payments/create-vnpay - Generate VNPay payment URL (authenticated)
router.post("/create-vnpay", authMiddleware, PaymentController.createVNPayUrl);

// GET /api/payments/vnpay-return - Handle VNPay callback/return (public)
router.get("/vnpay-return", PaymentController.handleVNPayReturn);

// POST /api/payments/retry/:bookingId - Retry failed VNPAY payment (authenticated)
router.post(
  "/retry/:bookingId",
  authMiddleware,
  PaymentController.retryVNPayment,
);

// GET /api/payments/booking/:bookingId - Get payment history for booking (authenticated)
router.get(
  "/booking/:bookingId",
  authMiddleware,
  PaymentController.getPaymentHistory,
);

// ============ LEGACY ENDPOINTS (Backward Compatibility) ============

// GET /api/payments/mock-gateway - Mock payment gateway (testing)

// GET /api/payments/history/:booking_id - Get payment history (deprecated, use /booking/:bookingId)
router.get(
  "/history/:booking_id",
  authMiddleware,
  PaymentController.getPaymentHistory,
);

// POST /api/payments/create-payment-url - Create VNPay payment URL (deprecated, use /create-vnpay)
router.post(
  "/create-payment-url",
  authMiddleware,
  PaymentController.createPaymentUrl,
);

// POST /api/payments/vnpay-callback - VNPay callback handler (deprecated, use /vnpay-return)
router.post("/vnpay-callback", PaymentController.handleVNPayCallback);

// POST /api/payments/simulate - Simulate payment (testing/development)
router.post("/simulate", authMiddleware, PaymentController.simulatePayment);

// POST /api/payments/refund/:booking_id - Refund payment (admin only)
router.post(
  "/refund/:booking_id",
  authMiddleware,
  PaymentController.refundPayment,
);
// GET /api/payments/mock-gateway - Mock payment gateway (testing)
// GET /api/payments/mock-gateway - Mock payment gateway (testing)
router.get(
   "/mock-gateway",
   PaymentController.showMockPaymentPage
);
module.exports = router;
