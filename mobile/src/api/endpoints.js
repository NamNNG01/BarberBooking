import api from './client';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  register: (payload) => api.post('/auth/register', payload),
  me: () => api.get('/auth/me')
};

export const barberApi = {
  list: () => api.get('/barbers'),
  detail: (id) => api.get(`/barbers/${id}`),
  bookings: (barber_id) => api.get(`/bookings/barber/${barber_id}`)
};

export const serviceApi = {
  list: () => api.get('/services')
};

export const bookingApi = {
  availableSlots: (barber_id, booking_date) =>
    api.get('/bookings/available-slots', { params: { barber_id: barber_id, booking_date: booking_date } }),
  getOccupiedSlots: (barber_id, booking_date) =>
    api.get('/bookings/occupied-slots', { params: { barber_id: barber_id, booking_date: booking_date } }),
  create: (payload) => api.post('/bookings', payload),
  userBookings: (user_id) => api.get(`/bookings/user/${user_id}`),
  barberBookings: (barber_id) => api.get(`/bookings/barber/${barber_id}`),
  updateStatus: (id, status) => api.put(`/bookings/${id}/status`, { status }),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { reason })
};

export const paymentApi = {
  // Legacy endpoints
  createUrl: (bookingId) => api.post('/payments/create-payment-url', { booking_id: bookingId }),
  simulate: (bookingId) => api.post('/payments/simulate', { booking_id: bookingId }),

  // New VNPay endpoints
  createVNPayUrl: (bookingId) =>
    api.post('/payments/create-vnpay', { bookingId }),

  retryVNPayment: (bookingId) =>
    api.post(`/payments/retry/${bookingId}`),

  getPaymentHistory: (bookingId) =>
    api.get(`/payments/booking/${bookingId}`),

  // Handle VNPay callback (called from deep link handler)
  handleVNPayReturn: (queryParams) =>
    api.get('/payments/vnpay-return', { params: queryParams })
};
