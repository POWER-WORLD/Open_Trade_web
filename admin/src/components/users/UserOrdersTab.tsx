"use client";

import { MapPin, Package } from 'lucide-react';
import type { UserAddressRecord, UserOrderRecord } from './types';

export interface UserOrdersTabProps {
  isBuyer: boolean;
  addresses?: UserAddressRecord[];
  orders?: UserOrderRecord[];
}

/**
 * Saved shipping addresses and recent orders/transactions tab.
 */
export function UserOrdersTab({ isBuyer, addresses, orders }: UserOrdersTabProps) {
  return (
    <div className="space-y-6">
      {/* Buyer Addresses */}
      {isBuyer && Array.isArray(addresses) && addresses.length > 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-zinc-600" />
            Saved Shipping Addresses ({addresses.length})
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr, idx) => (
              <div key={idx} className="rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 space-y-1 text-xs sm:text-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-900">{addr.address_recipient_name || 'Recipient'}</span>
                  {addr.address_is_default && (
                    <span className="rounded-md bg-zinc-900 text-white text-[10px] font-bold px-2 py-0.5">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-zinc-600">{addr.address_line_1} {addr.address_line_2}</p>
                <p className="text-zinc-600">{addr.address_city}, {addr.address_state} - {addr.address_pin_code}</p>
                <p className="text-zinc-500 font-mono text-xs">{addr.address_phone_number}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Orders */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
          <Package className="h-4 w-4 text-zinc-600" />
          Recent Orders / Transactions
        </h3>

        {Array.isArray(orders) && orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              <thead>
                <tr className="border-b border-zinc-200 text-zinc-500">
                  <th className="py-2 px-3 font-semibold">Order ID</th>
                  <th className="py-2 px-3 font-semibold">Total Amount</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 px-3 font-semibold">Payment</th>
                  <th className="py-2 px-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {orders.map((ord) => (
                  <tr key={ord.order_id || String(ord.order_created_at)} className="hover:bg-zinc-50">
                    <td className="py-2.5 px-3 font-mono font-medium text-zinc-800">{ord.order_id}</td>
                    <td className="py-2.5 px-3 font-bold text-zinc-900">₹{Number(ord.order_total_amount || 0).toLocaleString()}</td>
                    <td className="py-2.5 px-3">
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs capitalize text-zinc-700">
                        {ord.order_status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 capitalize text-zinc-600">{ord.order_payment_status || 'pending'}</td>
                    <td className="py-2.5 px-3 text-zinc-500">
                      {ord.order_created_at ? new Date(ord.order_created_at).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-zinc-400 italic">No recent transactions recorded for this account.</p>
        )}
      </div>
    </div>
  );
}

