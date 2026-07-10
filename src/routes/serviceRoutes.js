const express = require('express');
const router = express.Router();
const ServiceController = require('../controllers/serviceController');
const { authMiddleware } = require('../middleware/auth');

// GET /api/services - Get all services (public)
router.get('/', ServiceController.getAllServices);

// GET /api/services/search - Search services
router.get('/search', ServiceController.searchServices);

// GET /api/services/:id - Get service by ID (public)
router.get('/:id', ServiceController.getServiceById);

// POST /api/services - Create service (admin only)
router.post('/', authMiddleware, ServiceController.createService);

// PUT /api/services/:id - Update service (admin only)
router.put('/:id', authMiddleware, ServiceController.updateService);

// DELETE /api/services/:id - Delete service (admin only)
router.delete('/:id', authMiddleware, ServiceController.deleteService);

module.exports = router;
