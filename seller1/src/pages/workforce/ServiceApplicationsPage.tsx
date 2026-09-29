import React, { useEffect, useState, useCallback } from 'react';
import { Clock, Search, RefreshCw, ChevronLeft, ChevronRight, Wrench, MapPin } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchServiceApplications, ServiceApplication } from '@/services/workforceService';

function ApplicationCard({ application }: { application: ServiceApplication }) {
  const statusStyles: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    under_review: 'bg-blue-100 text-blue-700',
    approved: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700',
  };
  const status = (application.status || 'pending').toLowerCase();
  const statusClass = statusStyles[status] || statusStyles.pending;

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-shadow p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{application.fullName || 'Applicant'}</h3>
            <p className="text-xs text-gray-500">{application.applicationId}</p>
          </div>
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass}`}>{status.replace('_', ' ')}</span>
      </div>
      <div className="space-y-1.5 text-sm text-gray-600">
        <p>{application.email || '—'}</p>
        <p>{application.phone || '—'}</p>
        <div className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-gray-400" /><span>{[application.city, application.state].filter(Boolean).join(', ') || '—'}</span></div>
        {application.experienceYears !== undefined && <p>{application.experienceYears} years experience</p>}
      </div>
      {application.serviceCategories && application.serviceCategories.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {application.serviceCategories.slice(0, 3).map((cat, i) => (
            <span key={i} className="text-xs bg-teal-50 text-teal-700 px-2 py-0.5 rounded-full">{cat}</span>
          ))}
        </div>
      )}
      <div className="mt-3 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400">Submitted: {application.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : '—'}</p>
      </div>
    </div>
  );
}

const ServiceApplicationsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');

  const loadApplications = useCallback(async (page: number, q: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetchServiceApplications({ token, page, limit: 12, q: q || undefined });
      const data = response?.data as any;
      setApplications(data?.applications || []);
      setTotal(data?.total || 0);
      setPages(data?.pages || 1);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadApplications(currentPage, query); }, [loadApplications, currentPage]);

  return (
    <div className="space-y-6">
      <PageHeader title="Service Applications" description="Review pending service executor applications for your shop" />
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { setCurrentPage(1); loadApplications(1, query); } }}
            placeholder="Search by name, email, phone..." className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
        </div>
        <button onClick={() => { setCurrentPage(1); loadApplications(1, query); }} className="px-4 py-2.5 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-colors font-medium">Search</button>
        <button onClick={() => { setCurrentPage(1); loadApplications(1, query); }} className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"><RefreshCw className="w-4 h-4 text-gray-600" /></button>
      </div>
      {!loading && <p className="text-sm text-gray-500">Showing {applications.length} of {total} application{total !== 1 ? 's' : ''}</p>}
      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      ) : applications.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <Clock className="w-12 h-12 text-gray-300 mb-4" />
          <h3 className="font-semibold text-gray-700 mb-2">No pending applications</h3>
          <p className="text-sm text-gray-500">There are no pending service executor applications for your shop.</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {applications.map((app) => <ApplicationCard key={app.applicationId} application={app} />)}
        </div>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"><ChevronLeft className="w-4 h-4" /></button>
          <span className="text-sm text-gray-600 px-2">Page {currentPage} of {pages}</span>
          <button onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))} disabled={currentPage === pages} className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"><ChevronRight className="w-4 h-4" /></button>
        </div>
      )}
    </div>
  );
};

export default ServiceApplicationsPage;

