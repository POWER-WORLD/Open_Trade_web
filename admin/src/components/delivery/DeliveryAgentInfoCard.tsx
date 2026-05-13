/**
 * Delivery Agent Info Card Component
 * Reusable card for agent profile display
 */

'use client';

import { Star, Truck, MapPin, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { DeliveryStatusBadge } from './DeliveryStatusBadge';

interface DeliveryAgentInfoCardProps {
  employeeId: string;
  fullName: string;
  phone: string;
  city: string;
  status: string;
  rating: number;
  completedDeliveries: number;
  completionRate: number;
  vehicleType: string;
}

export function DeliveryAgentInfoCard({
  employeeId,
  fullName,
  phone,
  city,
  status,
  rating,
  completedDeliveries,
  completionRate,
  vehicleType,
}: DeliveryAgentInfoCardProps) {
  return (
    <Link href={`/delivery/approved-agents/${employeeId}`}>
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-all hover:border-slate-600/50 cursor-pointer space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-semibold text-slate-100">{fullName}</h3>
            <p className="text-xs text-slate-400 mt-1">{employeeId}</p>
          </div>
          <DeliveryStatusBadge status={status} />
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
            <span className="font-semibold text-yellow-300">⭐ {rating.toFixed(1)}</span>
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
          {phone}
        </div>
      </div>
    </Link>
  );
}
