'use client';

import Link from 'next/link';
import { Star } from 'lucide-react';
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
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-zinc-300 shadow-xs transition-all cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-zinc-900">{fullName}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">{employeeId}</p>
          </div>
          <ExecutorStatusBadge status={status} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Services</p>
            <p className="font-medium text-zinc-800 text-xs mt-0.5 truncate">{serviceCategories.join(', ') || 'General'}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Contact</p>
            <p className="font-medium text-zinc-800 text-xs mt-0.5">{phone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Completed</p>
            <p className="font-semibold text-zinc-900 mt-0.5">{completedServices}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Earnings</p>
            <p className="font-semibold text-zinc-900 mt-0.5">₹{earnings}</p>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 fill-zinc-900 text-zinc-900" />
            <span className="font-semibold text-zinc-900">{rating.toFixed(1)} / 5.0</span>
          </div>
          <div className="text-zinc-600 font-medium">{city}</div>
        </div>
      </div>
    </Link>
  );
}
