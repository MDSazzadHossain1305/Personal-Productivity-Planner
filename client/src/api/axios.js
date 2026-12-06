import axios from 'axios';
import { getToken, clearToken } from '../lib/session';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
});

// attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// after anything is saved, tell the notification bell to check for news straight away;
// and if the token is rejected, clear it and go back to the login page
api.interceptors.response.use(
  (res) => {
    const method = (res.config?.method || 'get').toLowerCase();
    const url = res.config?.url || '';
    // (sticky notes save as you type, and never make a notification, so they are left out)
    if (method !== 'get' && !url.startsWith('/notifications') && !url.startsWith('/auth') && !url.startsWith('/stickies')) {
      window.dispatchEvent(new Event('kaajkormo:changed'));
    }
    return res;
  },
  (err) => {
    const isAuthCall = err.config?.url?.startsWith('/auth/firebase');
    if (err.response?.status === 401 && !isAuthCall && getToken()) {
      clearToken();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// turns an axios error into a readable message
export const getError = (err) =>
  err.response?.data?.message || err.message || 'Something went wrong';

export default api;
