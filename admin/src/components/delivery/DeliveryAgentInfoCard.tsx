/**
 * Delivery Agent Info Card Component
 * Reusable card for agent profile display
 */

'use client';

import { Star, Truck, MapPin, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';

interface DeliveryAgentInfoCardProps {
  delivery_id?: string;
  employeeId: string;
  delivery_full_name?: string;
  fullName: string;
  delivery_phone_number?: string;
  phone: string;
  city: string;
  delivery_status?: string;
  status: string;
  delivery_rating?: number;
  rating: number;
  completedDeliveries: number;
  completionRate: number;
  delivery_vehicle_type?: string;
  vehicleType: string;
}

export function DeliveryAgentInfoCard({
  delivery_id,
  employeeId,
  delivery_full_name,
  fullName,
  delivery_phone_number,
  phone,
  city,
  delivery_status,
  status,
  delivery_rating,
  rating,
  completedDeliveries,
  completionRate,
  delivery_vehicle_type,
  vehicleType,
}: DeliveryAgentInfoCardProps) {
  const resolvedId = delivery_id || employeeId;
  const resolvedFullName = delivery_full_name || fullName;
  const resolvedPhone = delivery_phone_number || phone;
  const resolvedStatus = delivery_status || status;
  const resolvedRating = delivery_rating !== undefined ? delivery_rating : rating;
  const resolvedVehicleType = delivery_vehicle_type || vehicleType;

  return (
    <Link href={`/delivery/approved-agents/${resolvedId}`}>
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 hover:border-zinc-300 shadow-xs transition-all cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-zinc-900">{resolvedFullName}</h3>
            <p className="text-xs text-zinc-400 mt-0.5">{resolvedId}</p>
          </div>
          <DeliveryStatusBadge status={resolvedStatus} />
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-500">
              <Truck className="w-4 h-4 text-zinc-400" />
              <span>Deliveries</span>
            </div>
            <span className="font-semibold text-zinc-900">{completedDeliveries}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-500">
              <Star className="w-4 h-4 text-zinc-400" />
              <span>Rating</span>
            </div>
            <span className="font-semibold text-zinc-900">{resolvedRating.toFixed(1)} / 5.0</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-zinc-500">
              <TrendingUp className="w-4 h-4 text-zinc-400" />
              <span>Completion</span>
            </div>
            <span className="font-semibold text-zinc-900">{completionRate}%</span>
          </div>

          <div className="flex items-center gap-2 text-zinc-500 text-xs">
            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
            <span>{city}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-zinc-200 text-xs text-zinc-400 font-mono">
          {resolvedPhone}
        </div>
      </div>
    </Link>
  );
}
