'use client';

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';

export const DashboardContent: React.FC = () => {
  const { currentUser } = useAuth() as any;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500">Welcome back, {currentUser?.fullName}.</p>
      </div>
    </div>
  );
};
