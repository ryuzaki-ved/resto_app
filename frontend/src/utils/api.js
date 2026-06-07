import axios from 'axios';
import { APP_CONFIG } from '../config/app.config';

const API_BASE_URL = APP_CONFIG.API_BASE_URL;

const getAuthToken = () => localStorage.getItem('authToken');

// ==================
// AXIOS CLIENT
// ==================
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Auto attach token to every request
apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto handle expired token
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const msg = error.response?.data?.error || '';
      if (msg.includes('expired') || msg.includes('Invalid token')) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        localStorage.removeItem('business');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ==================
// AUTH
// ==================
export const auth = {
  signup: (data) => apiClient.post('/auth/signup', data),
  login: (data) => apiClient.post('/auth/login', data),
  getMe: () => apiClient.get('/auth/me'),
  demoLogin: () => apiClient.post('/auth/demo-login'),
  initSuperAdmin: (secret) => apiClient.post('/auth/init-super-admin', {}, {
    headers: { 'x-init-secret': secret }
  }),
  createSuperAdmin: (data) => apiClient.post('/auth/create-super-admin', data),
  impersonate: (businessId) => apiClient.post(`/auth/impersonate/${businessId}`)
};

// ==================
// SUBSCRIPTIONS
// ==================
export const subscriptions = {
  getAll: () => apiClient.get('/subscriptions'),
  getById: (id) => apiClient.get(`/subscriptions/${id}`),
  create: (data) => apiClient.post('/subscriptions', data),
  update: (id, data) => apiClient.put(`/subscriptions/${id}`, data),
  delete: (id) => apiClient.delete(`/subscriptions/${id}`),
  seedPackages: () => apiClient.post('/subscriptions/seed/packages')
};

// ==================
// PAYMENTS
// ==================
export const payments = {
  initiate: (data) => apiClient.post('/payments/initiate', data),
  complete: (data) => apiClient.post('/payments/complete', data),
  getHistory: (params) => apiClient.get('/payments/history', { params }),
  getSummary: () => apiClient.get('/payments/summary'),
  getUPIApps: (params) => apiClient.get('/payments/upi-apps', { params }),
  getAllPayments: (params) => apiClient.get('/payments/all', { params })
};

// ==================
// USERS
// ==================
export const users = {
  create: (data) => apiClient.post('/users', data),
  getBusinessUsers: () => apiClient.get('/users'),
  getAll: () => apiClient.get('/users/admin/all'),
  getById: (id) => apiClient.get(`/users/${id}`),
  update: (id, data) => apiClient.put(`/users/${id}`, data),
  delete: (id) => apiClient.delete(`/users/${id}`),
  getSummary: () => apiClient.get('/users/summary'),
  getByRole: (role) => apiClient.get(`/users/role/${role}`)
};

// ==================
// BUSINESS
// ==================
export const business = {
  getSettings: () => apiClient.get('/business/settings'),
  updateSettings: (data) => apiClient.put('/business/settings', data),
  updateTheme: (data) => apiClient.put('/business/theme', data),
  getAll: () => apiClient.get('/business/all'),
  getDashboard: () => apiClient.get('/business/dashboard'),
  getStats: () => apiClient.get('/business/stats'),
  activateDemo: () => apiClient.post('/business/activate-demo')
};

// ==================
// MENUS (Categories)
// ==================
export const menus = {
  getAll: () => apiClient.get('/menus'),
  getById: (id) => apiClient.get(`/menus/${id}`),
  create: (data) => apiClient.post('/menus', data),
  update: (id, data) => apiClient.put(`/menus/${id}`, data),
  delete: (id) => apiClient.delete(`/menus/${id}`),
  reorder: (orders) => apiClient.put('/menus/reorder', { orders })
};

// ==================
// MENU ITEMS (Dishes)
// ==================
export const menuItems = {
  getAll: (params) => apiClient.get('/menu-items', { params }),
  getByCategory: () => apiClient.get('/menu-items/by-category'),
  getById: (id) => apiClient.get(`/menu-items/${id}`),
  create: (data) => apiClient.post('/menu-items', data),
  update: (id, data) => apiClient.put(`/menu-items/${id}`, data),
  toggleAvailability: (id) => apiClient.patch(`/menu-items/${id}/toggle-availability`),
  delete: (id) => apiClient.delete(`/menu-items/${id}`)
};

// ==================
// ORDERS
// ==================
export const orders = {
  create: (data) => apiClient.post('/orders', data),
  getAll: (params) => apiClient.get('/orders', { params }),
  getById: (id) => apiClient.get(`/orders/${id}`),
  updateStatus: (id, data) => apiClient.patch(`/orders/${id}/status`, data),
  generateBill: (id, data) => apiClient.post(`/orders/${id}/bill`, data),
  getKitchenOrders: () => apiClient.get('/orders/kitchen/active'),
  getKitchenHistory: (params) => apiClient.get('/orders/kitchen/history', { params }),
  getOrderHistory: (params) => apiClient.get('/orders/admin/history', { params })
};

export default apiClient;