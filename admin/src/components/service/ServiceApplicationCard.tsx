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
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-zinc-300 shadow-xs transition-all cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-zinc-900">{fullName}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">{applicationId}</p>
          </div>
          <ExecutorStatusBadge status={status} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Phone</p>
            <p className="text-zinc-800 font-medium text-xs mt-0.5">{phone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Email</p>
            <p className="text-zinc-800 font-medium text-xs truncate mt-0.5">{email}</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
            <span>{city}, {state}</span>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Experience</p>
            <p className="text-zinc-800 font-medium text-xs mt-0.5">{experienceYears} yrs</p>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-200 flex items-center justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(submittedAt).toLocaleDateString()}
          </div>
          <div className="text-zinc-700 text-xs text-right max-w-[60%] truncate font-medium">
            {categories.length > 0 ? categories.join(', ') : 'Categories pending'}
          </div>
        </div>
      </div>
    </Link>
  );
}
