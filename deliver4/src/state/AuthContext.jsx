import { createContext, useContext, useMemo, useState } from 'react';

import { loginOperator } from '../services/api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'opentrade_field_ops_auth';

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const stored = loadStoredAuth();
  const [token, setToken] = useState(stored?.token ?? '');
  const [user, setUser] = useState(stored?.user ?? null);

  const login = async (payload) => {
    const response = await loginOperator(payload);
    const data = response?.data ?? response;
    const nextToken = data?.token ?? '';
    const nextUser = data?.user ?? null;

    if (!nextToken || !nextUser) {
      throw new Error('Invalid login response.');
    }

    const storedPayload = { token: nextToken, user: nextUser };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storedPayload));
    setToken(nextToken);
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setToken('');
    setUser(null);
  };

  const value = useMemo(
    () => ({
      token,
      user,
      login,
      logout,
    }),
    [token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
