import { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('access_token') || '');

  async function login(email, password) {
    const res = await axiosClient.post('/auth/login', { email, password });
    const { user: userData, token: accessToken, refreshToken } = res.data.data;

    localStorage.setItem('access_token', accessToken);
    if (refreshToken) {
      localStorage.setItem('refresh_token', refreshToken);
    }
    localStorage.setItem('user', JSON.stringify(userData));

    setToken(accessToken);
    setUser(userData);
    return userData;
  }

  async function logout() {
    const savedRefreshToken = localStorage.getItem('refresh_token');
    try {
      await axiosClient.post('/auth/logout', { refreshToken: savedRefreshToken });
    } catch {
      // មិនបាច់រារាំង logout ក្នុង client ទេ
    } finally {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
      setToken('');
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated: Boolean(token), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}