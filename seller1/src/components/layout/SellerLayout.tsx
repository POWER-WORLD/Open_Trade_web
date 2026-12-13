'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

import Navbar from '@/components/layout/Navbar';
import DynamicSidebar from '@/components/layout/DynamicSidebar';
import { Footer } from '@/components/layout/footer/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { SellerProvider } from '@/contexts/SellerContext';
import { cn } from '@/lib/utils';

type SellerLayoutProps = {
  children: ReactNode;
};

export default function SellerLayout({ children }: SellerLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  const { currentUser } = useAuth();
  const pathname = usePathname() || '';

  // Close mobile navigation drawer whenever the active route changes
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  return (
    <SellerProvider sellerProfile={currentUser}>
      <div className="min-h-screen bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>

        <Navbar
          isSidebarOpen={isSidebarOpen}
          onMenuClick={() => setIsSidebarOpen((prev) => !prev)}
        />

        <DynamicSidebar
          sellerProfile={currentUser}
          currentRoute={pathname}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          isExpanded={isSidebarExpanded}
          onToggleExpand={() => setIsSidebarExpanded((prev) => !prev)}
        />

        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            'flex min-h-screen flex-col bg-background pt-16 outline-none transition-all duration-300',
            isSidebarExpanded ? 'lg:ml-64' : 'lg:ml-20'
          )}
        >
          <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</div>
          <Footer />
        </main>
      </div>
    </SellerProvider>
  );
}
