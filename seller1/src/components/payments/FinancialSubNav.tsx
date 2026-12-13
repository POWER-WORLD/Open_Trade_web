'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRightLeft, DollarSign, Landmark, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

export const FinancialSubNav: React.FC = () => {
  const pathname = usePathname() || '';

  const tabs = [
    { label: 'Earnings', path: '/seller/payments', icon: DollarSign },
    { label: 'Transactions', path: '/seller/payments/transactions', icon: ArrowRightLeft },
    { label: 'Payout Requests', path: '/seller/payments/payouts', icon: Landmark },
    { label: 'Payment Settings', path: '/seller/payments/settings', icon: Settings },
  ];

  return (
    <nav
      aria-label="Financial management navigation"
      className="mb-6 flex gap-1 overflow-x-auto border-b border-border pb-px"
    >
      {tabs.map((tab) => {
        const isActive = pathname === tab.path;
        return (
          <Link
            key={tab.path}
            href={tab.path}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition-all',
              isActive
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground'
            )}
          >
            <tab.icon
              className={cn('h-4 w-4 transition-transform', isActive && 'scale-110')}
              aria-hidden="true"
            />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default FinancialSubNav;
