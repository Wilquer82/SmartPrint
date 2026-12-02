import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (demoMode) {
      localStorage.removeItem('sp_token');
      setUser({ name: 'Visitante', role: 'admin' });
      setLoading(false);
      return;
    }

    const t = localStorage.getItem('sp_token');
    if (t) {
      api('/api/auth/me')
        .then(setUser)
        .catch(() => {
          localStorage.removeItem('sp_token');
        })
        .finally(() => setLoading(false));
    } else setLoading(false);
  }, []);

  const login = async (email, password) => {
    if (demoMode) return user;

    const data = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    localStorage.setItem('sp_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    if (demoMode) return;

    localStorage.clear();
    setUser(null);
    window.location.reload();
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, demoMode }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
