"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getToken, getUser } from '@/services/auth';

type AuthValue = {
  token: string | null;
  currentUser: Record<string, unknown> | null;
  loading: boolean;
  actorIds: string[];
  refreshAuth: () => void;
};

const AuthContext = createContext<AuthValue | undefined>(undefined);

function normalizeIdentity(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toUpperCase();
}

function readActorIds(user: Record<string, unknown> | null): string[] {
  if (!user) {
    return [];
  }

  const userId = normalizeIdentity(user.user_id);
  const buyerId = normalizeIdentity(user.buyer_id);

  return [...new Set([userId, buyerId].filter(Boolean))];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = () => {
    setToken(getToken());
    const user = getUser();
    setCurrentUser(user && typeof user === 'object' ? (user as Record<string, unknown>) : null);
    setLoading(false);
  };

  useEffect(() => {
    const animationFrame = window.requestAnimationFrame(() => {
      refreshAuth();
    });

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
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('buyer:auth-changed', handleAuthChanged as EventListener);
    };
  }, []);

  const value = useMemo<AuthValue>(
    () => ({
      token,
      currentUser,
      loading,
      actorIds: readActorIds(currentUser),
      refreshAuth,
    }),
    [token, currentUser, loading],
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
