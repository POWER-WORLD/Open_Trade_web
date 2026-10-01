import React, { useEffect, useState, useCallback } from 'react';
import {
  Clock,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Wrench,
  MapPin,
  Mail,
  Phone,
  Plus,
  X,
  FileText,
  Briefcase,
  Award,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import {
  fetchServiceApplications,
  submitServiceApplication,
  ServiceApplication,
} from '@/services/workforceService';

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  under_review: 'bg-blue-50 text-blue-700 border border-blue-200',
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
};

// ─── Application Card ─────────────────────────────────────────────────────────

function ApplicationCard({
  application,
  onSelect,
}: {
  application: ServiceApplication;
  onSelect: (app: ServiceApplication) => void;
}) {
  const status = (application.status || application.delivery_status || 'pending').toLowerCase();
  const statusClass = STATUS_STYLES[status] || STATUS_STYLES.pending;
  const fullName = application.fullName || application.delivery_full_name || 'Applicant';
  const email = application.email || application.delivery_email || '—';
  const phone = application.phone || application.delivery_phone_number || '—';

  return (
    <div
      onClick={() => onSelect(application)}
      className="group bg-white border border-slate-200/80 rounded-2xl shadow-sm hover:shadow-lg hover:border-teal-300 transition-all duration-200 p-5 cursor-pointer relative overflow-hidden flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center flex-shrink-0 text-white shadow-sm group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 text-sm group-hover:text-teal-600 transition-colors">
                {fullName}
              </h3>
              <p className="text-xs text-slate-400 font-mono">{application.applicationId}</p>
            </div>
          </div>
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${statusClass}`}>
            {status.replace(/_/g, ' ')}
          </span>
        </div>

        <div className="space-y-2 text-xs text-slate-600 mt-3">
          <div className="flex items-center gap-2">
            <Mail className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{email}</span>
          </div>
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span>{[application.city, application.state].filter(Boolean).join(', ') || '—'}</span>
          </div>
          {application.experienceYears !== undefined && application.experienceYears > 0 && (
            <div className="flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span>{application.experienceYears} Years Experience</span>
            </div>
          )}
        </div>

        {application.serviceCategories && application.serviceCategories.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {application.serviceCategories.slice(0, 3).map((cat, i) => (
              <span key={i} className="text-[11px] bg-teal-50 text-teal-700 px-2 py-0.5 rounded-lg border border-teal-100 font-medium">
                {cat}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <span>Submitted</span>
        <span className="font-medium text-slate-600">
          {application.submittedAt ? new Date(application.submittedAt).toLocaleDateString() : 'Recent'}
        </span>
      </div>
    </div>
  );
}

// ─── Application Detail Modal ─────────────────────────────────────────────────

function ApplicationDetailModal({
  application,
  onClose,
}: {
  application: ServiceApplication | null;
  onClose: () => void;
}) {
  if (!application) return null;

  const fullName = application.fullName || application.delivery_full_name || 'Applicant';
  const email = application.email || application.delivery_email || '—';
  const phone = application.phone || application.delivery_phone_number || '—';
  const status = (application.status || application.delivery_status || 'pending').toLowerCase();
  const draft = (application.draft as Record<string, any>) || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-100 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-inner">
              <Wrench className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold">{fullName}</h2>
                <span className="bg-white/20 text-white text-xs px-2.5 py-0.5 rounded-full capitalize">
                  {status.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-teal-100 text-sm font-mono mt-0.5">{application.applicationId}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-sm">
          {/* Contact Details */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Contact & Address</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="w-4 h-4 text-teal-600 flex-shrink-0" />
                <span>{email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{phone}</span>
              </div>
              <div className="flex items-start gap-2.5 text-slate-700">
                <MapPin className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                <span>
                  {[application.address || draft.address, application.city, application.state, application.country || 'India', application.pincode || draft.pincode]
                    .filter(Boolean)
                    .join(', ')}
                </span>
              </div>
            </div>
          </div>

          {/* Professional Details */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Professional Profile</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 grid grid-cols-2 gap-3">
              <div>
                <span className="text-xs text-slate-500">Experience</span>
                <p className="font-semibold text-slate-800 mt-0.5">{application.experienceYears || draft.yearsOfExperience || 0} Years</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Availability</span>
                <p className="font-semibold text-slate-800 capitalize mt-0.5">{application.availability || draft.availability || 'Full-time'}</p>
              </div>
              {draft.emergencyContact && (
                <div>
                  <span className="text-xs text-slate-500">Emergency Contact</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{draft.emergencyContact}</p>
                </div>
              )}
              {draft.previousCompanyDetails && (
                <div>
                  <span className="text-xs text-slate-500">Prior Experience</span>
                  <p className="font-semibold text-slate-800 mt-0.5">{draft.previousCompanyDetails}</p>
                </div>
              )}
            </div>
          </div>

          {/* Categories & Skills */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Expertise & Skills</h3>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 space-y-2.5">
              {draft.skills && (
                <div>
                  <span className="text-xs text-slate-500">Skills</span>
                  <p className="text-slate-800 mt-0.5 font-medium">{draft.skills}</p>
                </div>
              )}
              {draft.certifications && (
                <div>
                  <span className="text-xs text-slate-500">Certifications</span>
                  <p className="text-slate-800 mt-0.5">{draft.certifications}</p>
                </div>
              )}
              {application.serviceCategories && application.serviceCategories.length > 0 && (
                <div>
                  <span className="text-xs text-slate-500">Categories</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {application.serviceCategories.map((c, i) => (
                      <span key={i} className="px-2.5 py-0.5 bg-teal-100 text-teal-800 rounded-full text-xs font-medium">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {draft.portfolioNote && (
                <div>
                  <span className="text-xs text-slate-500">Portfolio Notes</span>
                  <p className="text-slate-800 mt-0.5 italic">{draft.portfolioNote}</p>
                </div>
              )}
            </div>
          </div>

          {/* Submission Info */}
          <div className="text-xs text-slate-400 flex items-center justify-between pt-2 border-t border-slate-100">
            <span>Submitted: {application.submittedAt ? new Date(application.submittedAt).toLocaleString() : 'Recent'}</span>
            <span className="font-mono">OpenTrade Ops Verified</span>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── New Service Application Modal ────────────────────────────────────────────

interface NewServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function NewServiceModal({ isOpen, onClose, onSuccess }: NewServiceModalProps) {
  const { token } = useAuth() as any;
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    country: 'India',
    pincode: '',
    emergencyContact: '',
    availability: 'full_time',
    skills: 'Appliance Servicing, Diagnostics, Repair',
    yearsOfExperience: '3',
    certifications: 'Professional Skill Certification',
    serviceCategories: 'Appliance Service, Electrical Repair',
    preferredWorkingZones: 'North & East City Zones',
    previousCompanyDetails: 'Self-employed Technician (3 years)',
    portfolioNote: 'Verified service technician with 500+ job completions',
  });

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    if (!formData.fullName || !formData.phone || !formData.email || !formData.city) {
      toast.error('Please complete all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitServiceApplication(
        {
          ...formData,
          uploads: [],
        },
        token
      );

      if (response?.success !== false) {
        toast.success('Service executor application submitted successfully!');
        onSuccess();
        onClose();
      } else {
        toast.error((response as any)?.message || 'Failed to submit application');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-100 overflow-hidden">
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 p-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Wrench className="w-5 h-5" />
            <h2 className="text-base font-bold">Register Service Executor Candidate</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-full bg-white/20 hover:bg-white/30 text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-slate-700 font-medium mb-1">Full Name *</label>
              <input
                type="text"
                name="fullName"
                required
                value={formData.fullName}
                onChange={handleChange}
                placeholder="e.g. Ramesh Iyer"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Phone Number *</label>
              <input
                type="tel"
                name="phone"
                required
                value={formData.phone}
                onChange={handleChange}
                placeholder="10-digit phone"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Email Address *</label>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="name@service.com"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-slate-700 font-medium mb-1">Street Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Street address"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">City *</label>
              <input
                type="text"
                name="city"
                required
                value={formData.city}
                onChange={handleChange}
                placeholder="e.g. Bengaluru"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">State</label>
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="e.g. Karnataka"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Years of Experience</label>
              <input
                type="number"
                name="yearsOfExperience"
                value={formData.yearsOfExperience}
                onChange={handleChange}
                placeholder="3"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-medium mb-1">Availability</label>
              <select
                name="availability"
                value={formData.availability}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="full_time">Full Time</option>
                <option value="part_time">Part Time</option>
                <option value="weekend">Weekends Only</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-slate-700 font-medium mb-1">Service Categories</label>
              <input
                type="text"
                name="serviceCategories"
                value={formData.serviceCategories}
                onChange={handleChange}
                placeholder="e.g. Electrical Repair, Appliance Service, Plumbing"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-slate-700 font-medium mb-1">Skills & Certifications</label>
              <input
                type="text"
                name="skills"
                value={formData.skills}
                onChange={handleChange}
                placeholder="e.g. HVAC, Circuit board diagnostics, Solar install"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const ServiceApplicationsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [applications, setApplications] = useState<ServiceApplication[]>([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedApplication, setSelectedApplication] = useState<ServiceApplication | null>(null);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  const loadApplications = useCallback(
    async (page: number, q: string) => {
      if (!token) return;
      setLoading(true);
      try {
        const response = await fetchServiceApplications({
          token,
          page,
          limit: 12,
          q: q || undefined,
        });
        const data = response?.data as any;
        setApplications(data?.applications || []);
        setTotal(data?.total || 0);
        setPages(data?.pages || 1);
      } catch (error: any) {
        toast.error(error?.message || 'Failed to load applications');
      } finally {
        setLoading(false);
      }
    },
    [token]
  );

  useEffect(() => {
    loadApplications(currentPage, query);
  }, [loadApplications, currentPage]);

  const handleRefresh = () => {
    setCurrentPage(1);
    loadApplications(1, query);
    toast.success('Applications refreshed');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Service Applications"
        description="Review incoming service executor candidate profiles submitted through the operations network"
        actions={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              Onboard Candidate
            </button>
            <a
              href="/seller/workforce/executors"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-all"
            >
              <Wrench className="w-3.5 h-3.5" />
              Active Workforce
            </a>
          </div>
        }
      />

      {/* Filter and Search Bar */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setCurrentPage(1);
                loadApplications(1, query);
              }
            }}
            placeholder="Search by candidate name, email, phone, city..."
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white shadow-sm"
          />
        </div>
        <button
          onClick={() => {
            setCurrentPage(1);
            loadApplications(1, query);
          }}
          className="px-4 py-2.5 bg-teal-600 text-white text-sm rounded-xl hover:bg-teal-700 transition-colors font-semibold shadow-sm"
        >
          Search
        </button>
        <button
          onClick={handleRefresh}
          className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors bg-white shadow-sm"
          title="Refresh applications"
        >
          <RefreshCw className="w-4 h-4 text-slate-600" />
        </button>
      </div>

      {/* Counter */}
      {!loading && (
        <p className="text-xs text-slate-500">
          Showing <span className="font-semibold text-slate-700">{applications.length}</span> of{' '}
          <span className="font-semibold text-slate-700">{total}</span> application{total !== 1 ? 's' : ''}
        </p>
      )}

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner />
        </div>
      ) : applications.length === 0 ? (
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-500 flex items-center justify-center mb-4">
              <Clock className="w-8 h-8" />
            </div>
            <h3 className="font-semibold text-slate-800 text-base mb-1">No pending applications</h3>
            <p className="text-xs text-slate-500 max-w-sm mb-4">
              {query
                ? 'No service applications match your search query.'
                : 'There are currently no pending service executor applications for your shop.'}
            </p>
            <button
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Onboard Candidate
            </button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {applications.map((app) => (
            <ApplicationCard
              key={app.applicationId}
              application={app}
              onSelect={setSelectedApplication}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4 text-slate-600" />
          </button>
          <span className="text-xs font-medium text-slate-600 px-3">
            Page {currentPage} of {pages}
          </span>
          <button
            onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
            disabled={currentPage === pages}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>
        </div>
      )}

      {/* Modals */}
      <ApplicationDetailModal
        application={selectedApplication}
        onClose={() => setSelectedApplication(null)}
      />
      <NewServiceModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSuccess={() => loadApplications(1, query)}
      />
    </div>
  );
};

export default ServiceApplicationsPage;
