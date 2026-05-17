/**
 * Pending Applications Listing Page
 * Admin dashboard for reviewing pending service executor applications
 */

'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, Wrench, CheckCircle, XCircle, Clock } from 'lucide-react';
import Link from 'next/link';

interface PendingApplication {
  _id: string;
  applicationId: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  serviceCategories: string[];
  yearsOfExperience: number;
  submittedAt: string;
  status: string;
}

interface ApplicationsData {
  applications: PendingApplication[];
  total: number;
  page: number;
  pages: number;
}

export default function PendingApplicationsPage() {
  const [applications, setApplications] = useState<PendingApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  const itemsPerPage = 20;

  useEffect(() => {
    fetchApplications();
  }, [currentPage, filterCity, filterCategory]);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(filterCity && { city: filterCity }),
        ...(filterCategory && { category: filterCategory }),
      });

      const response = await fetch(`/api/admin/service-applications?${params}`);
      const data = await response.json();

      if (data.success) {
        setApplications(data.data.applications);
        setTotalCount(data.data.total);
      } else {
        setError(data.message || 'Failed to load applications');
      }
    } catch (error) {
      console.error('Failed to fetch applications:', error);
      setError('Unable to reach the API. Check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const filteredApplications = applications.filter(app =>
    app.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    app.phone.includes(searchQuery) ||
    app.email.toLowerCase().includes(searchQuery)
  );

  const statusBadgeStyles = {
    pending: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    approved: 'bg-green-500/20 text-green-300 border-green-500/30',
    rejected: 'bg-red-500/20 text-red-300 border-red-500/30',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-100">Pending Applications</h1>
        <p className="text-slate-400">Review and manage service executor applications</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Total Applications</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{totalCount}</p>
            </div>
            <Clock className="w-10 h-10 text-yellow-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Under Review</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{totalCount}</p>
            </div>
            <Clock className="w-10 h-10 text-blue-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Page</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{currentPage}</p>
            </div>
            <Filter className="w-10 h-10 text-indigo-500/30" />
          </div>
        </div>
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm font-medium">Items/Page</p>
              <p className="text-2xl font-bold text-slate-100 mt-1">{itemsPerPage}</p>
            </div>
            <Filter className="w-10 h-10 text-purple-500/30" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-1">
          <input
            type="text"
            placeholder="Search by name, email, phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          />
        </div>
        <div>
          <select
            value={filterCity}
            onChange={(e) => {
              setFilterCity(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Cities</option>
            <option value="Mumbai">Mumbai</option>
            <option value="Delhi">Delhi</option>
            <option value="Bangalore">Bangalore</option>
            <option value="Chennai">Chennai</option>
          </select>
        </div>
        <div>
          <select
            value={filterCategory}
            onChange={(e) => {
              setFilterCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Categories</option>
            <option value="plumbing">Plumbing</option>
            <option value="electrical">Electrical</option>
            <option value="carpentry">Carpentry</option>
            <option value="appliance-repair">Appliance Repair</option>
            <option value="cleaning">Cleaning</option>
            <option value="beauty">Beauty</option>
            <option value="it-support">IT Support</option>
          </select>
        </div>
        <div>
          <button
            onClick={fetchApplications}
            className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="px-4 py-3 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {/* Applications Table/Grid */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="text-center py-12 bg-slate-800/30 rounded-lg border border-slate-700/50">
            <p className="text-slate-400">No applications found</p>
          </div>
        ) : (
          <>
            {/* Desktop View - Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700/50">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Applicant</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Contact</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Location</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Categories</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Experience</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Applied</th>
                    <th className="px-1 py-3 text-right text-xs font-semibold text-slate-300 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.map((app) => (
                    <tr key={app.applicationId} className="border-b border-slate-700/30 hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-slate-100">{app.fullName}</p>
                          <p className="text-xs text-slate-400 mt-1">{app.applicationId}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm space-y-1">
                          <p className="text-slate-300">{app.phone}</p>
                          <p className="text-slate-400 text-xs">{app.email}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-300">
                          <span>{app.city}, {app.state}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Wrench className="w-4 h-4 text-blue-400" />
                          <span className="text-slate-300 text-xs">
                            {app.serviceCategories.slice(0, 2).join(', ')}
                            {app.serviceCategories.length > 2 ? ` +${app.serviceCategories.length - 2}` : ''}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-300">{app.yearsOfExperience} years</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-slate-400">
                          {new Date(app.submittedAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-1 py-4 flex justify-end">
                        <Link
                          href={`/service/pending-applications/${app.applicationId}`}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm rounded-lg transition-colors"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile View - Cards */}
            <div className="md:hidden space-y-4">
              {filteredApplications.map((app) => (
                <div
                  key={app.applicationId}
                  className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-slate-100">{app.fullName}</h3>
                      <p className="text-xs text-slate-400 mt-1">{app.applicationId}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyles.pending}`}>
                      Pending
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-slate-400">Phone</p>
                      <p className="text-slate-200 font-medium">{app.phone}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Email</p>
                      <p className="text-slate-200 font-medium text-xs truncate">{app.email}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Location</p>
                      <p className="text-slate-200 font-medium">{app.city}, {app.state}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Experience</p>
                      <p className="text-slate-200 font-medium">{app.yearsOfExperience} yrs</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-slate-400 text-xs mb-1">Categories</p>
                    <div className="flex flex-wrap gap-1">
                      {app.serviceCategories.slice(0, 3).map((cat, index) => (
                        <span key={`${app.applicationId}-${index}-${cat}`} className="px-2 py-1 bg-indigo-500/20 text-indigo-300 text-xs rounded">
                          {cat}
                        </span>
                      ))}
                      {app.serviceCategories.length > 3 && (
                        <span className="px-2 py-1 bg-slate-700/50 text-slate-300 text-xs rounded">
                          +{app.serviceCategories.length - 3}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/service/pending-applications/${app.applicationId}`}
                    className="block w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-center rounded-lg font-medium transition-colors"
                  >
                    Review Application
                  </Link>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-slate-400">
          Page {currentPage} of {Math.ceil(totalCount / itemsPerPage) || 1}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-slate-200 transition-colors"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage) || 1, p + 1))}
            disabled={currentPage >= Math.ceil(totalCount / itemsPerPage)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white transition-colors"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
