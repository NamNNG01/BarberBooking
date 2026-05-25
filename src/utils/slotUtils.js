// Booking Slots Utility Functions
const { WORKING_HOURS, SLOT_LOCKING } = require('../constants/enums');

/**
 * Generate all available time slots for a day
 * Generates slots every 30 minutes from 09:00 to 20:00
 */
const generateTimeSlots = () => {
  const slots = [];
  const startHour = WORKING_HOURS.START_HOUR;
  const endHour = WORKING_HOURS.END_HOUR;
  const interval = WORKING_HOURS.SLOT_INTERVAL;

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute = 0; minute < 60; minute += interval) {
      const timeString = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      slots.push(timeString);
    }
  }

  return slots;
};

/**
 * Check if time is within working hours
 */
const isWithinWorkingHours = (timeString) => {
  if (!timeString || typeof timeString !== 'string') {
    return false;
  }

  const [hours, minutes] = timeString.split(':').map(Number);

  if (isNaN(hours) || isNaN(minutes)) {
    return false;
  }

  const startHour = WORKING_HOURS.START_HOUR;
  const endHour = WORKING_HOURS.END_HOUR;

  if (hours < startHour || hours >= endHour) {
    return false;
  }

  if (hours === endHour - 1 && minutes > 0) {
    return false;
  }

  return true;
};

/**
 * Validate time format (HH:MM)
 */
const isValidTimeFormat = (timeString) => {
  if (!timeString || typeof timeString !== 'string') {
    return false;
  }

  const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
  return timeRegex.test(timeString);
};

/**
 * Get locked slots for a booking
 * Returns array of times that should be locked
 * Example: If booking at 09:30, lock 09:00, 09:30, 10:00
 */
const getLockedSlotsForBooking = (booking_time) => {
  const allSlots = generateTimeSlots();
  const bookingSlotIndex = allSlots.indexOf(booking_time);

  if (bookingSlotIndex === -1) {
    return [];
  }

  const lockedSlots = [];

  // Lock previous slot
  if (bookingSlotIndex > 0) {
    lockedSlots.push(allSlots[bookingSlotIndex - SLOT_LOCKING.BEFORE_SLOT]);
  }

  // Lock current slot
  lockedSlots.push(allSlots[bookingSlotIndex]);

  // Lock next slot
  if (bookingSlotIndex < allSlots.length - 1) {
    lockedSlots.push(allSlots[bookingSlotIndex + SLOT_LOCKING.AFTER_SLOT]);
  }

  return lockedSlots;
};

/**
 * Format time to HH:MM format
 */
const formatTime = (time) => {
  if (time instanceof Date) {
    return `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}`;
  }

  if (typeof time === 'string') {
    const parts = time.split(':');
    if (parts.length >= 2) {
      return `${String(parseInt(parts[0])).padStart(2, '0')}:${String(parseInt(parts[1])).padStart(2, '0')}`;
    }
  }

  return null;
};

/**
 * Convert date and time string to Date object
 */
const toDateTime = (dateString, timeString) => {
  try {
    const dateTime = new Date(`${dateString}T${timeString}`);
    return dateTime;
  } catch (error) {
    return null;
  }
};

/**
 * Check if booking date/time is in the future
 */
const isFutureDateTime = (dateString, timeString) => {
  const booking_dateTime = toDateTime(dateString, timeString);
  if (!booking_dateTime) {
    return false;
  }

  const now = new Date();
  return booking_dateTime > now;
};

/**
 * Check if date is in the future
 */
const isFutureDate = (dateString) => {
  try {
    const booking_date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return booking_date >= today;
  } catch (error) {
    return false;
  }
};

/**
 * Validate date format (YYYY-MM-DD)
 */
const isValidDateFormat = (dateString) => {
  if (!dateString || typeof dateString !== 'string') {
    return false;
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateString)) {
    return false;
  }

  const date = new Date(dateString);
  return date instanceof Date && !isNaN(date);
};

/**
 * Check if slot is available (not in locked slots array)
 */
const isSlotAvailable = (timeString, lockedSlots) => {
  if (!Array.isArray(lockedSlots)) {
    return true;
  }

  return !lockedSlots.includes(timeString);
};

/**
 * Get available slots with their availability status
 */
const getAvailableSlotsWithStatus = (lockedSlots = []) => {
  const allSlots = generateTimeSlots();

  return allSlots.map(slot => ({
    time: slot,
    available: isSlotAvailable(slot, lockedSlots)
  }));
};

module.exports = {
  generateTimeSlots,
  isWithinWorkingHours,
  isValidTimeFormat,
  getLockedSlotsForBooking,
  formatTime,
  toDateTime,
  isFutureDateTime,
  isFutureDate,
  isValidDateFormat,
  isSlotAvailable,
  getAvailableSlotsWithStatus
};
