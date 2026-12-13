'use client';

import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { normalizeSpaceType, SPACE_TYPES } from '@/config/sidebarConfig';

interface SellerContextLoading {
  isLoading: true;
}

interface SellerContextValue {
  sellerProfile: Record<string, unknown>;
  isGoodsSeller: boolean;
  isServiceSeller: boolean;
  isHybridSeller: boolean;
  accountStatus: string | undefined;
  subscriptionTier: string | undefined;
  isLoading: false;
}

type SellerContextState = SellerContextLoading | SellerContextValue;

const SellerContext = createContext<SellerContextState | null>(null);

interface SellerProviderProps {
  children: ReactNode;
  sellerProfile?: Record<string, unknown> | null;
}

export const SellerProvider: React.FC<SellerProviderProps> = ({ children, sellerProfile }) => {
  const { currentUser } = useAuth();

  const profile = sellerProfile || currentUser;

  const value = useMemo<SellerContextState>(() => {
    if (!profile) return { isLoading: true };

    const rawType =
      (profile as Record<string, unknown>).space_type ||
      (profile as Record<string, unknown>).spaceType ||
      (profile as Record<string, unknown>).shop_type ||
      (profile as Record<string, unknown>).shopType ||
      (profile as Record<string, unknown>).seller_type ||
      (profile as Record<string, unknown>).sellerType;
    const sellerSpaceType = normalizeSpaceType(rawType);

    return {
      sellerProfile: profile as Record<string, unknown>,
      isGoodsSeller: sellerSpaceType === SPACE_TYPES.GOODS || sellerSpaceType === SPACE_TYPES.HYBRID,
      isServiceSeller: sellerSpaceType === SPACE_TYPES.SERVICES || sellerSpaceType === SPACE_TYPES.HYBRID,
      isHybridSeller: sellerSpaceType === SPACE_TYPES.HYBRID,
      accountStatus: (profile as Record<string, unknown>).account_status as string | undefined,
      subscriptionTier: (profile as Record<string, unknown>).subscription_tier as string | undefined,
      isLoading: false
    };
  }, [profile]);

  return (
    <SellerContext.Provider value={value}>
      {children}
    </SellerContext.Provider>
  );
};

export const useSellerContext = (): SellerContextState => {
  const context = useContext(SellerContext);
  if (!context) {
    throw new Error('useSellerContext must be used within a SellerProvider');
  }
  return context;
};
