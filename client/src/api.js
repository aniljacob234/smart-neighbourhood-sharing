const API_BASE = '/api';

export function getStoredToken() {
  return localStorage.getItem('nhs_token');
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem('nhs_token', token);
  } else {
    localStorage.removeItem('nhs_token');
  }
}

async function request(endpoint, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  // Health
  health: () => request('/health'),

  // Auth
  register: (payload) => request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/auth/me'),

  // Items
  getStats: () => request('/items/stats'),
  getItems: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query.set(key, value);
      }
    });
    const qs = query.toString();
    return request(`/items${qs ? `?${qs}` : ''}`);
  },
  createItem: (payload) => request('/items', { method: 'POST', body: JSON.stringify(payload) }),
  updateItem: (id, payload) => request(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteItem: (id) => request(`/items/${id}`, { method: 'DELETE' }),

  // Requests & Return management
  getMyRequests: () => request('/requests/mine'),
  createRequest: (payload) => request('/requests', { method: 'POST', body: JSON.stringify(payload) }),
  approveRequest: (id) => request(`/requests/${id}/approve`, { method: 'PATCH' }),
  rejectRequest: (id) => request(`/requests/${id}/reject`, { method: 'PATCH' }),
  cancelRequest: (id) => request(`/requests/${id}/cancel`, { method: 'PATCH' }),
  returnItem: (id) => request(`/requests/${id}/return`, { method: 'PATCH' }),
  extendReturnDate: (id, returnDate) =>
    request(`/requests/${id}/extend`, {
      method: 'PATCH',
      body: JSON.stringify({ return_date: returnDate })
    }),

  // Notifications
  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' })
};
