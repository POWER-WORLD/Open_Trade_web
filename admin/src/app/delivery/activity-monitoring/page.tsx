/**
 * Activity Monitoring Page
 * Track delivery agent activities and operational logs
 */

'use client';

import { useState, useEffect } from 'react';
import { Activity, User, Clock, AlertCircle, CheckCircle } from 'lucide-react';

interface ActivityLog {
  logId: string;
  employeeId: string;
  activityType: string;
  description: string;
  createdAt: string;
}

interface ActivityData {
  activities: ActivityLog[];
  total: number;
  page: number;
  pages: number;
}

const activityTypeIcons: Record<string, any> = {
  login: '🔓',
  logout: '🔒',
  delivery_completed: '✅',
  delivery_failed: '❌',
  cod_collected: '💰',
  status_change: '🔄',
  suspension: '⏸️',
  password_reset: '🔑',
  profile_update: '📝',
};

const activityTypeColors: Record<string, string> = {
  login: 'text-green-300',
  logout: 'text-slate-300',
  delivery_completed: 'text-blue-300',
  delivery_failed: 'text-red-300',
  cod_collected: 'text-yellow-300',
  status_change: 'text-purple-300',
  suspension: 'text-orange-300',
  password_reset: 'text-indigo-300',
  profile_update: 'text-cyan-300',
};

export default function ActivityMonitoringPage() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const itemsPerPage = 50;

  useEffect(() => {
    fetchActivities();
    const interval = setInterval(fetchActivities, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [currentPage, filterType, filterEmployee]);

  const fetchActivities = async () => {
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(filterEmployee && { employeeId: filterEmployee }),
      });

      const response = await fetch(`/api/admin/delivery/activity-monitoring?${params}`);
      const data = await response.json();

      if (data.success) {
        setActivities(data.data.activities);
        setTotalCount(data.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const activityTypes = ['login', 'logout', 'delivery_completed', 'delivery_failed', 'cod_collected', 'status_change', 'suspension', 'password_reset', 'profile_update'];

  const onlineAgents = activities.filter(a => a.activityType === 'login' && new Date(a.createdAt).getTime() > Date.now() - 3600000).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Activity Monitoring</h1>
        <p className="text-slate-400">Track all delivery agent activities and operational events</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Online Agents</p>
              <p className="text-2xl font-bold text-green-300 mt-1">{onlineAgents}</p>
            </div>
            <Activity className="w-10 h-10 text-green-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Activities</p>
              <p className="text-2xl font-bold text-indigo-300 mt-1">{totalCount}</p>
            </div>
            <Clock className="w-10 h-10 text-indigo-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Last Updated</p>
              <p className="text-2xl font-bold text-blue-300 mt-1">Just now</p>
            </div>
            <AlertCircle className="w-10 h-10 text-blue-500/30" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Activity Types</option>
            {activityTypes.map(type => (
              <option key={type} value={type}>{type.replace('_', ' ').toUpperCase()}</option>
            ))}
          </select>
        </div>
        <div>
          <input
            type="text"
            placeholder="Filter by employee ID..."
            value={filterEmployee}
            onChange={(e) => {
              setFilterEmployee(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div>
          <button
            onClick={fetchActivities}
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="space-y-2">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : activities.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No activities found</p>
          </div>
        ) : (
          <div className="relative">
            {/* Timeline vertical line */}
            <div className="absolute left-12 top-0 bottom-0 w-0.5 bg-gradient-to-b from-indigo-500 via-purple-500 to-transparent"></div>

            {/* Activity items */}
            <div className="space-y-4">
              {activities.map((activity, idx) => (
                <div key={activity.logId} className="relative pl-28">
                  {/* Timeline dot */}
                  <div className="absolute left-3 top-2 w-6 h-6 bg-slate-800 border-4 border-indigo-600 rounded-full"></div>

                  {/* Activity card */}
                  <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{activityTypeIcons[activity.activityType] || '📌'}</span>
                          <div>
                            <h4 className={`font-semibold ${activityTypeColors[activity.activityType] || 'text-slate-300'}`}>
                              {activity.description}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1">
                              Employee: <strong>{activity.employeeId}</strong>
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-400">
                          {new Date(activity.createdAt).toLocaleTimeString()}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {new Date(activity.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {/* Activity type badge */}
                    <div className="mt-3">
                      <span className="inline-block px-3 py-1 bg-slate-700/50 text-slate-300 text-xs rounded-full border border-slate-600/50">
                        {activity.activityType.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <div className="flex gap-1">
            {Array.from({ length: Math.ceil(totalCount / itemsPerPage) }, (_, i) => i + 1)
              .slice(Math.max(0, currentPage - 3), Math.min(Math.ceil(totalCount / itemsPerPage), currentPage + 2))
              .map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === page
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage), p + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}

      {/* Info */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
        <p className="text-blue-300 text-sm">
          <strong>Auto-refresh:</strong> This page refreshes every 30 seconds to show the latest activities.
        </p>
      </div>
    </div>
  );
}
