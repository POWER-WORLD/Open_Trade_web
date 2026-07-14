import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

import Navbar from '@/components/layout/Navbar';
import DynamicSidebar from '@/components/layout/DynamicSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { SellerProvider } from '@/contexts/SellerContext';

type SellerLayoutProps = {
  children: ReactNode;
};

export default function SellerLayout({ children }: SellerLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const { currentUser } = useAuth();
  const location = useLocation();

  return (
    <SellerProvider sellerProfile={currentUser}>
      <div className="min-h-screen bg-gray-50">
        <Navbar onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)} />

        <DynamicSidebar
          sellerProfile={currentUser}
          currentRoute={location.pathname}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isExpanded={isSidebarExpanded}
          onToggleExpand={() => setIsSidebarExpanded(!isSidebarExpanded)}
        />

        <main className={`pt-16 min-h-screen bg-gray-50 transition-all duration-300 ${isSidebarExpanded ? 'lg:ml-64' : 'lg:ml-20'}`}>
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>
    </SellerProvider>
  );
}
