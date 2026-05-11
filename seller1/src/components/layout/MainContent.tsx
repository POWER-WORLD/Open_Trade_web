import React from 'react';
import VerificationBanner from '@/components/dashboard/VerificationBanner';
import { useAuth } from '@/contexts/AuthContext';

interface MainContentProps {
  children: React.ReactNode;
}

const MainContent: React.FC<MainContentProps> = ({ children }) => {
  const { currentUser } = useAuth();

  return (
    <main className="lg:ml-64 pt-16 min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <VerificationBanner status={currentUser?.verification_status || 'pending'} />
        {children}
      </div>
    </main>
  );
};

export default MainContent;
