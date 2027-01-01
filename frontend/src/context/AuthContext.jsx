import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createApi } from '../services/api';

const AuthContext = createContext(null);
const KEY = 'userToken';

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(KEY));

  useEffect(() => {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  }, [token]);

  const value = useMemo(() => {
    const logout = () => setToken(null);
    // An expired token brings the user back to the login page
    return { isAuthenticated: Boolean(token), login: setToken, logout, api: createApi(token, logout) };
  }, [token]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
