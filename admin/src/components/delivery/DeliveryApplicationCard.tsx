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
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-zinc-300 shadow-xs transition-all cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-zinc-900">{resolvedFullName}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">{resolvedId}</p>
          </div>
          <DeliveryStatusBadge status={resolvedStatus} />
        </div>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Phone</p>
            <p className="text-zinc-800 font-medium text-xs mt-0.5">{resolvedPhone}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-zinc-400 font-medium">Email</p>
            <p className="text-zinc-800 font-medium text-xs truncate mt-0.5">{resolvedEmail}</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
            <span>{city}, {state}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-zinc-600">
            <Truck className="w-3.5 h-3.5 text-zinc-400" />
            <span className="capitalize">{resolvedVehicleType}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-200 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1 text-zinc-400">
            <Calendar className="w-3.5 h-3.5" />
            {new Date(submittedAt).toLocaleDateString()}
          </div>
          <span className="text-zinc-900 font-semibold group-hover:underline">Review →</span>
        </div>
      </div>
    </Link>
  );
}
