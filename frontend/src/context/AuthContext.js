// Auth context and provider
import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { verifyToken } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('userToken'));
  const [isVerifying, setIsVerifying] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(!!token);

  const login = useCallback((newToken) => {
    localStorage.setItem('userToken', newToken);
    setToken(newToken);
    setIsAuthenticated(true);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('userToken');
    setToken(null);
    setIsAuthenticated(false);
  }, []);

  // Verify token on mount and when token changes
  useEffect(() => {
    let mounted = true;
    const check = async () => {
      if (!token) {
        setIsAuthenticated(false);
        return;
      }
      setIsVerifying(true);
      try {
        const ok = await verifyToken(token);
        if (mounted) setIsAuthenticated(!!ok);
        if (!ok) logout();
      } catch (_) {
        if (mounted) setIsAuthenticated(false);
        logout();
      } finally {
        if (mounted) setIsVerifying(false);
      }
    };
    check();
    return () => { mounted = false; };
  }, [token, logout]);

  const value = useMemo(() => ({ token, isAuthenticated, isVerifying, login, logout }), [token, isAuthenticated, isVerifying, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
