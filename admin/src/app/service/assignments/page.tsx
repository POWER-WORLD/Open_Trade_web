/**
 * Service Assignments Management Page
 * Manually assign service requests to executors
 */

'use client';

import { useState } from 'react';
import { Plus, Wrench, User, Package } from 'lucide-react';

export default function ServiceAssignmentsPage() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    requestId: '',
    employeeId: '',
    serviceLocation: '',
    serviceSummary: '',
    customerName: '',
    customerPhone: '',
    isPaid: false,
    serviceFee: '',
  });

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const response = await fetch('/api/admin/service/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          serviceFee: formData.isPaid ? parseFloat(formData.serviceFee) : undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        alert('Service assigned successfully');
        setFormData({
          requestId: '',
          employeeId: '',
          serviceLocation: '',
          serviceSummary: '',
          customerName: '',
          customerPhone: '',
          isPaid: false,
          serviceFee: '',
        });
        setShowForm(false);
      } else {
        alert('Failed to assign service');
      }
    } catch (error) {
      console.error('Assignment error:', error);
      alert('Error assigning service');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Service Assignments</h1>
          <p className="mt-1 text-xs sm:text-sm text-zinc-500">Manually assign service requests to executors</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center justify-center gap-1.5 px-4 py-2 bg-zinc-900 hover:bg-black text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'New Assignment'}
        </button>
      </div>

      {/* Assignment Form */}
      {showForm && (
        <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
          <h2 className="text-base sm:text-lg font-bold text-zinc-900 mb-5">Create New Service Assignment</h2>
          
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Request ID *
                </label>
                <input
                  type="text"
                  required
                  value={formData.requestId}
                  onChange={(e) => setFormData({ ...formData, requestId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
                  placeholder="e.g., REQ-2026-001234"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Employee ID *
                </label>
                <input
                  type="text"
                  required
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
                  placeholder="e.g., SVC-2026-0001"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
                  placeholder="Customer name"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Customer Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
                  placeholder="Phone number"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Service Location *
                </label>
                <textarea
                  required
                  value={formData.serviceLocation}
                  onChange={(e) => setFormData({ ...formData, serviceLocation: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm resize-none"
                  rows={2}
                  placeholder="Full service location address"
                ></textarea>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                  Service Summary *
                </label>
                <textarea
                  required
                  value={formData.serviceSummary}
                  onChange={(e) => setFormData({ ...formData, serviceSummary: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm resize-none"
                  rows={2}
                  placeholder="Describe the service work required"
                ></textarea>
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPaid}
                    onChange={(e) => setFormData({ ...formData, isPaid: e.target.checked })}
                    className="w-4 h-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                  />
                  <span className="text-zinc-800 text-xs sm:text-sm font-medium">This is a paid service assignment</span>
                </label>
              </div>

              {formData.isPaid && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-1.5">
                    Service Fee (₹) *
                  </label>
                  <input
                    type="number"
                    required={formData.isPaid}
                    value={formData.serviceFee}
                    onChange={(e) => setFormData({ ...formData, serviceFee: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
                    placeholder="Service fee amount"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-3 border-t border-zinc-100">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-4 py-2 bg-zinc-900 hover:bg-black disabled:opacity-50 text-white rounded-lg text-xs sm:text-sm font-semibold transition-colors shadow-sm cursor-pointer"
              >
                {submitting ? 'Assigning...' : 'Assign Service'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 px-4 py-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Info Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <Package className="w-5 h-5 text-zinc-900" />
            <h3 className="font-bold text-zinc-900 text-sm sm:text-base">Service Assignment</h3>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Link a service request to an available service executor. Executor will receive assignment notification immediately.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <Wrench className="w-5 h-5 text-zinc-900" />
            <h3 className="font-bold text-zinc-900 text-sm sm:text-base">Skill Matching</h3>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Assign services based on executor skills, availability, and proximity to service location for optimal results.
          </p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center gap-2.5 mb-2">
            <User className="w-5 h-5 text-zinc-900" />
            <h3 className="font-bold text-zinc-900 text-sm sm:text-base">Performance Tracking</h3>
          </div>
          <p className="text-xs text-zinc-500 leading-relaxed">
            Monitor assignment metrics and executor performance to make data-driven assignment decisions.
          </p>
        </div>
      </div>

      {/* Recent Assignments */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 shadow-sm">
        <h3 className="text-base font-bold text-zinc-900 mb-4">Recent Service Assignments</h3>
        <div className="text-center py-10 text-zinc-400 text-xs sm:text-sm">
          <p>No recent assignments yet</p>
        </div>
      </div>
    </div>
  );
}
