import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DollarSign, ArrowRightLeft, Landmark, Settings } from 'lucide-react';

export const FinancialSubNav: React.FC = () => {
  const location = useLocation();

  const tabs = [
    { label: 'Earnings', path: '/seller/payments', icon: DollarSign },
    { label: 'Transactions', path: '/seller/payments/transactions', icon: ArrowRightLeft },
    { label: 'Payout Requests', path: '/seller/payments/payouts', icon: Landmark },
    { label: 'Payment Settings', path: '/seller/payments/settings', icon: Settings },
  ];

  return (
    <div className="flex border-b border-slate-200/80 gap-1 mb-6 overflow-x-auto pb-px scrollbar-none">
      {tabs.map((tab) => {
        const isActive = location.pathname === tab.path;
        return (
          <Link
            key={tab.path}
            to={tab.path}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
              isActive
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <tab.icon className={`w-4 h-4 transition-transform ${isActive ? 'scale-110' : ''}`} />
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
};

export default FinancialSubNav;
