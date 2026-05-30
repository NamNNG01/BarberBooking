const { getConnection } = require('../config/database');

const healthCheck = async (req, res) => {
  try {
    // Check database connection
    const connection = getConnection();
    const result = await connection.request().query('SELECT 1 as connected');

    res.status(200).json({
      success: true,
      message: 'Server running',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'connected',
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      message: 'Server unavailable',
      timestamp: new Date().toISOString(),
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  healthCheck
};
