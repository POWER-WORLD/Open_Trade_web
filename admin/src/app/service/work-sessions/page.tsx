'use client';

import { useEffect, useState } from 'react';
import { Clock, Activity, CheckCircle, AlertCircle, User } from 'lucide-react';

interface WorkSession {
  sessionId: string;
  employeeId: string;
  serviceId: string;
  customerName: string;
  status: string;
  startedAt: string;
  endedAt?: string;
  remarks?: string;
}

export default function WorkSessionsPage() {
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');

  const itemsPerPage = 25;

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 30000);
    return () => clearInterval(interval);
  }, [currentPage, filterStatus, filterEmployee]);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(filterEmployee && { employeeId: filterEmployee }),
      });

      const response = await fetch(`/api/admin/service/work-sessions?${params}`);
      const data = await response.json();

      if (data.success) {
        setSessions(data.data.sessions || []);
        setTotalCount(data.data.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch work sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredSessions = sessions.filter((session) => {
    if (filterStatus && session.status !== filterStatus) return false;
    return true;
  });

  const statusCounts = {
    open: sessions.filter((session) => session.status === 'open').length,
    in_progress: sessions.filter((session) => session.status === 'in_progress').length,
    completed: sessions.filter((session) => session.status === 'completed').length,
    escalated: sessions.filter((session) => session.status === 'escalated').length,
    cancelled: sessions.filter((session) => session.status === 'cancelled').length,
  };

  const statusStyles: Record<string, string> = {
    open: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    in_progress: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    completed: 'bg-green-500/20 text-green-300 border-green-500/30',
    escalated: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
    cancelled: 'bg-red-500/20 text-red-300 border-red-500/30',
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Work Sessions</h1>
        <p className="text-slate-400">Track active and completed service work sessions</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-medium">Total</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{totalCount}</p>
            </div>
            <Activity className="w-8 h-8 text-slate-500/30" />
          </div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-300 text-xs font-medium">Open</p>
              <p className="text-2xl font-bold text-blue-200 mt-1">{statusCounts.open}</p>
            </div>
            <Clock className="w-8 h-8 text-blue-500/30" />
          </div>
        </div>
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-300 text-xs font-medium">In Progress</p>
              <p className="text-2xl font-bold text-purple-200 mt-1">{statusCounts.in_progress}</p>
            </div>
            <User className="w-8 h-8 text-purple-500/30" />
          </div>
        </div>
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-300 text-xs font-medium">Completed</p>
              <p className="text-2xl font-bold text-green-200 mt-1">{statusCounts.completed}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-500/30" />
          </div>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-300 text-xs font-medium">Escalated</p>
              <p className="text-2xl font-bold text-red-200 mt-1">{statusCounts.escalated}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-red-500/30" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="escalated">Escalated</option>
            <option value="cancelled">Cancelled</option>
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
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div>
          <button
            onClick={fetchSessions}
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No work sessions found</p>
          </div>
        ) : (
          filteredSessions.map((session) => (
            <div key={session.sessionId} className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 hover:bg-slate-800/70 transition-colors">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-xs text-slate-400 uppercase">Session</p>
                  <p className="font-semibold text-slate-100 mt-1">{session.sessionId}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400 uppercase">Executor</p>
                  <p className="font-semibold text-slate-100 mt-1">{session.employeeId}</p>
                </div>

                <div className="md:col-span-2">
                  <p className="text-xs text-slate-400 uppercase">Service / Customer</p>
                  <p className="text-slate-100 font-medium mt-1">{session.serviceId}</p>
                  <p className="text-xs text-slate-400 mt-1">{session.customerName}</p>
                </div>

                <div>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold border ${statusStyles[session.status] || statusStyles.open}`}>
                    {session.status.replace('_', ' ').toUpperCase()}
                  </span>
                  <p className="text-xs text-slate-400 mt-2">{new Date(session.startedAt).toLocaleTimeString()}</p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-600/30 text-sm text-slate-300 flex items-center justify-between gap-4">
                <div>
                  <span className="text-slate-400">Remarks: </span>
                  <span>{session.remarks || 'No remarks added'}</span>
                </div>
                <div>
                  {session.endedAt ? `Ended ${new Date(session.endedAt).toLocaleString()}` : 'Ongoing'}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8">
          <button
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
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
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${currentPage === page ? 'bg-indigo-600 text-white' : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'}`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage((page) => Math.min(Math.ceil(totalCount / itemsPerPage), page + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
