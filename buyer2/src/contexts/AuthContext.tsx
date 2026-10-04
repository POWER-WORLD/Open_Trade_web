"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getToken, getUser } from '@/services/auth';

type AuthValue = {
  token: string | null;
  currentUser: Record<string, unknown> | null;
  loading: boolean;
  actorIds: string[];
  refreshAuth: () => void;
};

const AuthContext = createContext<AuthValue | undefined>(undefined);

function formatIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function readActorIds(user: Record<string, unknown> | null): string[] {
  if (!user) {
    return [];
  }

  const userId = formatIdentity(user.user_id);
  const buyer_id = formatIdentity(user.buyer_id);

  return [...new Set([userId, buyer_id].filter(Boolean))];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => (typeof window !== 'undefined' ? getToken() : null));
  const [currentUser, setCurrentUser] = useState<Record<string, unknown> | null>(() => {
    if (typeof window === 'undefined') return null;
    const nextUser = getUser();
    return nextUser && typeof nextUser === 'object' ? (nextUser as Record<string, unknown>) : null;
  });
  const [loading, setLoading] = useState(false);

  const refreshAuth = useCallback(() => {
    const nextToken = getToken();
    const nextUser = getUser();
    const formattedUser = nextUser && typeof nextUser === 'object' ? (nextUser as Record<string, unknown>) : null;

    setToken((prev) => (prev === nextToken ? prev : nextToken));
    setCurrentUser((prev) => {
      if (!prev && !formattedUser) return null;
      if (prev && formattedUser && JSON.stringify(prev) === JSON.stringify(formattedUser)) return prev;
      return formattedUser;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!event.key || event.key.startsWith('buyer_auth_')) {
        refreshAuth();
      }
    };

    const handleAuthChanged = () => {
      refreshAuth();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('buyer:auth-changed', handleAuthChanged as EventListener);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('buyer:auth-changed', handleAuthChanged as EventListener);
    };
  }, [refreshAuth]);

  const actorIds = useMemo(() => readActorIds(currentUser), [currentUser]);

  const value = useMemo<AuthValue>(
    () => ({
      token,
      currentUser,
      loading,
      actorIds,
      refreshAuth,
    }),
    [token, currentUser, loading, actorIds, refreshAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuthContext must be used inside AuthProvider.');
  }

  return context;
}
