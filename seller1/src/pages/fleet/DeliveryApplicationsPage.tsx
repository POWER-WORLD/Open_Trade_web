import React, { useEffect, useState, useCallback } from 'react';
import { Clock, Search, RefreshCw, ChevronLeft, ChevronRight, Truck, MapPin } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchDeliveryApplications, DeliveryApplication } from '@/services/workforceService';

function ApplicationCard({ application }: { application: DeliveryApplication }) {
  const statusStyles: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-700',
    under_review: 'bg-blue-100 text-blue-700',
    approved: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-700',
  };
  const status = (application.delivery_status || 'pending').toLowerCase();
  const statusClass = statusStyles[status] || statusStyles.pending;

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-shadow p-5">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center flex-shrink-0">
            <Clock className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{application.delivery_full_name || 'Applicant'}</h3>
            <p className="text-xs text-gray-500">{application.applicationId}</p>
          </div>
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass}`}>
          {status.replace('_', ' ')}
        </span>
      </div>
      <div className="space-y-1.5 text-sm text-gray-600">
        <p>{application.delivery_email || '—'}</p>
        <p>{application.delivery_phone_number || '—'}</p>
        <div className="flex items-center gap-1">
          <MapPin className="w-3.5 h-3.5 text-gray-400" />
          <span>{[application.city, application.state].filter(Boolean).join(', ') || '—'}</span>
        </div>
        <div className="flex items-center gap-1">
          <Truck className="w-3.5 h-3.5 text-gray-400" />
          <span>{application.delivery_vehicle_type || 'Vehicle not specified'}</span>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400">
          Submitted: {application.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : '—'}
        </p>
      </div>
    </div>
  );
}

const DeliveryApplicationsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [applications, setApplications] = useState<DeliveryApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [city, setCity] = useState('');
  const [vehicleType, setVehicleType] = useState('');

  const loadApplications = useCallback(async (page: number) => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetchDeliveryApplications({ token, page, limit: 12, city: city || undefined, delivery_vehicle_type: vehicleType || undefined });
      const data = response?.data as any;
      setApplications(data?.applications || []);
      setTotal(data?.total || 0);
      setPages(data?.pages || 1);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  }, [token, city, vehicleType]);

  useEffect(() => { loadApplications(currentPage); }, [loadApplications, currentPage]);

  return (
    <div className="space-y-6">
      <PageHeader title="Delivery Applications" description="Review pending delivery agent applications for your shop" />
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text" value={city} onChange={(e) => setCity(e.target.value)}
          placeholder="Filter by city..." className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input
          type="text" value={vehicleType} onChange={(e) => setVehicleType(e.target.value)}
          placeholder="Filter by vehicle type..." className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button onClick={() => { setCurrentPage(1); loadApplications(1); }} className="px-4 py-2.5 bg-orange-600 text-white text-sm rounded-lg hover:bg-orange-700 transition-colors font-medium">Apply</button>
        <button onClick={() => { setCurrentPage(1); loadApplications(1); }} className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"><RefreshCw className="w-4 h-4 text-gray-600" /></button>
      </div>
      {!loading && <p className="text-sm text-gray-500">Showing {applications.length} of {total} application{total !== 1 ? 's' : ''}</p>}
      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      ) : applications.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <Clock className="w-12 h-12 text-gray-300 mb-4" />
          <h3 className="font-semibold text-gray-700 mb-2">No pending applications</h3>
          <p className="text-sm text-gray-500">There are no pending delivery agent applications for your shop.</p>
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

export default DeliveryApplicationsPage;

