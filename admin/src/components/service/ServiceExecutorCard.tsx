'use client';

import Link from 'next/link';
import { Star, Truck } from 'lucide-react';
import { ExecutorStatusBadge } from './ExecutorStatusBadge';

interface Props {
  employeeId: string;
  fullName: string;
  phone: string;
  city: string;
  status: string;
  rating: number;
  completedServices: number;
  earnings: number;
  serviceCategories: string[];
}

export function ServiceExecutorCard({
  employeeId,
  fullName,
  phone,
  city,
  status,
  rating,
  completedServices,
  earnings,
  serviceCategories,
}: Props) {
  return (
    <Link href={`/service/approved-executors/${employeeId}`}>
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-all cursor-pointer">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-slate-100">{fullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{employeeId}</p>
          </div>
          <ExecutorStatusBadge status={status} />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3 text-sm text-slate-300">
          <div>
            <p className="text-slate-400">Services</p>
            <p className="font-medium text-slate-100">{serviceCategories.join(', ')}</p>
          </div>
          <div>
            <p className="text-slate-400">Contact</p>
            <p className="font-medium text-slate-100">{phone}</p>
          </div>
          <div>
            <p className="text-slate-400">Completed</p>
            <p className="font-medium text-slate-100">{completedServices}</p>
          </div>
          <div>
            <p className="text-slate-400">Earnings</p>
            <p className="font-medium text-slate-100">₹{earnings}</p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-700/30 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Star className="w-3.5 h-3.5 text-yellow-300" />
            <span className="text-slate-200">{rating.toFixed(1)}</span>
          </div>
          <div className="text-slate-300 text-xs">{city}</div>
        </div>
      </div>
    </Link>
  );
}
