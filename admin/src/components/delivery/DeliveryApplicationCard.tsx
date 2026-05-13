/**
 * Delivery Application Card Component
 * Reusable card for displaying delivery application previews
 */

'use client';

import { MapPin, Truck, Calendar } from 'lucide-react';
import Link from 'next/link';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';

interface DeliveryApplicationCardProps {
  applicationId: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  vehicleType: string;
  submittedAt: string;
  status: string;
}

export function DeliveryApplicationCard({
  applicationId,
  fullName,
  phone,
  email,
  city,
  state,
  vehicleType,
  submittedAt,
  status,
}: DeliveryApplicationCardProps) {
  return (
    <Link href={`/delivery/pending-applications/${applicationId}`}>
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-all hover:border-slate-600/50 cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-slate-100">{fullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{applicationId}</p>
          </div>
          <DeliveryStatusBadge status={status} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-slate-400">Phone</p>
            <p className="text-slate-200 font-medium">{phone}</p>
          </div>
          <div>
            <p className="text-slate-400">Email</p>
            <p className="text-slate-200 font-medium text-xs truncate">{email}</p>
          </div>
          <div className="flex items-center gap-1">
            <MapPin className="w-4 h-4 text-slate-500" />
            <span className="text-slate-300">{city}, {state}</span>
          </div>
          <div className="flex items-center gap-1">
            <Truck className="w-4 h-4 text-slate-500" />
            <span className="text-slate-300 capitalize">{vehicleType}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-600/30 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1 text-slate-400">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(submittedAt).toLocaleDateString()}
          </div>
          <span className="text-indigo-400 font-medium">Review →</span>
        </div>
      </div>
    </Link>
  );
}
