const express = require('express');
const router = express.Router();
const BarberController = require('../controllers/barberController');
const { authMiddleware } = require('../middleware/auth');

// GET /api/barbers - Get all barbers (public)
router.get('/', BarberController.getAllBarbers);

// GET /api/barbers/search - Search barbers
router.get('/search', BarberController.searchBarbers);

// GET /api/barbers/:id - Get barber by ID (public)
router.get('/:id', BarberController.getBarberById);

// GET /api/barbers/:id/rating - Get barber rating
router.get('/:id/rating', BarberController.getBarberRating);

// POST /api/barbers - Create barber profile (admin only)
router.post('/', authMiddleware, BarberController.createBarber);

// PUT /api/barbers/:id - Update barber profile (admin only)
router.put('/:id', authMiddleware, BarberController.updateBarber);

// DELETE /api/barbers/:id - Delete barber profile (admin only)
router.delete('/:id', authMiddleware, BarberController.deleteBarber);

module.exports = router;
