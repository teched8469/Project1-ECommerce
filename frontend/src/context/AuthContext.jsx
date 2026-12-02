import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On first load, ask the server "who am I?" (the cookie tells it).
  useEffect(() => {
    api.get('/auth/me').then((r) => setUser(r.data.user)).catch(() => setUser(null)).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password, admin = false) => {
    const r = await api.post(admin ? '/auth/admin-login' : '/auth/login', { email, password });
    setUser(r.data.user);
    return r.data.user;
  }, []);
  const register = useCallback(async (data) => {
    const r = await api.post('/auth/register', data);
    setUser(r.data.user);
    return r.data.user;
  }, []);
  const logout = useCallback(async () => { await api.post('/auth/logout').catch(() => {}); setUser(null); }, []);

  return <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}
