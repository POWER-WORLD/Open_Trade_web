'use client';

import { useEffect, useMemo, useState } from 'react';
import { User, Activity, Star, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { SortableTable } from '../../../components/ui/SortableTable';

interface ServiceExecutor {
  _id: string;
  provider_id: string;
  provider_name: string;
  provider_phone_number: string;
  city: string;
  provider_status: string;
  provider_rating: number;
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
    executor.provider_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    executor.provider_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    executor.provider_phone_number.includes(searchQuery) ||
    executor.city.toLowerCase().includes(searchQuery.toLowerCase())
  ), [executors, searchQuery]);

  const categories = ['Plumbing', 'Electrical', 'Appliance Repair', 'Carpentry', 'Cleaning', 'Beauty', 'IT Support'];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Approved Executors</h1>
        <p className="text-xs sm:text-sm text-zinc-500">Manage and monitor active service executors</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Executors</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <User className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Active</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{executors.filter((e) => e.provider_status === 'active').length}</p>
            </div>
            <Activity className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Avg Rating</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">
                {executors.length > 0 ? (executors.reduce((sum, executor) => sum + executor.provider_rating, 0) / executors.length).toFixed(1) : '0.0'}
              </p>
            </div>
            <Star className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Services</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{executors.reduce((sum, executor) => sum + executor.completedServices, 0)}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3" role="search" aria-label="Approved executor filters">
        <div className="sm:col-span-2 md:col-span-1">
          <input
            type="text"
            placeholder="Search by name, ID, phone, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search service executors"
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          />
        </div>
        <div>
          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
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
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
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
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          </div>
        ) : filteredExecutors.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-zinc-500 text-sm">No executors found</p>
          </div>
        ) : (
          <SortableTable<ServiceExecutor>
            data={filteredExecutors}
            rowKey={(executor) => executor._id}
            emptyState={
              <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
                <p className="text-zinc-500 text-sm">No executors found</p>
              </div>
            }
            columns={[
              {
                key: 'employee',
                label: 'Employee',
                sortable: true,
                accessor: (executor) => executor.provider_name,
                render: (executor) => (
                  <div>
                    <p className="font-semibold text-zinc-900 text-xs sm:text-sm">{executor.provider_name}</p>
                    <p className="text-xs text-zinc-400 mt-0.5">{executor.provider_id}</p>
                  </div>
                ),
              },
              {
                key: 'contact',
                label: 'Contact',
                sortable: true,
                accessor: (executor) => executor.provider_phone_number,
                render: (executor) => (
                  <div className="text-xs sm:text-sm space-y-0.5">
                    <p className="text-zinc-800">{executor.provider_phone_number}</p>
                    <p className="text-zinc-500 text-xs">{executor.city}</p>
                  </div>
                ),
              },
              {
                key: 'categories',
                label: 'Categories',
                render: (executor) => (
                  <div className="flex flex-wrap gap-1">
                    {executor.serviceCategories.slice(0, 2).map((category) => (
                      <span key={category} className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 rounded text-[10px]">{category}</span>
                    ))}
                    {executor.serviceCategories.length > 2 && (
                      <span className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 rounded text-[10px]">+{executor.serviceCategories.length - 2}</span>
                    )}
                  </div>
                ),
              },
              {
                key: 'status',
                label: 'Status',
                sortable: true,
                accessor: (executor) => executor.provider_status,
                render: (executor) => {
                  const s = executor.provider_status?.toLowerCase() || '';
                  const badgeClass = s === 'active'
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : s === 'suspended'
                    ? 'border-zinc-300 bg-zinc-100 text-zinc-800'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-500';
                  return (
                    <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wider ${badgeClass}`}>
                      {executor.provider_status.replace('_', ' ')}
                    </span>
                  );
                },
              },
              {
                key: 'metrics',
                label: 'Metrics',
                sortable: true,
                accessor: (executor) => executor.completedServices,
                render: (executor) => (
                  <div className="text-xs sm:text-sm space-y-0.5">
                    <p className="text-zinc-900 font-medium">★ {executor.provider_rating.toFixed(1)}</p>
                    <p className="text-zinc-500 text-xs">{executor.completedServices} services</p>
                    <p className="text-zinc-500 text-xs">₹{executor.earnings.toLocaleString()}</p>
                  </div>
                ),
              },
            ]}
            actions={(executor) => (
              <Link
                href={`/service/approved-executors/${executor.provider_id}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-black text-white text-xs rounded-lg font-medium transition-colors shadow-sm"
              >
                Manage
              </Link>
            )}
          />
        )}
      </div>

      <div className="flex items-center justify-between pt-2">
        <div className="text-xs text-zinc-500">Page {currentPage} of {Math.max(1, Math.ceil(totalCount / itemsPerPage))}</div>
        <div className="flex gap-2">
          <button onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-50 text-zinc-700 text-xs sm:text-sm font-medium transition-colors shadow-sm">Prev</button>
          <button onClick={() => setCurrentPage((page) => Math.min(Math.max(1, Math.ceil(totalCount / itemsPerPage)), page + 1))} className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm">Next</button>
        </div>
      </div>
    </div>
  );
}
