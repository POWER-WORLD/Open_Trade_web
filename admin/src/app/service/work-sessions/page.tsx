'use client';

import { useState, useEffect } from 'react';
import { Activity, Clock, User, CheckCircle, AlertCircle } from 'lucide-react';

interface WorkSession {
  sessionId: string;
  assignmentId: string;
  employeeId: string;
  serviceId: string;
  customerName: string;
  status: string;
  startedAt: string;
  endedAt?: string;
  remarks?: string;
}

const statusStyles: Record<string, string> = {
  open: 'bg-zinc-100 text-zinc-800 border-zinc-200',
  in_progress: 'bg-zinc-200 text-zinc-900 border-zinc-300 font-semibold',
  completed: 'bg-zinc-900 text-white border-zinc-900',
  escalated: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  cancelled: 'bg-zinc-50 text-zinc-500 border-zinc-200',
};

export default function WorkSessionsPage() {
  const [sessions, setSessions] = useState<WorkSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployee, setFilterEmployee] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const itemsPerPage = 20;

  useEffect(() => {
    fetchSessions();
  }, [filterStatus, filterEmployee, currentPage]);

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(currentPage),
        limit: String(itemsPerPage),
        ...(filterStatus && { status: filterStatus }),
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

  const statusCounts = {
    open: sessions.filter((s) => s.status === 'open').length,
    in_progress: sessions.filter((s) => s.status === 'in_progress').length,
    completed: sessions.filter((s) => s.status === 'completed').length,
    escalated: sessions.filter((s) => s.status === 'escalated').length,
  };

  const filteredSessions = sessions.filter((session) => {
    if (filterStatus && session.status !== filterStatus) return false;
    if (filterEmployee && !session.employeeId.toLowerCase().includes(filterEmployee.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Work Sessions</h1>
        <p className="text-xs sm:text-sm text-zinc-500">Track active and completed service work sessions</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <Activity className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Open</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusCounts.open}</p>
            </div>
            <Clock className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">In Progress</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusCounts.in_progress}</p>
            </div>
            <User className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Completed</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusCounts.completed}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Escalated</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{statusCounts.escalated}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
          />
        </div>
        <div>
          <button
            onClick={fetchSessions}
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-zinc-500 text-sm">No work sessions found</p>
          </div>
        ) : (
          filteredSessions.map((session) => (
            <div key={session.sessionId} className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm hover:bg-zinc-50/50 transition-colors">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div>
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Session</p>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm mt-0.5">{session.sessionId}</p>
                </div>

                <div>
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Executor</p>
                  <p className="font-semibold text-zinc-900 text-xs sm:text-sm mt-0.5">{session.employeeId}</p>
                </div>

                <div className="md:col-span-2">
                  <p className="text-[10px] text-zinc-400 uppercase font-semibold">Service / Customer</p>
                  <p className="text-zinc-900 font-medium text-xs sm:text-sm mt-0.5">{session.serviceId}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{session.customerName}</p>
                </div>

                <div>
                  <span className={`inline-block px-2 py-0.5 rounded border text-[10px] font-semibold uppercase tracking-wider ${statusStyles[session.status] || statusStyles.open}`}>
                    {session.status.replace('_', ' ')}
                  </span>
                  <p className="text-[11px] text-zinc-500 mt-1.5">{new Date(session.startedAt).toLocaleTimeString()}</p>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-zinc-100 text-xs text-zinc-600 flex items-center justify-between gap-4">
                <div>
                  <span className="text-zinc-400">Remarks: </span>
                  <span className="text-zinc-800">{session.remarks || 'No remarks added'}</span>
                </div>
                <div className="text-zinc-500">
                  {session.endedAt ? `Ended ${new Date(session.endedAt).toLocaleString()}` : 'Ongoing'}
                </div>
              </div>
            </div>
          ))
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
    </div>
  );
}
