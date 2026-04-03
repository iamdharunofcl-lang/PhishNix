/**
 * ============================================================
 * PhishNix Dashboard - Authentication Context
 * ============================================================
 * Provides authentication state and methods across the app.
 * Manages JWT tokens, user data, login/register/logout flows.
 */

import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // ── Initialize auth state from localStorage ─────────────
  useEffect(() => {
    const savedToken = localStorage.getItem('phishnix_token');
    const savedUser = localStorage.getItem('phishnix_user');

    if (savedToken && savedUser) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('phishnix_token');
        localStorage.removeItem('phishnix_user');
      }
    }
    setLoading(false);
  }, []);

  // ── Login ───────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      console.log('Login response:', response.data);
      const { user: userData, access_token } = response.data;

      localStorage.setItem('phishnix_token', access_token);
      localStorage.setItem('phishnix_user', JSON.stringify(userData));
      setToken(access_token);
      setUser(userData);

      return { success: true, user: userData };
    } catch (error) {
      const message = error.response?.data?.error || 'Login failed';
      return { success: false, error: message };
    }
  }, []);

  // ── Register ────────────────────────────────────────────
  const register = useCallback(async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, email, password });
      const { user: userData, access_token } = response.data;

      setUser(userData);
      setToken(access_token);
      localStorage.setItem('phishnix_token', access_token);
      localStorage.setItem('phishnix_user', JSON.stringify(userData));

      return { success: true, user: userData };
    } catch (error) {
      const message = error.response?.data?.error || 'Registration failed';
      return { success: false, error: message };
    }
  }, []);

  // ── Logout ──────────────────────────────────────────────
  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Logout even if API call fails
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('phishnix_token');
    localStorage.removeItem('phishnix_user');
  }, []);

  // ── Update Profile ──────────────────────────────────────
  const updateProfile = useCallback(async (updates) => {
    try {
      const response = await api.put('/auth/profile', updates);
      const updatedUser = response.data.user;
      setUser(updatedUser);
      localStorage.setItem('phishnix_user', JSON.stringify(updatedUser));
      return { success: true, user: updatedUser };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Update failed' };
    }
  }, []);

  // ── Change Password ─────────────────────────────────────
  const changePassword = useCallback(async (oldPassword, newPassword) => {
    try {
      await api.put('/auth/password', {
        old_password: oldPassword,
        new_password: newPassword
      });
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.error || 'Password change failed' };
    }
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
