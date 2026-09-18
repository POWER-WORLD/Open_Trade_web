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
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-all hover:border-slate-600/50 cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-slate-100">{resolvedFullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{resolvedId}</p>
          </div>
          <DeliveryStatusBadge status={resolvedStatus} />
        </div>

        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400">
              <Truck className="w-4 h-4" />
              <span>Deliveries</span>
            </div>
            <span className="font-semibold text-slate-200">{completedDeliveries}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400">
              <Star className="w-4 h-4" />
              <span>Rating</span>
            </div>
            <span className="font-semibold text-yellow-300">⭐ {resolvedRating.toFixed(1)}</span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-400">
              <TrendingUp className="w-4 h-4" />
              <span>Completion</span>
            </div>
            <span className="font-semibold text-green-300">{completionRate}%</span>
          </div>

          <div className="flex items-center gap-2 text-slate-400">
            <MapPin className="w-4 h-4" />
            <span>{city}</span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-600/30 text-xs text-slate-400">
          {resolvedPhone}
        </div>
      </div>
    </Link>
  );
}
