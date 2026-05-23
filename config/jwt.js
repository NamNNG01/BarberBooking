require('dotenv').config();

const jwtConfig = {
  secret: process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_this_in_production',
  expiresIn: process.env.JWT_EXPIRE || '7d',
  algorithm: 'HS256'
};

module.exports = jwtConfig;
