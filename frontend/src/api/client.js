import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const client = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('tradebull_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tradebull_token');
      localStorage.removeItem('tradebull_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default client;

// Auth
export const authApi = {
  register: (data) => client.post('/auth/register', data),
  login: (data) => client.post('/auth/login', data),
  me: () => client.get('/auth/me'),
};

// Instruments
export const instrumentsApi = {
  list: (params) => client.get('/instruments', { params }),
  get: (symbol) => client.get(`/instruments/${symbol}`),
  history: (symbol, limit = 200) => client.get(`/instruments/${symbol}/history`, { params: { limit } }),
  quote: (symbol) => client.get(`/instruments/${symbol}/quote`),
};

// Trading
export const tradingApi = {
  order: (data) => client.post('/trading/order', data),
  close: (tradeId) => client.post(`/trading/close/${tradeId}`),
  positions: () => client.get('/trading/positions'),
  history: (limit) => client.get('/trading/history', { params: { limit } }),
  stats: () => client.get('/trading/stats'),
};

// Education
export const educationApi = {
  courses: () => client.get('/education/courses'),
  course: (slug) => client.get(`/education/courses/${slug}`),
  lesson: (id) => client.get(`/education/lessons/${id}`),
  completeLesson: (id) => client.post(`/education/lessons/${id}/complete`),
  submitQuiz: (quizId, answers) => client.post(`/education/quiz/${quizId}/submit`, { answers }),
  progress: () => client.get('/education/progress'),
  achievements: () => client.get('/education/achievements'),
  aiCoach: (message, context, history) => client.post('/education/ai-coach', { message, context, history }),
};

// Profile
export const profileApi = {
  get: () => client.get('/profile'),
  update: (data) => client.patch('/profile', data),
  resetBalance: () => client.post('/profile/reset-balance'),
};

// Admin
export const adminApi = {
  dashboard: () => client.get('/admin/dashboard'),
  users: (params) => client.get('/admin/users', { params }),
  updateUser: (id, data) => client.patch(`/admin/users/${id}`, data),
  deleteUser: (id) => client.delete(`/admin/users/${id}`),
  courses: () => client.get('/admin/courses'),
  createCourse: (data) => client.post('/admin/courses', data),
  updateCourse: (id, data) => client.patch(`/admin/courses/${id}`, data),
  createLesson: (data) => client.post('/admin/lessons', data),
  updateLesson: (id, data) => client.patch(`/admin/lessons/${id}`, data),
  logs: () => client.get('/admin/logs'),
  getSettings: () => client.get('/admin/settings'),
  saveSettings: (data) => client.put('/admin/settings', data),
};


export const journalApi = {
  list: () => client.get('/journal'),
  create: (data) => client.post('/journal', data),
  remove: (id) => client.delete(`/journal/${id}`),
};

export const challengesApi = {
  list: () => client.get('/challenges'),
};

export const calendarApi = {
  list: () => client.get('/calendar'),
};
