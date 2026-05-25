const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const { authMiddleware } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// All admin routes require admin role
router.use(authMiddleware);
router.use(authorize(['ADMIN']));

// ==================== DASHBOARD & ANALYTICS ====================

// GET /api/admin/stats/overview
router.get('/stats/overview', AdminController.getStatsOverview);

// GET /api/admin/stats/revenue
router.get('/stats/revenue', AdminController.getStatsRevenue);

// GET /api/admin/stats/top-barbers
router.get('/stats/top-barbers', AdminController.getStatsTopBarbers);

// GET /api/admin/dashboard
router.get('/dashboard', AdminController.getDashboard);

// GET /api/admin/revenue-report
router.get('/revenue-report', AdminController.getRevenueReport);

// GET /api/admin/top-barbers
router.get('/top-barbers', AdminController.getTopBarbers);

// GET /api/admin/customer-analytics
router.get('/customer-analytics', AdminController.getCustomerAnalytics);

// GET /api/admin/booking-analytics
router.get('/booking-analytics', AdminController.getBookingAnalytics);

// GET /api/admin/service-popularity
router.get('/service-popularity', AdminController.getServicePopularity);

// GET /api/admin/barber/:id/performance
router.get('/barber/:id/performance', AdminController.getBarberPerformance);

// ==================== USER MANAGEMENT ====================

// GET /api/admin/users
router.get('/users', AdminController.getAllUsers);

// GET /api/admin/users/:id
router.get('/users/:id', AdminController.getUserById);

// POST /api/admin/users/:id/lock
router.post('/users/:id/lock', AdminController.lockUser);

// POST /api/admin/users/:id/unlock
router.post('/users/:id/unlock', AdminController.unlockUser);

// DELETE /api/admin/users/:id
router.delete('/users/:id', AdminController.deleteUser);

// GET /api/admin/user-statistics
router.get('/user-statistics', AdminController.getUserStatistics);

// ==================== BARBER MANAGEMENT ====================

// GET /api/admin/barbers
router.get('/barbers', AdminController.getAllBarbers);

// POST /api/admin/barbers/:id/deactivate
router.post('/barbers/:id/deactivate', AdminController.deactivateBarber);

// POST /api/admin/barbers/:id/activate
router.post('/barbers/:id/activate', AdminController.activateBarber);

// ==================== BOOKING MANAGEMENT ====================

// GET /api/admin/bookings
router.get('/bookings', AdminController.getAllBookings);

// GET /api/admin/bookings/unpaid
router.get('/bookings/unpaid', AdminController.getUnpaidBookings);

// GET /api/admin/bookings/pending
router.get('/bookings/pending', AdminController.getPendingBookings);

// GET /api/admin/bookings/cancelled
router.get('/bookings/cancelled', AdminController.getCancelledBookings);

// GET /api/admin/bookings/date-range
router.get('/bookings/date-range', AdminController.getBookingsByDateRange);

// GET /api/admin/bookings/:id
router.get('/bookings/:id', AdminController.getBookingDetail);

// POST /api/admin/bookings/:id/cancel
router.post('/bookings/:id/cancel', AdminController.forceCancelBooking);

// PUT /api/admin/bookings/:id/status
router.put('/bookings/:id/status', AdminController.overrideBookingStatus);
router.post('/users', AdminController.createUser);

module.exports = router;
