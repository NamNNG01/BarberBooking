const sql = require('mssql');
require('dotenv').config();

const config = {
  server: process.env.DB_SERVER || 'localhost',
  authentication: {
    type: 'default',
    options: {
      userName: process.env.DB_USER || 'sa',
      password: process.env.DB_PASSWORD || ''
    }
  },
  options: {
    database: process.env.DB_NAME || 'BarberBookingDB',
    trustedConnection: false,
    encrypt: true,
    trustServerCertificate: true,
    connectTimeout: 30000,
    requestTimeout: 30000
  }
};

let connectionPool = null;

const initializeDatabase = async () => {
  try {
    connectionPool = new sql.ConnectionPool(config);
    await connectionPool.connect();
    console.log('✓ Database connected successfully');
    return connectionPool;
  } catch (error) {
    console.error('✗ Database connection failed:', error.message);
    throw error;
  }
};

const getConnection = () => {
  if (!connectionPool) {
    throw new Error('Database connection pool not initialized');
  }
  return connectionPool;
};

const closeConnection = async () => {
  try {
    if (connectionPool) {
      await connectionPool.close();
      console.log('✓ Database connection closed');
    }
  } catch (error) {
    console.error('✗ Error closing database connection:', error.message);
  }
};

module.exports = {
  initializeDatabase,
  getConnection,
  closeConnection,
  sql
};
