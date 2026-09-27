/**
 * Suspended Service Executors Management Page
 * Review, reactivate, or delete suspended/blocked executors
 */

'use client';

import { useState, useEffect } from 'react';
import { RotateCcw, Trash2, AlertCircle, Filter } from 'lucide-react';

interface SuspendedExecutor {
  _id: string;
  provider_id: string;
  provider_name: string;
  provider_phone_number: string;
  provider_email: string;
  city: string;
  state: string;
  provider_status: string;
  provider_rating: number;
  completedServices: number;
  suspensionReason?: string;
  suspendedAt?: string;
}

export default function SuspendedExecutorsPage() {
  const [executors, setExecutors] = useState<SuspendedExecutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'suspended' | 'blocked' | 'unavailable'>('suspended');

  useEffect(() => {
    fetchSuspendedExecutors();
  }, [filterStatus]);

  const fetchSuspendedExecutors = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/admin/service/executors?status=${filterStatus}`);
      const data = await response.json();

      if (data.success) {
        setExecutors(data.data.executors || []);
      }
    } catch (error) {
      console.error('Failed to fetch suspended executors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async (provider_id: string) => {
    if (!confirm('Are you sure you want to reactivate this executor?')) return;

    try {
      const response = await fetch(`/api/admin/service/executors/${provider_id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'active' }),
      });

      if (response.ok) {
        alert('Executor reactivated successfully');
        fetchSuspendedExecutors();
      }
    } catch (error) {
      console.error('Reactivation error:', error);
    }
  };

  const handleDelete = async (provider_id: string) => {
    if (!confirm('Are you sure you want to permanently delete this executor?')) return;

    try {
      const response = await fetch(`/api/admin/service/executors/${provider_id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        alert('Executor deleted successfully');
        fetchSuspendedExecutors();
      }
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Suspended Executors</h1>
        <p className="mt-1 text-xs sm:text-sm text-zinc-500">Manage suspended and blocked service executors</p>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {(['suspended', 'blocked', 'unavailable'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              filterStatus === status
                ? 'bg-zinc-900 text-white shadow-sm font-semibold'
                : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total {filterStatus}</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{executors.length}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Avg Completed Services</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                {executors.length > 0 
                  ? Math.round(executors.reduce((sum, e) => sum + e.completedServices, 0) / executors.length)
                  : 0}
              </p>
            </div>
            <Filter className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Services</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                {executors.reduce((sum, e) => sum + e.completedServices, 0)}
              </p>
            </div>
            <Filter className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      {/* Executors List */}
      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          </div>
        ) : executors.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-zinc-500 text-sm">No {filterStatus} executors found</p>
          </div>
        ) : (
          executors.map((executor) => (
            <div
              key={executor._id}
              className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm hover:bg-zinc-50/50 transition-colors"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 items-center">
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Provider ID</p>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm mt-0.5">{executor.provider_id}</p>
                </div>

                <div>
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Name</p>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm mt-0.5">{executor.provider_name}</p>
                </div>

                <div>
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Contact</p>
                  <div className="mt-0.5 text-xs sm:text-sm">
                    <p className="text-zinc-800">{executor.provider_phone_number}</p>
                    <p className="text-zinc-500 text-xs">{executor.provider_email}</p>
                  </div>
                </div>

                <div>
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Status &amp; History</p>
                  <div className="mt-0.5">
                    <span className="inline-block px-2 py-0.5 rounded border border-zinc-200 bg-zinc-100 text-[10px] font-semibold text-zinc-800 uppercase tracking-wider">
                      {filterStatus}
                    </span>
                    <p className="text-zinc-500 text-xs mt-1">{executor.completedServices} services</p>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2">
                  <button
                    onClick={() => handleReactivate(executor.provider_id)}
                    className="flex-1 px-3 py-1.5 bg-zinc-900 hover:bg-black text-white rounded-lg font-medium transition-colors text-xs flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reactivate
                  </button>
                  <button
                    onClick={() => handleDelete(executor.provider_id)}
                    className="flex-1 px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg font-medium transition-colors text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
