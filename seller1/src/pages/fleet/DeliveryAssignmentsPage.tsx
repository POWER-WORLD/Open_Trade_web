import React, { useEffect, useState, useCallback } from 'react';
import { Package, RefreshCw, ChevronLeft, ChevronRight, MapPin, User, Calendar } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchDeliveryAssignments, DeliveryAssignment } from '@/services/workforceService';

const ASSIGNMENT_STATUS_STYLES: Record<string, string> = {
  assigned: 'bg-blue-100 text-blue-700',
  in_transit: 'bg-indigo-100 text-indigo-700',
  delivered: 'bg-emerald-100 text-emerald-700',
  failed: 'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-600',
};

function AssignmentRow({ assignment }: { assignment: DeliveryAssignment }) {
  const status = (assignment.status || 'assigned').toLowerCase().replace(/ /g, '_');
  const statusClass = ASSIGNMENT_STATUS_STYLES[status] || ASSIGNMENT_STATUS_STYLES.assigned;

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{assignment.assignmentId}</h3>
            {assignment.orderId && <p className="text-xs text-gray-500">Order: {assignment.orderId}</p>}
          </div>
        </div>
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass}`}>
          {status.replace(/_/g, ' ')}
        </span>
      </div>
      <div className="space-y-1.5 text-sm text-gray-600">
        {assignment.employeeId && (
          <div className="flex items-center gap-2"><User className="w-3.5 h-3.5 text-gray-400" /><span>Agent: {assignment.employeeId}</span></div>
        )}
        {assignment.customerName && <p>Customer: {assignment.customerName}</p>}
        {assignment.deliveryAddress && (
          <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-gray-400" /><span className="truncate">{assignment.deliveryAddress}</span></div>
        )}
        {assignment.assignedAt && (
          <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5 text-gray-400" /><span>{new Date(assignment.assignedAt).toLocaleDateString()}</span></div>
        )}
      </div>
      {assignment.isCOD && (
        <div className="mt-3 pt-3 border-t border-gray-100">
          <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">COD: ₹{assignment.codAmount ?? 0}</span>
        </div>
      )}
    </div>
  );
}

const DeliveryAssignmentsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [assignments, setAssignments] = useState<DeliveryAssignment[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const loadAssignments = useCallback(async (page: number, status: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetchDeliveryAssignments({ token, page, limit: 12, status: status || undefined });
      const data = response?.data as any;
      setAssignments(data?.assignments || []);
      setTotal(data?.total || 0);
      setPages(data?.pages || 1);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load assignments');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadAssignments(currentPage, statusFilter); }, [loadAssignments, currentPage, statusFilter]);

  return (
    <div className="space-y-6">
      <PageHeader title="Delivery Assignments" description="Track all delivery assignments for your shop" />
      <div className="flex gap-3">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option value="">All Statuses</option>
          <option value="assigned">Assigned</option>
          <option value="in_transit">In Transit</option>
          <option value="delivered">Delivered</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <button onClick={() => loadAssignments(currentPage, statusFilter)} className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"><RefreshCw className="w-4 h-4 text-gray-600" /></button>
      </div>
      {!loading && <p className="text-sm text-gray-500">Showing {assignments.length} of {total} assignment{total !== 1 ? 's' : ''}</p>}
      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      ) : assignments.length === 0 ? (
        <Card><CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="w-12 h-12 text-gray-300 mb-4" />
          <h3 className="font-semibold text-gray-700 mb-2">No assignments found</h3>
          <p className="text-sm text-gray-500">No delivery assignments have been created for your shop yet.</p>
        </CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignments.map((a) => <AssignmentRow key={a.assignmentId} assignment={a} />)}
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

export default DeliveryAssignmentsPage;

