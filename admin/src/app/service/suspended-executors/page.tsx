/**
 * Suspended Executors Management Page
 * Manage and reactivate suspended/blocked service executors
 */

'use client';

import { useState, useEffect } from 'react';
import { AlertCircle, RotateCcw, Trash2, Filter } from 'lucide-react';

interface SuspendedExecutor {
  _id: string;
  employeeId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  status: string;
  accountActivatedAt: string;
  completedServices: number;
}

export default function SuspendedExecutorsPage() {
  const [executors, setExecutors] = useState<SuspendedExecutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('suspended');

  useEffect(() => {
    fetchSuspendedExecutors();
  }, [filterStatus]);

  const fetchSuspendedExecutors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: filterStatus,
        limit: '100',
      });

      const response = await fetch(`/api/admin/service/executors?${params}`);
      const data = await response.json();

      if (data.success) {
        setExecutors(data.data.executors || []);
      }
    } catch (error) {
      console.error('Failed to fetch executors:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async (employeeId: string) => {
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'active',
        }),
      });

      if (response.ok) {
        alert('Executor reactivated successfully');
        fetchSuspendedExecutors();
      }
    } catch (error) {
      console.error('Reactivation error:', error);
    }
  };

  const handleDelete = async (employeeId: string) => {
    if (!confirm('Are you sure you want to delete this executor?')) return;
    try {
      const response = await fetch(`/api/admin/service/executors/${employeeId}`, {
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
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Suspended Executors</h1>
        <p className="text-slate-400">Manage suspended and blocked service executors</p>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-4">
        <button
          onClick={() => setFilterStatus('suspended')}
          className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
            filterStatus === 'suspended'
              ? 'bg-yellow-600 text-white'
              : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
          }`}
        >
          Suspended
        </button>
        <button
          onClick={() => setFilterStatus('blocked')}
          className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
            filterStatus === 'blocked'
              ? 'bg-red-600 text-white'
              : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
          }`}
        >
          Blocked
        </button>
        <button
          onClick={() => setFilterStatus('unavailable')}
          className={`px-6 py-2.5 rounded-lg font-medium transition-colors ${
            filterStatus === 'unavailable'
              ? 'bg-gray-600 text-white'
              : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
          }`}
        >
          Unavailable
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total {filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1)}</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{executors.length}</p>
            </div>
            <AlertCircle className="w-10 h-10 text-red-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Avg Completed Services</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">
                {executors.length > 0 
                  ? Math.round(executors.reduce((sum, e) => sum + e.completedServices, 0) / executors.length)
                  : 0}
              </p>
            </div>
            <Filter className="w-10 h-10 text-blue-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Services</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">
                {executors.reduce((sum, e) => sum + e.completedServices, 0)}
              </p>
            </div>
            <Filter className="w-10 h-10 text-purple-500/30" />
          </div>
        </div>
      </div>

      {/* Executors List */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : executors.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No {filterStatus} executors found</p>
          </div>
        ) : (
          executors.map((executor) => (
            <div
              key={executor._id}
              className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-colors"
            >
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-xs text-slate-400 uppercase">Employee ID</p>
                  <p className="font-semibold text-slate-100 mt-1">{executor.employeeId}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400 uppercase">Name</p>
                  <p className="font-semibold text-slate-100 mt-1">{executor.fullName}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400 uppercase">Contact</p>
                  <div className="mt-1">
                    <p className="text-slate-200 text-sm">{executor.phone}</p>
                    <p className="text-slate-400 text-xs">{executor.email}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-400 uppercase">Status & History</p>
                  <div className="mt-1">
                    <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${
                      filterStatus === 'suspended' 
                        ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'
                        : filterStatus === 'blocked'
                        ? 'bg-red-500/20 text-red-300 border-red-500/30'
                        : 'bg-gray-500/20 text-gray-300 border-gray-500/30'
                    }`}>
                      {filterStatus.toUpperCase()}
                    </span>
                    <p className="text-slate-400 text-xs mt-1">{executor.completedServices} services</p>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => handleReactivate(executor.employeeId)}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Reactivate
                  </button>
                  <button
                    onClick={() => handleDelete(executor.employeeId)}
                    className="flex-1 px-4 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/30 rounded-lg font-medium transition-colors text-sm flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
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
