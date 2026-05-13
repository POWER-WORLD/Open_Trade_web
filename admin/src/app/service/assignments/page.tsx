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
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-slate-100">Service Assignments</h1>
          <p className="text-slate-400">Manually assign services to executors</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
        >
          <Plus className="w-5 h-5" />
          New Assignment
        </button>
      </div>

      {showForm && (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
          <h2 className="text-lg font-semibold text-slate-100 mb-6">Create New Assignment</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Request ID *</label>
                <input
                  type="text"
                  required
                  value={formData.requestId}
                  onChange={(e) => setFormData({ ...formData, requestId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="e.g., SRV-REQ-2026-001234"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Executor ID *</label>
                <input
                  type="text"
                  required
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="e.g., SRV-2026-0001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="Customer name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Customer Phone *</label>
                <input
                  type="tel"
                  required
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  placeholder="Phone number"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-2">Service Location *</label>
                <textarea
                  required
                  value={formData.serviceLocation}
                  onChange={(e) => setFormData({ ...formData, serviceLocation: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
                  rows={2}
                  placeholder="Full service location"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-2">Service Summary *</label>
                <textarea
                  required
                  value={formData.serviceSummary}
                  onChange={(e) => setFormData({ ...formData, serviceSummary: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 resize-none"
                  rows={3}
                  placeholder="Describe the service request"
                />
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isPaid}
                    onChange={(e) => setFormData({ ...formData, isPaid: e.target.checked })}
                    className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-indigo-600 cursor-pointer"
                  />
                  <span className="text-slate-300 font-medium">This service is prepaid</span>
                </label>
              </div>

              {formData.isPaid && (
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Service Fee (₹) *</label>
                  <input
                    type="number"
                    required={formData.isPaid}
                    value={formData.serviceFee}
                    onChange={(e) => setFormData({ ...formData, serviceFee: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    placeholder="Fee amount"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-600">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg font-medium transition-colors"
              >
                {submitting ? 'Assigning...' : 'Assign Service'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 px-6 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <Package className="w-6 h-6 text-blue-400" />
            <h3 className="font-semibold text-blue-200">Request Assignment</h3>
          </div>
          <p className="text-sm text-blue-300">Link a service request to an available executor. They will receive a new job notification.</p>
        </div>

        <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <Wrench className="w-6 h-6 text-purple-400" />
            <h3 className="font-semibold text-purple-200">Workload Control</h3>
          </div>
          <p className="text-sm text-purple-300">Balance assignments by location, service category, and current executor workload.</p>
        </div>

        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-3">
            <User className="w-6 h-6 text-green-400" />
            <h3 className="font-semibold text-green-200">Quality Tracking</h3>
          </div>
          <p className="text-sm text-green-300">Review completion metrics and customer feedback before assigning new work.</p>
        </div>
      </div>

      <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-6">
        <h3 className="text-lg font-semibold text-slate-100 mb-4">Recent Assignments</h3>
        <div className="text-center py-12 text-slate-400">
          <p>No recent assignments yet</p>
          <p className="mt-2 text-sm">Create your first service assignment using the form above</p>
        </div>
      </div>
    </div>
  );
}
