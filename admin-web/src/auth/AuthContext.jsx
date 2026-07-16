import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/adminApi';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('adminUser') || 'null'));
  const [token, setToken] = useState(() => localStorage.getItem('adminToken'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('adminToken')));

  useEffect(() => {
    const restore = async () => {
      if (!token) return setLoading(false);
      try {
        const res = await authApi.me();
        if (res.data.data.role !== 'ADMIN') throw new Error('Admin role required');
        setUser(res.data.data);
        localStorage.setItem('adminUser', JSON.stringify(res.data.data));
      } catch (_) {
        logout();
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  const login = async (phone, password) => {
    const res = await authApi.login(phone, password);
    const data = res.data.data;
    if (data.role !== 'ADMIN') throw new Error('Only ADMIN accounts can access dashboard');
    localStorage.setItem('adminToken', data.token);
    localStorage.setItem('adminUser', JSON.stringify(data));
    setToken(data.token);
    setUser(data);
  };

  const logout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setToken(null);
    setUser(null);
  };

  const value = useMemo(() => ({ user, token, loading, login, logout }), [user, token, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
