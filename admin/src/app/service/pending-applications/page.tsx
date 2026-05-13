'use client';

import { useEffect, useState } from 'react';
import { ServiceApplicationCard } from '../../../components/service/ServiceApplicationCard';

interface Application {
  _id: string;
  applicationId: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  serviceCategories: string[];
  experienceYears: number;
  submittedAt: string;
  status: string;
}

export default function PendingApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    fetchApplications();
  }, [query, page]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: query, page: String(page), limit: String(limit) });
      const res = await fetch(`/api/admin/service-applications?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setApplications(json.data.applications || []);
        setTotal(json.data.total || 0);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Pending Service Applications</h1>
        <p className="text-slate-400">Review incoming service executor applications</p>
      </div>

      <div className="flex gap-4 items-center">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, phone, email, application ID"
          className="flex-1 px-4 py-2.5 rounded-lg bg-slate-800/50 border border-slate-700/50 text-slate-200 focus:outline-none"
        />
        <select className="px-3 py-2 rounded-lg bg-slate-800/50 border border-slate-700/50 text-slate-200">
          <option value="">All Service Categories</option>
        </select>
      </div>

      <div>
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No pending applications found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {applications.map((app) => (
              <ServiceApplicationCard
                key={app._id}
                applicationId={app.applicationId}
                fullName={app.fullName}
                phone={app.phone}
                email={app.email}
                city={app.city}
                state={app.state}
                serviceCategories={app.serviceCategories}
                experienceYears={app.experienceYears}
                submittedAt={app.submittedAt}
                status={app.status}
              />
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <div className="text-slate-400">Page {page} of {totalPages}</div>
        <div className="flex gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-4 py-2 rounded-lg bg-slate-700 text-slate-200">Prev</button>
          <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-4 py-2 rounded-lg bg-indigo-600 text-white">Next</button>
        </div>
      </div>
    </div>
  );
}
