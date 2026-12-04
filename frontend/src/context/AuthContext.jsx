import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('rmp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('rmp_token')));

  useEffect(() => {
    const token = localStorage.getItem('rmp_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        localStorage.setItem('rmp_user', JSON.stringify(res.data.user));
      })
      .catch(() => {
        localStorage.removeItem('rmp_token');
        localStorage.removeItem('rmp_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  function saveSession(token, userData) {
    localStorage.setItem('rmp_token', token);
    localStorage.setItem('rmp_user', JSON.stringify(userData));
    setUser(userData);
  }

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  }

  async function register(name, email, password) {
    const res = await api.post('/auth/register', { name, email, password });
    saveSession(res.data.token, res.data.user);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem('rmp_token');
    localStorage.removeItem('rmp_user');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
