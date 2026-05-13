/**
 * COD Management Page
 * Track cash on delivery collections and settlements
 */

'use client';

import { useState, useEffect } from 'react';
import { DollarSign, TrendingUp, CheckCircle, Clock, AlertCircle } from 'lucide-react';

interface CODStatus {
  totalCollected: number;
  pendingCount: number;
  settledCount: number;
  collectedCount: number;
}

export default function CODManagementPage() {
  const [codStatus, setCodStatus] = useState<CODStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCODStatus();
    const interval = setInterval(fetchCODStatus, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  const fetchCODStatus = async () => {
    try {
      const response = await fetch('/api/admin/delivery/cod/status');
      const data = await response.json();

      if (data.success) {
        setCodStatus(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch COD status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">COD Management</h1>
        <p className="text-slate-400">Track cash on delivery collections and settlements</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-emerald-500/10 to-green-500/10 border border-green-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-300 text-sm font-medium">Total Collected</p>
              <p className="text-3xl font-bold text-green-200 mt-2">₹{codStatus?.totalCollected.toLocaleString()}</p>
            </div>
            <DollarSign className="w-12 h-12 text-green-500/30" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border border-blue-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-300 text-sm font-medium">Collected Orders</p>
              <p className="text-3xl font-bold text-blue-200 mt-2">{codStatus?.collectedCount}</p>
            </div>
            <CheckCircle className="w-12 h-12 text-blue-500/30" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 border border-yellow-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-300 text-sm font-medium">Pending Settlement</p>
              <p className="text-3xl font-bold text-yellow-200 mt-2">{codStatus?.pendingCount}</p>
            </div>
            <Clock className="w-12 h-12 text-yellow-500/30" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500/10 to-pink-500/10 border border-purple-500/30 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-300 text-sm font-medium">Settled Orders</p>
              <p className="text-3xl font-bold text-purple-200 mt-2">{codStatus?.settledCount}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-purple-500/30" />
          </div>
        </div>
      </div>

      {/* COD Flow Chart */}
      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-slate-100 mb-6">COD Settlement Flow</h2>
        
        <div className="space-y-4">
          {/* Step 1: Order Placed */}
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-indigo-600 text-white font-bold">1</div>
            <div className="flex-1">
              <p className="font-semibold text-slate-100">Order Placed with COD</p>
              <p className="text-sm text-slate-400 mt-1">Customer orders product/service with Cash on Delivery option</p>
            </div>
            <div className="text-2xl font-bold text-slate-300">📦</div>
          </div>

          {/* Arrow */}
          <div className="flex items-center justify-center h-8">
            <div className="w-1 h-full bg-gradient-to-b from-indigo-500 to-transparent"></div>
          </div>

          {/* Step 2: Delivery Agent Collects */}
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-600 text-white font-bold">2</div>
            <div className="flex-1">
              <p className="font-semibold text-slate-100">Delivery Agent Collects COD</p>
              <p className="text-sm text-slate-400 mt-1">Agent collects cash during delivery and confirms collection</p>
            </div>
            <div className="text-2xl font-bold text-slate-300">💰</div>
          </div>

          {/* Arrow */}
          <div className="flex items-center justify-center h-8">
            <div className="w-1 h-full bg-gradient-to-b from-blue-500 to-transparent"></div>
          </div>

          {/* Step 3: Pending Settlement */}
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-yellow-600 text-white font-bold">3</div>
            <div className="flex-1">
              <p className="font-semibold text-slate-100">COD in Settlement Period</p>
              <p className="text-sm text-slate-400 mt-1">COD amount held pending verification and reconciliation</p>
            </div>
            <div className="text-2xl font-bold text-slate-300">⏳</div>
          </div>

          {/* Arrow */}
          <div className="flex items-center justify-center h-8">
            <div className="w-1 h-full bg-gradient-to-b from-yellow-500 to-transparent"></div>
          </div>

          {/* Step 4: Settlement */}
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-600 text-white font-bold">4</div>
            <div className="flex-1">
              <p className="font-semibold text-slate-100">COD Settled</p>
              <p className="text-sm text-slate-400 mt-1">Amount transferred to seller/service provider after verification</p>
            </div>
            <div className="text-2xl font-bold text-slate-300">✅</div>
          </div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* COD Summary */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-slate-100 mb-4">COD Summary</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
              <div>
                <p className="text-slate-400 text-sm">Orders with COD</p>
                <p className="text-slate-200 font-semibold mt-1">{(codStatus?.collectedCount || 0) + (codStatus?.pendingCount || 0)}</p>
              </div>
              <div className="text-3xl font-bold text-indigo-400">{((codStatus?.collectedCount || 0) + (codStatus?.pendingCount || 0))}</div>
            </div>
            
            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
              <div>
                <p className="text-slate-400 text-sm">Average COD Amount</p>
                <p className="text-slate-200 font-semibold mt-1">₹{Math.round((codStatus?.totalCollected || 0) / Math.max(1, (codStatus?.collectedCount || 0) + (codStatus?.pendingCount || 0)))}</p>
              </div>
              <div className="text-3xl font-bold text-blue-400">💵</div>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-700/30 rounded-lg">
              <div>
                <p className="text-slate-400 text-sm">Settlement Rate</p>
                <p className="text-slate-200 font-semibold mt-1">
                  {Math.round((codStatus?.settledCount || 0) / Math.max(1, (codStatus?.collectedCount || 0) + (codStatus?.pendingCount || 0)) * 100)}%
                </p>
              </div>
              <div className="text-3xl font-bold text-green-400">📊</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6 space-y-4">
          <h3 className="text-lg font-semibold text-slate-100">Management Actions</h3>
          
          <button className="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors text-sm">
            Generate Settlement Report
          </button>
          
          <button className="w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm">
            Reconcile Pending COD
          </button>
          
          <button className="w-full px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-medium transition-colors text-sm">
            View Settlement History
          </button>
          
          <button className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors text-sm">
            Process Settlements
          </button>

          <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 mt-4">
            <p className="text-blue-300 text-xs">
              <strong>Note:</strong> COD settlements are processed daily. Ensure all deliveries are marked as completed before settlement.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
