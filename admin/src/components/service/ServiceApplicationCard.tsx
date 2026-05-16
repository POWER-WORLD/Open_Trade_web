'use client';

import Link from 'next/link';
import { MapPin, Calendar } from 'lucide-react';
import { ExecutorStatusBadge } from './ExecutorStatusBadge';

interface Props {
  applicationId: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  serviceCategories?: string[];
  experienceYears?: number;
  submittedAt: string;
  status: string;
}

export function ServiceApplicationCard({
  applicationId,
  fullName,
  phone,
  email,
  city,
  state,
  serviceCategories = [],
  experienceYears = 0,
  submittedAt,
  status,
}: Props) {
  const categories = Array.isArray(serviceCategories) ? serviceCategories.filter(Boolean) : [];

  return (
    <Link href={`/service/pending-applications/${applicationId}`}>
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-all cursor-pointer">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-slate-100">{fullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{applicationId}</p>
          </div>
          <ExecutorStatusBadge status={status} />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3 text-sm text-slate-300">
          <div>
            <p className="text-slate-400">Phone</p>
            <p className="font-medium text-slate-100">{phone}</p>
          </div>
          <div>
            <p className="text-slate-400">Email</p>
            <p className="font-medium text-slate-100 truncate">{email}</p>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-slate-500" />
            <span>{city}, {state}</span>
          </div>
          <div className="">
            <p className="text-slate-400">Experience</p>
            <p className="font-medium text-slate-100">{experienceYears} yrs</p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-700/30 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(submittedAt).toLocaleDateString()}
          </div>
          <div className="text-slate-300 text-xs text-right max-w-[60%] truncate">
            {categories.length > 0 ? categories.join(', ') : 'Service categories pending'}
            {experienceYears > 0 ? ` • ${experienceYears} yrs` : ''}
          </div>
        </div>
      </div>
    </Link>
  );
}
