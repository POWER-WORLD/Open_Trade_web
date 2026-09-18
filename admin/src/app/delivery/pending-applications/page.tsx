/**
 * Pending Applications Listing Page
 * Admin dashboard for reviewing pending delivery agent applications
 */

'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Truck, CheckCircle, XCircle, Clock } from 'lucide-react';
import Link from 'next/link';

interface PendingApplication {
  delivery_id?: string;
  applicationId: string;
  delivery_full_name?: string;
  fullName: string;
  delivery_phone_number?: string;
  phone: string;
  delivery_email?: string;
  email: string;
  city: string;
  state: string;
  delivery_vehicle_type?: string;
  vehicleType: string;
  previousDeliveryExperience: string;
  submittedAt: string;
  delivery_status?: string;
  status: string;
  draft?: {
    delivery_vehicle_type?: string;
    vehicleType?: string;
    previousDeliveryExperience?: string;
    experience?: string;
  };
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
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [filterVehicle, setFilterVehicle] = useState('');

  const itemsPerPage = 20;

  const getVehicleType = (app: PendingApplication) =>
    app.delivery_vehicle_type || app.vehicleType || app.draft?.delivery_vehicle_type || app.draft?.vehicleType || '';

  const getExperience = (app: PendingApplication) =>
    app.previousDeliveryExperience || app.draft?.previousDeliveryExperience || app.draft?.experience || '';

  useEffect(() => {
    fetchApplications();
  }, [currentPage, filterCity, filterVehicle]);

  const fetchApplications = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: itemsPerPage.toString(),
        ...(filterCity && { city: filterCity }),
        ...(filterVehicle && { delivery_vehicle_type: filterVehicle }),
      });

      const response = await fetch(`/api/admin/delivery/applications/pending?${params}`);
      const data = await response.json();

      if (data.success) {
        setApplications(data.data.applications);
        setTotalCount(data.data.total);
      }
    } catch (error) {
      console.error('Failed to fetch applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredApplications = applications.filter(app => {
    const fullName = app.delivery_full_name || app.fullName || '';
    const phone = app.delivery_phone_number || app.phone || '';
    const email = app.delivery_email || app.email || '';
    const query = searchQuery.toLowerCase();
    return fullName.toLowerCase().includes(query) || phone.includes(searchQuery) || email.toLowerCase().includes(query);
  });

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
        <p className="text-slate-400">Review and manage delivery agent applications</p>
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
            value={filterVehicle}
            onChange={(e) => {
              setFilterVehicle(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-4 py-2.5 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
          >
            <option value="">All Vehicles</option>
            <option value="motorcycle">Motorcycle</option>
            <option value="bicycle">Bicycle</option>
            <option value="car">Car</option>
            <option value="van">Van</option>
            <option value="truck">Truck</option>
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
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Vehicle</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Experience</th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-300 uppercase tracking-wider">Applied</th>
                    <th className="px-1 py-3 text-right text-xs font-semibold text-slate-300 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredApplications.map((app) => (
                    <tr key={app.delivery_id || app.applicationId} className="border-b border-slate-700/30 hover:bg-slate-800/20 transition-colors">
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-semibold text-slate-100">{app.delivery_full_name || app.fullName}</p>
                          <p className="text-xs text-slate-400 mt-1">{app.delivery_id || app.applicationId}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm space-y-1">
                          <p className="text-slate-300">{app.delivery_phone_number || app.phone}</p>
                          <p className="text-slate-400 text-xs">{app.delivery_email || app.email}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-slate-300">
                          <MapPin className="w-4 h-4 text-slate-500" />
                          <span>{app.city}, {app.state}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Truck className="w-4 h-4 text-blue-400" />
                          <span className="capitalize text-slate-300">{getVehicleType(app)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-300">{getExperience(app)}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-xs text-slate-400">
                          {new Date(app.submittedAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-1 py-4 flex justify-end">
                        <Link
                          href={`/delivery/pending-applications/${app.delivery_id || app.applicationId}`}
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
                  key={app.delivery_id || app.applicationId}
                  className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-4 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-slate-100">{app.delivery_full_name || app.fullName}</h3>
                      <p className="text-xs text-slate-400 mt-1">{app.delivery_id || app.applicationId}</p>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusBadgeStyles.pending}`}>
                      Pending
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-slate-400">Phone</p>
                      <p className="text-slate-200 font-medium">{app.delivery_phone_number || app.phone}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Email</p>
                      <p className="text-slate-200 font-medium text-xs truncate">{app.delivery_email || app.email}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Location</p>
                      <p className="text-slate-200 font-medium">{app.city}, {app.state}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Vehicle</p>
                      <p className="text-slate-200 font-medium capitalize">{getVehicleType(app)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400">Experience</p>
                      <p className="text-slate-200 font-medium">{getExperience(app)}</p>
                    </div>
                  </div>

                  <Link
                    href={`/delivery/pending-applications/${app.delivery_id || app.applicationId}`}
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
      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-8">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>
          <div className="flex gap-1">
            {Array.from({ length: Math.ceil(totalCount / itemsPerPage) }, (_, i) => i + 1)
              .slice(Math.max(0, currentPage - 3), Math.min(Math.ceil(totalCount / itemsPerPage), currentPage + 2))
              .map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                    currentPage === page
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage), p + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-4 py-2 bg-slate-800/50 hover:bg-slate-800 text-slate-100 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
