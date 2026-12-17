import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api';

const AuthContext = createContext(null);
const DEMO_USER = { _id: 'demo-user-admin', id: 'demo-user-admin', name: 'Visitante', role: 'admin' };

export function AuthProvider({ children }) {
  const demoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const [user, setUser] = useState(() => (demoMode ? DEMO_USER : null));
  const [loading, setLoading] = useState(!demoMode);

  useEffect(() => {
    if (demoMode) {
      localStorage.removeItem('sp_token');
      return;
    }
    const t = localStorage.getItem('sp_token');
    if (t) {
      api('/api/auth/me')
        .then(setUser)
        .catch(() => { localStorage.removeItem('sp_token'); })
        .finally(() => setLoading(false));
    } else setLoading(false);
  }, [demoMode]);

  const login = async (identifier, password) => {
    if (demoMode) {
      if (!identifier || !password) throw new Error('Informe um usuário e uma senha para continuar.');
      setUser(DEMO_USER);
      return DEMO_USER;
    }
    const data = await api('/api/auth/login', { method: 'POST', body: { identifier, password } });
    localStorage.setItem('sp_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    if (demoMode) {
      // Demo has no login screen: "Sair" just resets the mock session.
      localStorage.removeItem('sp_token');
      window.location.assign('/');
      return Promise.resolve();
    }
    return api('/api/auth/logout', { method: 'POST' }).then(() => {
      localStorage.clear();
      setUser(null);
      window.location.reload();
    });
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, demoMode }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
