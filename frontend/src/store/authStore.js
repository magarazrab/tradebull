import { create } from 'zustand';
import { authApi } from '../api/client';

export const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('tradebull_user') || 'null'),
  token: localStorage.getItem('tradebull_token'),
  loading: false,
  error: null,

  setUser: (user) => {
    localStorage.setItem('tradebull_user', JSON.stringify(user));
    set({ user });
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authApi.login({ email, password });
      localStorage.setItem('tradebull_token', data.token);
      localStorage.setItem('tradebull_user', JSON.stringify(data.user));
      set({ user: data.user, token: data.token, loading: false });
      return data;
    } catch (err) {
      const msg = err.response?.data?.error || 'Ошибка входа';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  register: async (email, username, password) => {
    set({ loading: true, error: null });
    try {
      const { data } = await authApi.register({ email, username, password });
      localStorage.setItem('tradebull_token', data.token);
      localStorage.setItem('tradebull_user', JSON.stringify(data.user));
      set({ user: data.user, token: data.token, loading: false });
      return data;
    } catch (err) {
      const msg = err.response?.data?.error || 'Ошибка регистрации';
      set({ error: msg, loading: false });
      throw new Error(msg);
    }
  },

  logout: () => {
    localStorage.removeItem('tradebull_token');
    localStorage.removeItem('tradebull_user');
    set({ user: null, token: null });
  },

  refreshMe: async () => {
    try {
      const { data } = await authApi.me();
      localStorage.setItem('tradebull_user', JSON.stringify(data.user));
      set({ user: data.user });
      return data.user;
    } catch {
      get().logout();
    }
  },

  isAdmin: () => {
    const role = get().user?.role;
    return role === 'ADMIN' || role === 'MODERATOR';
  },
}));
