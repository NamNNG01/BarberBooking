import api from './client';

export const authApi = {
  login: (phone, password) => api.post('/auth/login', { phone, password }),
  me: () => api.get('/auth/me')
};

export const statsApi = {
  overview: () => api.get('/admin/stats/overview'),
  revenue: () => api.get('/admin/stats/revenue'),
  topBarbers: () => api.get('/admin/stats/top-barbers')
};

export const usersApi = {
  list: (params) => api.get('/admin/users', { params }),
  lock: (id, reason) => api.post(`/admin/users/${id}/lock`, { reason }),
  unlock: (id) => api.post(`/admin/users/${id}/unlock`),
  remove: (id) => api.delete(`/admin/users/${id}`),
  create: (data) => api.post('/admin/users', data)
};

export const barbersApi = {
  list: (params) => api.get('/admin/barbers', { params }),
  create: (payload) => api.post('/barbers', payload),
  update: (id, payload) => api.put(`/barbers/${id}`, payload),
  remove: (id) => api.delete(`/barbers/${id}`),
  activate: (id) => api.post(`/admin/barbers/${id}/activate`),
  deactivate: (id, reason) => api.post(`/admin/barbers/${id}/deactivate`, { reason })
};

export const servicesApi = {
  list: () => api.get('/services'),
  create: (payload) => api.post('/services', payload),
  update: (id, payload) => api.put(`/services/${id}`, payload),
  remove: (id) => api.delete(`/services/${id}`)
};

export const bookingsApi = {
  list: (params) => api.get('/admin/bookings', { params }),
  detail: (id) => api.get(`/admin/bookings/${id}`),
  updateStatus: (id, status) => api.put(`/admin/bookings/${id}/status`, { status }),
  cancel: (id, reason) => api.post(`/admin/bookings/${id}/cancel`, { reason })
};
