/**
 * Pending Applications Listing Page
 * Admin dashboard for reviewing pending service executor applications
 */

'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, Wrench, Clock } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Pending Applications</h1>
        <p className="mt-1 text-xs sm:text-sm text-zinc-500">Review and manage service executor applications</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Total Applications</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <Clock className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Under Review</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{totalCount}</p>
            </div>
            <Clock className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Current Page</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{currentPage}</p>
            </div>
            <Filter className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-500 text-xs uppercase tracking-wider font-semibold">Items/Page</p>
              <p className="text-xl sm:text-2xl font-bold text-zinc-900 mt-1">{itemsPerPage}</p>
            </div>
            <Filter className="w-8 h-8 text-zinc-300" />
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
        <div className="sm:col-span-2 md:col-span-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
            />
          </div>
        </div>
        <div>
          <select
            value={filterCity}
            onChange={(e) => {
              setFilterCity(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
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
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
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
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="px-4 py-3 rounded-xl border border-zinc-300 bg-zinc-50 text-zinc-900 text-sm">
          {error}
        </div>
      )}

      {/* Applications Table/Grid */}
      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block w-8 h-8 border-2 border-zinc-200 border-t-zinc-900 rounded-full animate-spin"></div>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-xl border border-zinc-200 shadow-sm">
            <p className="text-zinc-500 text-sm">No applications found</p>
          </div>
        ) : (
          <>
            {/* Desktop View - Table */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50/75 text-[11px] sm:text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                      <th className="px-6 py-3.5">Applicant</th>
                      <th className="px-6 py-3.5">Contact</th>
                      <th className="px-6 py-3.5">Location</th>
                      <th className="px-6 py-3.5">Categories</th>
                      <th className="px-6 py-3.5">Experience</th>
                      <th className="px-6 py-3.5">Applied</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {filteredApplications.map((app) => (
                      <tr key={app.applicationId} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-semibold text-zinc-900">{app.fullName}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">{app.applicationId}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs sm:text-sm space-y-0.5">
                            <p className="text-zinc-800">{app.phone}</p>
                            <p className="text-zinc-500 text-xs">{app.email}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-zinc-700">
                          <span>{app.city}, {app.state}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-zinc-700">
                            <Wrench className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            <span className="text-xs text-zinc-700">
                              {app.serviceCategories.slice(0, 2).join(', ')}
                              {app.serviceCategories.length > 2 ? ` +${app.serviceCategories.length - 2}` : ''}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-zinc-700">{app.yearsOfExperience} years</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-zinc-500 whitespace-nowrap">
                            {new Date(app.submittedAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/service/pending-applications/${app.applicationId}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-black text-white text-xs rounded-lg font-medium transition-colors shadow-sm"
                          >
                            Review
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile View - Cards */}
            <div className="md:hidden space-y-3">
              {filteredApplications.map((app) => (
                <div
                  key={app.applicationId}
                  className="bg-white border border-zinc-200 rounded-xl p-4 space-y-3 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-zinc-900 text-sm">{app.fullName}</h3>
                      <p className="text-xs text-zinc-400 mt-0.5">{app.applicationId}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded border border-zinc-200 bg-zinc-100 text-[10px] font-semibold uppercase tracking-wider text-zinc-800">
                      Pending
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-zinc-400">Phone</p>
                      <p className="text-zinc-800 font-medium">{app.phone}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400">Email</p>
                      <p className="text-zinc-800 font-medium truncate">{app.email}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400">Location</p>
                      <p className="text-zinc-800 font-medium">{app.city}, {app.state}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400">Experience</p>
                      <p className="text-zinc-800 font-medium">{app.yearsOfExperience} yrs</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-zinc-400 text-xs mb-1">Categories</p>
                    <div className="flex flex-wrap gap-1">
                      {app.serviceCategories.slice(0, 3).map((cat, index) => (
                        <span key={`${app.applicationId}-${index}-${cat}`} className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 text-[10px] rounded">
                          {cat}
                        </span>
                      ))}
                      {app.serviceCategories.length > 3 && (
                        <span className="px-1.5 py-0.5 bg-zinc-100 border border-zinc-200 text-zinc-800 text-[10px] rounded">
                          +{app.serviceCategories.length - 3}
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/service/pending-applications/${app.applicationId}`}
                    className="block w-full py-2 bg-zinc-900 hover:bg-black text-white text-center rounded-lg text-xs font-medium transition-colors shadow-sm"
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
      <div className="flex items-center justify-between pt-2">
        <div className="text-xs text-zinc-500">
          Page {currentPage} of {Math.ceil(totalCount / itemsPerPage) || 1}
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-100 disabled:opacity-50 text-zinc-700 text-xs sm:text-sm font-medium transition-colors shadow-sm"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage) || 1, p + 1))}
            disabled={currentPage >= Math.ceil(totalCount / itemsPerPage)}
            className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-black disabled:opacity-50 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
