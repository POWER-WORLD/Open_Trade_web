import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, LogOut, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebarModules } from '@/hooks/useSidebarModules';
import SidebarSection from './SidebarSection';

type SellerProfile = Record<string, unknown>;

interface DynamicSidebarProps {
  sellerProfile: SellerProfile | null;
  currentRoute: string;
  isOpen: boolean;
  onClose: () => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const DynamicSidebar: React.FC<DynamicSidebarProps> = ({
  sellerProfile,
  currentRoute,
  isOpen,
  onClose,
  isExpanded,
  onToggleExpand,
}) => {
  const { logout } = useAuth();
  const sections = useSidebarModules(sellerProfile);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 top-16 z-30 bg-slate-950/50 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        aria-label="Seller sidebar"
        className={cn(
          'fixed left-0 top-16 z-40 flex h-[calc(100vh-4rem)] flex-col border-r border-border bg-card shadow-sm transition-all duration-300 ease-in-out',
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          isExpanded ? 'w-64' : 'w-20'
        )}
      >
        {/* Mobile Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute right-3 top-3 z-50 rounded-lg p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        >
          <X size={20} aria-hidden="true" />
        </button>

        {/* Scrollable Navigation */}
        <nav aria-label="Primary seller navigation" className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <SidebarSection
              key={section.title}
              title={section.title}
              modules={section.modules}
              currentRoute={currentRoute}
              isSidebarExpanded={isExpanded}
              onNavigate={onClose}
              onExpandSidebar={!isExpanded ? onToggleExpand : undefined}
            />
          ))}
        </nav>

        {/* Footer Actions */}
        <div className="border-t border-border bg-muted/30 p-3">
          <button
            type="button"
            onClick={logout}
            aria-label="Logout"
            title="Logout"
            className={cn(
              'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive transition-colors hover:bg-rose-50',
              !isExpanded && 'justify-center px-0'
            )}
          >
            <LogOut size={18} className="shrink-0" aria-hidden="true" />
            {isExpanded && <span>Logout</span>}
          </button>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={onToggleExpand}
            aria-label={isExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={isExpanded}
            className="absolute -right-3 top-20 hidden rounded-full border border-border bg-card p-1 text-muted-foreground shadow-md transition-colors hover:text-primary lg:flex"
          >
            {isExpanded ? (
              <ChevronLeft size={14} aria-hidden="true" />
            ) : (
              <ChevronRight size={14} aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DynamicSidebar;
