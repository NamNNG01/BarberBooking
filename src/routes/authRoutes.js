const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getCurrentUser } = require('../controllers/userController');
const { authMiddleware } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// POST /api/auth/register - Register new user
router.post('/register', registerUser);

// POST /api/auth/login - User login
router.post('/login', loginUser);

// GET /api/auth/me - Get current user (protected)
router.get('/me', authMiddleware, getCurrentUser);

// GET /api/auth/profile - Get user profile (protected) - Alias for /me
router.get('/profile', authMiddleware, getCurrentUser);

// Example: Protected route for admin only
router.get('/admin/dashboard', authMiddleware, authorize(['ADMIN']), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Admin dashboard access granted',
    user: req.user
  });
});

// Example: Protected route for barber and admin
router.get('/barber/services', authMiddleware, authorize(['BARBER', 'ADMIN']), (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Barber services access granted',
    user: req.user
  });
});

module.exports = router;

