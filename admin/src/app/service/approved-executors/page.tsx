 'use client';

import { useEffect, useMemo, useState } from 'react';
import { Search, User, Activity, Star, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { SortableTable } from '../../../components/ui/SortableTable';

interface ServiceExecutor {
  _id: string;
  employeeId: string;
  fullName: string;
  phone: string;
  city: string;
  status: string;
  rating: number;
  completedServices: number;
  earnings: number;
  serviceCategories: string[];
}

export default function ApprovedExecutorsPage() {
  const [executors, setExecutors] = useState<ServiceExecutor[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const itemsPerPage = 20;

  useEffect(() => {
    fetchExecutors();
  }, [currentPage, filterCategory, filterStatus]);

  const fetchExecutors = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(filterCategory && { category: filterCategory }),
        ...(filterStatus && { status: filterStatus }),
      });

      const response = await fetch(`/api/admin/service/executors?${params}`);
      const data = await response.json();

      if (data.success) {
        setExecutors(data.data.executors || []);
        setTotalCount(data.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch executors:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredExecutors = useMemo(() => executors.filter((executor) =>
    executor.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    executor.employeeId.toLowerCase().includes(searchQuery.toLowerCase()) ||
    executor.phone.includes(searchQuery) ||
    executor.city.toLowerCase().includes(searchQuery.toLowerCase())
  ), [executors, searchQuery]);

  const categories = ['Plumbing', 'Electrical', 'Appliance Repair', 'Carpentry', 'Cleaning', 'Beauty', 'IT Support'];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Approved Executors</h1>
        <p className="text-slate-400">Manage and monitor active service executors</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Executors</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{totalCount}</p>
            </div>
            <User className="w-10 h-10 text-indigo-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Active</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{executors.filter((e) => e.status === 'active').length}</p>
            </div>
            <Activity className="w-10 h-10 text-green-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Avg Rating</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">
                {executors.length > 0 ? (executors.reduce((sum, executor) => sum + executor.rating, 0) / executors.length).toFixed(1) : '0.0'}
              </p>
            </div>
            <Star className="w-10 h-10 text-yellow-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Services</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{executors.reduce((sum, executor) => sum + executor.completedServices, 0)}</p>
            </div>
            <TrendingUp className="w-10 h-10 text-blue-500/30" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" role="search" aria-label="Approved executor filters">
        <div className="md:col-span-1">
          <input
            type="text"
            placeholder="Search by name, ID, phone, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search service executors"
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div>
          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Categories</option>
            {categories.map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        <div>
          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="offline">Offline</option>
            <option value="on_service">On Service</option>
            <option value="suspended">Suspended</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>
        <div>
          <button
            onClick={fetchExecutors}
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : filteredExecutors.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No executors found</p>
          </div>
        ) : (
          <SortableTable<ServiceExecutor>
            data={filteredExecutors}
            rowKey={(executor) => executor._id}
            emptyState={
              <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
                <p className="text-slate-400">No executors found</p>
              </div>
            }
            columns={[
              {
                key: 'employee',
                label: 'Employee',
                sortable: true,
                accessor: (executor) => executor.fullName,
                render: (executor) => (
                  <div>
                    <p className="font-semibold text-slate-100">{executor.fullName}</p>
                    <p className="text-xs text-slate-400 mt-1">{executor.employeeId}</p>
                  </div>
                ),
              },
              {
                key: 'contact',
                label: 'Contact',
                sortable: true,
                accessor: (executor) => executor.phone,
                render: (executor) => (
                  <div className="text-sm space-y-1">
                    <p className="text-slate-300">{executor.phone}</p>
                    <p className="text-slate-400 text-xs">{executor.city}</p>
                  </div>
                ),
              },
              {
                key: 'categories',
                label: 'Categories',
                render: (executor) => (
                  <div className="flex flex-wrap gap-1">
                    {executor.serviceCategories.slice(0, 2).map((category) => (
                      <span key={category} className="px-2 py-1 bg-slate-700/50 text-slate-300 rounded text-xs">{category}</span>
                    ))}
                    {executor.serviceCategories.length > 2 && (
                      <span className="px-2 py-1 bg-slate-700/50 text-slate-300 rounded text-xs">+{executor.serviceCategories.length - 2}</span>
                    )}
                  </div>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                sortable: true,
                accessor: (executor) => executor.status,
                render: (executor) => (
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${executor.status === 'active' ? 'bg-green-500/20 text-green-300 border-green-500/30' : executor.status === 'suspended' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' : 'bg-slate-500/20 text-slate-300 border-slate-500/30'}`}>
                    {executor.status.replace('_', ' ').toUpperCase()}
                  </span>
                ),
              },
              {
                key: 'metrics',
                label: 'Metrics',
                sortable: true,
                accessor: (executor) => executor.completedServices,
                render: (executor) => (
                  <div className="text-sm space-y-1">
                    <p className="text-slate-300">⭐ {executor.rating.toFixed(1)}</p>
                    <p className="text-slate-400 text-xs">{executor.completedServices} services</p>
                    <p className="text-slate-400 text-xs">₹{executor.earnings.toLocaleString()}</p>
                  </div>
                ),
              },
            ]}
            actions={(executor) => (
              <Link
                href={`/service/approved-executors/${executor.employeeId}`}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Manage
              </Link>
            )}
          />
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="text-slate-400">Page {currentPage} of {Math.max(1, Math.ceil(totalCount / itemsPerPage))}</div>
        <div className="flex gap-2">
          <button onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200">Prev</button>
          <button onClick={() => setCurrentPage((page) => Math.min(Math.max(1, Math.ceil(totalCount / itemsPerPage)), page + 1))} className="px-4 py-2 rounded-lg bg-indigo-600 text-white">Next</button>
        </div>
      </div>
    </div>
  );
}
