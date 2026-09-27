'use client';

import { useEffect, useState } from 'react';
import { Activity, Clock, AlertCircle } from 'lucide-react';

interface ActivityLog {
  logId: string;
  employeeId: string;
  activityType: string;
  description: string;
  createdAt: string;
}

export default function ServiceActivityMonitoringPage() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const itemsPerPage = 50;

  useEffect(() => {
    fetchActivities();
    const interval = setInterval(fetchActivities, 30000);
    return () => clearInterval(interval);
  }, [currentPage, filterType, filterEmployee]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(filterEmployee && { employeeId: filterEmployee }),
      });

      const response = await fetch(`/api/admin/service/activity-monitoring?${params}`);
      const data = await response.json();

      if (data.success) {
        setActivities(data.data.activities || []);
        setTotalCount(data.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const activityTypes = ['login', 'logout', 'service_completed', 'service_failed', 'payment_collected', 'status_change', 'suspension', 'password_reset', 'profile_update'];

  const onlineExecutors = activities.filter((activity) => activity.activityType === 'login' && new Date(activity.createdAt).getTime() > Date.now() - 3600000).length;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Activity Monitoring</h1>
        <p className="text-xs sm:text-sm text-zinc-500">Track service executor activities and operational events</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Online Executors</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{onlineExecutors}</p>
            </div>
            <Activity className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Activities</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <Clock className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Last Updated</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">Just now</p>
            </div>
            <AlertCircle className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          >
            <option value="">All Activity Types</option>
            {activityTypes.map((type) => (
              <option key={type} value={type}>{type.replace('_', ' ').toUpperCase()}</option>
            ))}
          </select>
        </div>
        <div>
          <input
            type="text"
            placeholder="Filter by executor ID..."
            value={filterEmployee}
            onChange={(e) => {
              setFilterEmployee(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          />
        </div>
        <div>
          <button
            onClick={fetchActivities}
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-zinc-500 text-sm">No activities found</p>
          </div>
        ) : (
          <div className="relative">
            <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-zinc-200"></div>
            <div className="space-y-3">
              {activities.map((activity) => (
                <div key={activity.logId} className="relative pl-14">
                  <div className="absolute left-4.5 top-5 w-3.5 h-3.5 bg-zinc-900 ring-4 ring-white rounded-full"></div>
                  <div className="bg-white border border-zinc-200 rounded-xl p-4 shadow-sm hover:bg-zinc-50/50 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <h4 className="font-semibold text-zinc-900 text-xs sm:text-sm">
                          {activity.description}
                        </h4>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          Executor: <strong className="text-zinc-900">{activity.employeeId}</strong>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-zinc-500">{new Date(activity.createdAt).toLocaleTimeString()}</p>
                        <p className="text-[10px] text-zinc-400 mt-0.5">{new Date(activity.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="mt-2.5">
                      <span className="inline-block px-2 py-0.5 bg-zinc-100 text-zinc-800 text-[10px] rounded border border-zinc-200 font-semibold uppercase tracking-wider">
                        {activity.activityType.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Previous
          </button>
          <div className="flex gap-1">
            {Array.from({ length: Math.ceil(totalCount / itemsPerPage) }, (_, i) => i + 1)
              .slice(Math.max(0, currentPage - 3), Math.min(Math.ceil(totalCount / itemsPerPage), currentPage + 2))
              .map((page) => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    currentPage === page
                      ? 'bg-zinc-900 text-white font-semibold'
                      : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage((page) => Math.min(Math.ceil(totalCount / itemsPerPage), page + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Next
          </button>
        </div>
      )}

      {/* Info */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-xs text-zinc-500">
        <strong className="text-zinc-900">Auto-refresh:</strong> This page automatically updates every 30 seconds to capture the latest activities.
      </div>
    </div>
  );
}
