"use client";
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Users, Store, ShoppingBag, Briefcase, 
  Package, Wrench, ShoppingCart, CalendarCheck, Truck, 
  Settings, UserCog, Star, Activity, ChevronDown, FileText 
} from 'lucide-react';

interface NavItem {
  name: string;
  href?: string;
  icon: any;
  children?: NavItem[];
  isSection?: boolean;
}

function CollapsibleNavSection({ 
  item, 
  pathname, 
  setIsOpen 
}: { 
  item: NavItem; 
  pathname: string; 
  setIsOpen?: (val: boolean) => void 
}) {
  const hasActiveChild = item.children?.some(child => pathname.startsWith(child.href || '')) ?? false;
  const [isExpanded, setIsExpanded] = useState<boolean>(hasActiveChild);

  useEffect(() => {
    if (hasActiveChild) {
      setIsExpanded(true);
    }
  }, [hasActiveChild]);

  return (
    <div className="space-y-0.5">
      <button
        type="button"
        onClick={() => setIsExpanded(prev => !prev)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 text-left group"
      >
        <div className="flex items-center gap-2.5">
          <item.icon className="w-4 h-4 text-zinc-500 group-hover:text-zinc-900 transition-colors" />
          <span>{item.name}</span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${isExpanded ? 'rotate-180 text-zinc-900' : ''}`} />
      </button>

      {isExpanded && (
        <div className="pl-2 space-y-0.5 border-l border-zinc-200 ml-3">
          {item.children?.map((child) => {
            const isActive = pathname === child.href;
            return (
              <Link 
                key={child.name} 
                href={child.href || '#'}
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] font-medium transition-all duration-200 group relative overflow-hidden ${
                  isActive 
                    ? 'text-zinc-900 bg-zinc-100 font-semibold' 
                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/60'
                }`}
              >
                {isActive && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-4 bg-zinc-900 rounded-r-full" />
                )}
                <child.icon className={`w-3.5 h-3.5 relative z-10 transition-transform duration-300 ${isActive ? 'text-zinc-900' : 'text-zinc-400 group-hover:text-zinc-700'}`} />
                <span className="relative z-10">{child.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

const navItems: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Users', href: '/users', icon: Users },
  { name: 'Sellers', href: '/sellers', icon: Store },
  { name: 'Buyers', href: '/buyers', icon: ShoppingBag },
  { name: 'Shops', href: '/shops', icon: Briefcase },
  { name: 'Service Providers', href: '/providers', icon: UserCog },
  { name: 'Products', href: '/products', icon: Package },
  { name: 'Services', href: '/services', icon: Wrench },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Bookings', href: '/bookings', icon: CalendarCheck },
  {
    name: 'Delivery Agent Management',
    icon: Truck,
    isSection: true,
    children: [
      { name: 'Pending Applications', href: '/delivery/pending-applications', icon: LayoutDashboard },
      { name: 'Approved Agents', href: '/delivery/approved-agents', icon: Users },
      { name: 'Suspended Agents', href: '/delivery/suspended-agents', icon: Activity },
      { name: 'Active Deliveries', href: '/delivery/active-deliveries', icon: Truck },
      { name: 'Delivery Assignments', href: '/delivery/assignments', icon: Package },
      { name: 'COD Management', href: '/delivery/cod-management', icon: ShoppingCart },
      { name: 'Delivery Analytics', href: '/delivery/analytics', icon: Activity },
      { name: 'Activity Monitoring', href: '/delivery/activity-monitoring', icon: Activity },
    ],
  },
  {
    name: 'Service Executor Management',
    icon: Activity,
    isSection: true,
    children: [
      { name: 'Pending Applications', href: '/service/pending-applications', icon: LayoutDashboard },
      { name: 'Approved Executors', href: '/service/approved-executors', icon: Users },
      { name: 'Suspended Executors', href: '/service/suspended-executors', icon: Activity },
      { name: 'Active Services', href: '/service/active-services', icon: Truck },
      { name: 'Service Assignments', href: '/service/assignments', icon: Package },
      { name: 'Work Sessions', href: '/service/work-sessions', icon: CalendarCheck },
      { name: 'Executor Analytics', href: '/service/analytics', icon: Star },
      { name: 'Activity Monitoring', href: '/service/activity-monitoring', icon: Activity },
    ],
  },
  { name: 'Reviews', href: '/reviews', icon: Star },
  { name: 'Analytics', href: '/analytics', icon: Activity },
  { name: 'Pages / CMS', href: '/cms', icon: FileText },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Sidebar({ isOpen, setIsOpen }: { isOpen?: boolean; setIsOpen?: (val: boolean) => void }) {
  const pathname = usePathname();

  return (
    <aside className={`
      fixed inset-y-0 left-0 z-50 w-[240px] bg-white border-r border-zinc-200 flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] shadow-xs
      lg:static lg:translate-x-0 lg:w-60
      ${isOpen ? 'translate-x-0' : '-translate-x-full'}
    `}>
      <div className="h-14 min-h-[56px] flex items-center justify-between px-5 border-b border-zinc-200">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-zinc-900 flex items-center justify-center shadow-xs">
            <Store className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-lg font-bold text-zinc-900 tracking-tight">
            openedtrade
          </span>
        </div>
        {setIsOpen && (
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1.5 -mr-1.5 text-zinc-500 hover:text-zinc-900 lg:hidden rounded-lg hover:bg-zinc-100 transition-colors"
          >
            <Activity className="w-4 h-4 hidden" />
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto py-4 px-3 scrollbar-thin scrollbar-thumb-zinc-200 scrollbar-track-transparent">
        <nav className="space-y-1">
          {navItems.map((item) => {
            if (item.isSection && item.children) {
              return (
                <CollapsibleNavSection 
                  key={item.name} 
                  item={item} 
                  pathname={pathname} 
                  setIsOpen={setIsOpen} 
                />
              );
            }

            const isActive = pathname === item.href;
            return (
              <Link key={item.name} href={item.href || '#'}
                onClick={() => setIsOpen && setIsOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-all duration-200 group relative overflow-hidden ${
                  isActive 
                    ? 'text-white bg-zinc-900 font-semibold shadow-xs' 
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <item.icon className={`w-4 h-4 relative z-10 transition-transform duration-300 ${isActive ? 'text-white scale-105' : 'text-zinc-500 group-hover:text-zinc-900 group-hover:scale-105'}`} />
                <span className="relative z-10">{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="p-4 border-t border-zinc-200">
        <div className="bg-zinc-50 p-3 rounded-xl border border-zinc-200 relative overflow-hidden group">
          <div className="relative z-10 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-zinc-900 flex items-center justify-center text-white border border-zinc-700 shadow-xs">
              <UserCog className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-xs text-zinc-900 font-bold">Super Admin</p>
              <p className="text-[10px] text-zinc-500 font-medium">Full System Access</p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
