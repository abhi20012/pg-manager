import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [owner, setOwner] = useState(null);
  const [loading, setLoading] = useState(true);

  // On page load, ask the server who we are (the cookie does the work)
  useEffect(() => {
    api
      .get('/auth/me')
      .then((d) => setOwner(d.owner))
      .catch(() => setOwner(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const d = await api.post('/auth/login', { email, password });
    setOwner(d.owner);
  };
  const register = async (name, email, password) => {
    const d = await api.post('/auth/register', { name, email, password });
    setOwner(d.owner);
  };
  const logout = async () => {
    await api.post('/auth/logout');
    setOwner(null);
  };

  return (
    <AuthContext.Provider value={{ owner, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
