/**
 * Delivery Application Card Component
 * Reusable card for displaying delivery application previews
 */

'use client';

import { MapPin, Truck, Calendar } from 'lucide-react';
import Link from 'next/link';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';

interface DeliveryApplicationCardProps {
  delivery_id?: string;
  applicationId: string;
  delivery_full_name?: string;
  fullName: string;
  delivery_phone_number?: string;
  phone: string;
  delivery_email?: string;
  email: string;
  city: string;
  state: string;
  delivery_vehicle_type?: string;
  vehicleType: string;
  submittedAt: string;
  delivery_status?: string;
  status: string;
}

export function DeliveryApplicationCard({
  delivery_id,
  applicationId,
  delivery_full_name,
  fullName,
  delivery_phone_number,
  phone,
  delivery_email,
  email,
  city,
  state,
  delivery_vehicle_type,
  vehicleType,
  submittedAt,
  delivery_status,
  status,
}: DeliveryApplicationCardProps) {
  const resolvedId = delivery_id || applicationId;
  const resolvedFullName = delivery_full_name || fullName;
  const resolvedPhone = delivery_phone_number || phone;
  const resolvedEmail = delivery_email || email;
  const resolvedStatus = delivery_status || status;
  const resolvedVehicleType = delivery_vehicle_type || vehicleType;

  return (
    <Link href={`/delivery/pending-applications/${resolvedId}`}>
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-all hover:border-slate-600/50 cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-slate-100">{resolvedFullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{resolvedId}</p>
          </div>
          <DeliveryStatusBadge status={resolvedStatus} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-slate-400">Phone</p>
            <p className="text-slate-200 font-medium">{resolvedPhone}</p>
          </div>
          <div>
            <p className="text-slate-400">Email</p>
            <p className="text-slate-200 font-medium text-xs truncate">{resolvedEmail}</p>
          </div>
          <div className="flex items-center gap-1">
            <MapPin className="w-4 h-4 text-slate-500" />
            <span className="text-slate-300">{city}, {state}</span>
          </div>
          <div className="flex items-center gap-1">
            <Truck className="w-4 h-4 text-slate-500" />
            <span className="text-slate-300 capitalize">{resolvedVehicleType}</span>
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
