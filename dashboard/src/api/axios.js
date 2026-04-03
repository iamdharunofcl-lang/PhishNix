/**
 * ============================================================
 * PhishNix Dashboard - Axios API Instance
 * ============================================================
 * Configured Axios instance with JWT interceptors,
 * base URL, and automatic token refresh handling.
 */

import axios from 'axios';

// API base URL - defaults to localhost:5000 for development
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// ── Request Interceptor: Attach JWT Token ─────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('phishnix_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor: Handle Auth Errors ──────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;

      // Token expired or invalid - redirect to login
      if (status === 401) {
        const code = data?.code;
        if (code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN' || code === 'MISSING_TOKEN') {
          localStorage.removeItem('phishnix_token');
          localStorage.removeItem('phishnix_user');
          // Only redirect if not already on login page
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;
