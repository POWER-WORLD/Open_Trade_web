import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebarModules } from '@/hooks/useSidebarModules';
import SidebarSection from './SidebarSection';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface SellerProfile {
  [key: string]: unknown;
}

interface DynamicSidebarProps {
  sellerProfile: SellerProfile | null;
  currentRoute: string;
  isOpen: boolean;
  onClose: () => void;
}

const DynamicSidebar: React.FC<DynamicSidebarProps> = ({ sellerProfile, currentRoute, isOpen, onClose }) => {
  const { logout } = useAuth();
  const [isExpanded, setIsExpanded] = useState(true);
  const sections = useSidebarModules(sellerProfile);

  const toggleExpand = () => setIsExpanded(!isExpanded);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 top-16 bg-black/50 z-30 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      <aside className={cn(
        "fixed top-16 left-0 z-40 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 transition-all duration-300 ease-in-out flex flex-col shadow-sm",
        isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
        isExpanded ? "w-64" : "w-20"
      )}>
        {/* Mobile Close Button */}
        <button
          onClick={onClose}
          className="lg:hidden absolute top-3 right-3 text-gray-500 hover:text-gray-700 z-50"
        >
          <X size={20} />
        </button>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin scrollbar-thumb-gray-200">
          {sections.map((section, idx) => (
            <SidebarSection
              key={idx}
              title={section.title}
              modules={section.modules}
              currentRoute={currentRoute}
              isSidebarExpanded={isExpanded}
            />
          ))}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <button
            onClick={logout}
            className={cn(
              "flex items-center w-full px-3 py-2.5 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors",
              !isExpanded && "justify-center px-0"
            )}
            title="Logout"
          >
            {isExpanded && <span>Logout</span>}
          </button>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={toggleExpand}
            className="hidden lg:flex absolute -right-3 top-20 bg-white border border-gray-200 rounded-full p-1 shadow-md text-gray-500 hover:text-blue-600 transition-colors"
          >
            {isExpanded ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
          </button>
        </div>
      </aside>
    </>
  );
};

export default DynamicSidebar;
