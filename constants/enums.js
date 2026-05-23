// Constants & Enums for Barber Booking System

// User roles
const USER_ROLES = {
  CUSTOMER: 'CUSTOMER',
  BARBER: 'BARBER',
  ADMIN: 'ADMIN'
};

// User status
const USER_STATUS = {
  ACTIVE: 'ACTIVE',
  LOCKED: 'LOCKED'
};

// Barber tier
const BARBER_TIER = {
  NORMAL: 'NORMAL',
  TOP_TIER: 'TOP_TIER'
};

// Booking status
const BOOKING_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  NO_SHOW: 'NO_SHOW'
};

// Payment status
const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  PAID: 'PAID',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED'
};

// Payment method
const PAYMENT_METHOD = {
  VNPAY: 'VNPAY',
  CASH: 'CASH'
};

// Working hours
const WORKING_HOURS = {
  START_HOUR: 9,      // 09:00
  END_HOUR: 20,       // 20:00
  SLOT_INTERVAL: 30   // 30 minutes
};

// Barber slot locking rules
const SLOT_LOCKING = {
  BEFORE_SLOT: 1,     // Lock 1 slot before
  AFTER_SLOT: 1       // Lock 1 slot after
};

// Deposit percentage for TOP_TIER barber - DEPRECATED (no longer used)
// Kept for reference only - all barbers now follow same payment flow
// const TOP_TIER_DEPOSIT_PERCENT = 50;

// Error messages
const ERROR_MESSAGES = {
  // Auth errors
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Forbidden - Access denied',
  INVALID_ROLE: 'Invalid user role',

  // Booking errors
  INVALID_BOOKING_TIME: 'Invalid booking time - outside working hours',
  SLOT_ALREADY_BOOKED: 'Time slot already booked by another customer',
  PAST_BOOKING_TIME: 'Cannot book past date/time',
  INVALID_BOOKING_DATE: 'Invalid booking date',
  INVALID_BOOKING_TIME_FORMAT: 'Invalid time format',
  DOUBLE_BOOKING: 'Customer already has booking at this time',
  LOCKED_SLOT: 'Selected slot is locked',

  // Barber errors
  BARBER_NOT_FOUND: 'Barber not found',
  INVALID_BARBER_DATA: 'Invalid barber data',

  // Service errors
  SERVICE_NOT_FOUND: 'Service not found',
  INVALID_SERVICE_DATA: 'Invalid service data',

  // Payment errors
  PAYMENT_FAILED: 'Payment failed',
  INVALID_PAYMENT_METHOD: 'Invalid payment method',

  // General errors
  NOT_FOUND: 'Resource not found',
  INVALID_INPUT: 'Invalid input data',
  DATABASE_ERROR: 'Database error occurred',
  INTERNAL_ERROR: 'Internal server error'
};

// Success messages
const SUCCESS_MESSAGES = {
  BOOKING_CREATED: 'Booking created successfully',
  BOOKING_CONFIRMED: 'Booking confirmed successfully',
  BOOKING_COMPLETED: 'Booking completed successfully',
  BOOKING_CANCELLED: 'Booking cancelled successfully',
  BARBER_CREATED: 'Barber created successfully',
  SERVICE_CREATED: 'Service created successfully',
  PAYMENT_SUCCESS: 'Payment successful',
  SLOT_AVAILABLE: 'Slot is available'
};

module.exports = {
  USER_ROLES,
  USER_STATUS,
  BARBER_TIER,
  BOOKING_STATUS,
  PAYMENT_STATUS,
  PAYMENT_METHOD,
  WORKING_HOURS,
  SLOT_LOCKING,
  ERROR_MESSAGES,
  SUCCESS_MESSAGES
};
