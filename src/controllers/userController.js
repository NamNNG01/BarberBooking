const { getConnection, sql } = require('../config/database');
const { hashPassword, comparePassword, generateToken } = require('../utils/auth');
const { validatePassword, validateRequired, validatePhone } = require('../utils/validation');

// POST /api/auth/register
const registerUser = async (req, res) => {
  try {
    const { name, phone, password, role } = req.body;

    // Validation
    const missing = validateRequired(['name', 'phone', 'password'], req.body);
    if (missing) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }

    // Validate phone format
    if (!validatePhone(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid phone format'
      });
    }

    // Validate password strength
    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters with uppercase, lowercase, and numbers'
      });
    }

    // Validate role if provided
    const validRoles = ['CUSTOMER', 'BARBER', 'ADMIN'];
    const userRole = role || 'CUSTOMER';
    if (!validRoles.includes(userRole)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Must be one of: ${validRoles.join(', ')}`
      });
    }

    const connection = getConnection();

    // Check if phone already exists
    const checkUser = await connection.request()
      .input('phone', sql.NVarChar, phone)
      .query('SELECT id FROM Users WHERE phone = @phone');

    if (checkUser.recordset.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Phone number already registered'
      });
    }

    // Hash password
    const hashedPassword = await hashPassword(password);

    // Insert user
    const result = await connection.request()
      .input('name', sql.NVarChar, name)
      .input('phone', sql.NVarChar, phone)
      .input('password', sql.NVarChar, hashedPassword)
      .input('role', sql.NVarChar, userRole)
      .input('status', sql.NVarChar, 'ACTIVE')
      .input('created_at', sql.DateTime, new Date())
      .query(`INSERT INTO Users (name, phone, password, role, status, created_at)
              VALUES (@name, @phone, @password, @role, @status, @created_at)
              SELECT SCOPE_IDENTITY() as id`);

    const user_id = result.recordset[0].id;

    // Generate token
    const token = generateToken({
      id: user_id,
      phone: phone,
      role: userRole
    });

    res.status(201).json({
      success: true,
      data: {
        id: user_id,
        name,
        phone,
        role: userRole,
        status: 'ACTIVE',
        token
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Registration failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// POST /api/auth/login
const loginUser = async (req, res) => {
  try {
    const { phone, password } = req.body;

    // Validation
    const missing = validateRequired(['phone', 'password'], req.body);
    if (missing) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }

    const connection = getConnection();

    // Find user by phone
    const user = await connection.request()
      .input('phone', sql.NVarChar, phone)
      .query('SELECT id, name, phone, password, role, status FROM Users WHERE phone = @phone');

    if (user.recordset.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid phone or password'
      });
    }

    const userData = user.recordset[0];

    // Check if account is locked
    if (userData.status === 'LOCKED') {
      return res.status(403).json({
        success: false,
        message: 'Account is locked. Please contact support.'
      });
    }

    // Compare password
    const isPasswordValid = await comparePassword(password, userData.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid phone or password'
      });
    }

    // Generate token
    const token = generateToken({
      id: userData.id,
      phone: userData.phone,
      role: userData.role
    });

    // Update last login
    await connection.request()
      .input('id', sql.Int, userData.id)
      .input('last_login', sql.DateTime, new Date())
      .query('UPDATE Users SET last_login = @last_login WHERE id = @id');

    res.status(200).json({
      success: true,
      data: {
        id: userData.id,
        name: userData.name,
        phone: userData.phone,
        role: userData.role,
        status: userData.status,
        token
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// GET /api/auth/me (Protected)
const getCurrentUser = async (req, res) => {
  try {
    // Get user from JWT middleware (attached to req.user)
    const user_id = req.user.id;
    const connection = getConnection();

    // Fetch user from database
    const user = await connection.request()
      .input('id', sql.Int, user_id)
      .query('SELECT id, name, phone, role, status, created_at, last_login FROM Users WHERE id = @id');

    if (user.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const userData = user.recordset[0];

    res.status(200).json({
      success: true,
      data: userData
    });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve user information',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser
};
