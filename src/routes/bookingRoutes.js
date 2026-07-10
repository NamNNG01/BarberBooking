const express = require('express');
const router = express.Router();
const BookingController = require('../controllers/bookingController');
const { authMiddleware } = require('../middleware/auth');

// GET /api/bookings/available-slots - Get available slots (public)
router.get('/available-slots', BookingController.getAvailableSlots);

// GET /api/bookings/occupied-slots - Get occupied slots (public, for frontend UI)
router.get('/occupied-slots', BookingController.getOccupiedSlots);

// GET /api/bookings - Get all bookings (admin only)
router.get('/', authMiddleware, BookingController.getAllBookings);

// GET /api/bookings/user/:id - Get customer bookings
router.get('/user/:id', authMiddleware, BookingController.getCustomerBookings);

// GET /api/bookings/barber/:id - Get barber bookings
router.get('/barber/:id', authMiddleware, BookingController.getBarberBookings);

// POST /api/bookings - Create booking (customer only)
router.post('/', authMiddleware, BookingController.createBooking);

// POST /api/bookings/:id/confirm - Confirm booking (after payment)
router.post('/:id/confirm', authMiddleware, BookingController.confirmBooking);

// PUT /api/bookings/:id/status - Update booking status (barber/admin)
router.put('/:id/status', authMiddleware, BookingController.updateBookingStatus);

// PUT /api/bookings/:id/cancel - Cancel booking
router.put('/:id/cancel', authMiddleware, BookingController.cancelBooking);

module.exports = router;
