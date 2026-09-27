/**
 * Pending Applications Listing Page
 * Admin dashboard for reviewing pending delivery agent applications
 */

'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, MapPin, Truck, Clock } from 'lucide-react';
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900">Pending Applications</h1>
        <p className="mt-1 text-xs sm:text-sm text-zinc-500">Review and manage delivery agent applications</p>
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
              placeholder="Search name, email, phone..."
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
            value={filterVehicle}
            onChange={(e) => {
              setFilterVehicle(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full px-3 py-2 bg-white border border-zinc-200 rounded-lg text-xs sm:text-sm text-zinc-900 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 shadow-sm"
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
            className="w-full px-4 py-2 bg-zinc-900 hover:bg-black text-white text-xs sm:text-sm rounded-lg font-medium transition-colors shadow-sm cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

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
                      <th className="px-6 py-3.5">Vehicle</th>
                      <th className="px-6 py-3.5">Experience</th>
                      <th className="px-6 py-3.5">Applied</th>
                      <th className="px-6 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-200">
                    {filteredApplications.map((app) => (
                      <tr key={app.delivery_id || app.applicationId} className="hover:bg-zinc-50/80 transition-colors">
                        <td className="px-6 py-4">
                          <div>
                            <p className="font-semibold text-zinc-900">{app.delivery_full_name || app.fullName}</p>
                            <p className="text-xs text-zinc-400 mt-0.5">{app.delivery_id || app.applicationId}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-xs sm:text-sm space-y-0.5">
                            <p className="text-zinc-800">{app.delivery_phone_number || app.phone}</p>
                            <p className="text-zinc-500 text-xs">{app.delivery_email || app.email}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-zinc-700">
                            <MapPin className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            <span>{app.city}, {app.state}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5 text-zinc-700">
                            <Truck className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                            <span className="capitalize">{getVehicleType(app)}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-zinc-700">{getExperience(app) || 'None'}</span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-zinc-500 whitespace-nowrap">
                            {new Date(app.submittedAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={`/delivery/pending-applications/${app.delivery_id || app.applicationId}`}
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
                  key={app.delivery_id || app.applicationId}
                  className="bg-white border border-zinc-200 rounded-xl p-4 space-y-3 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-zinc-900 text-sm">{app.delivery_full_name || app.fullName}</h3>
                      <p className="text-xs text-zinc-400 mt-0.5">{app.delivery_id || app.applicationId}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded border border-zinc-200 bg-zinc-100 text-[10px] font-semibold uppercase tracking-wider text-zinc-800">
                      Pending
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-zinc-400">Phone</p>
                      <p className="text-zinc-800 font-medium">{app.delivery_phone_number || app.phone}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400">Email</p>
                      <p className="text-zinc-800 font-medium truncate">{app.delivery_email || app.email}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400">Location</p>
                      <p className="text-zinc-800 font-medium">{app.city}, {app.state}</p>
                    </div>
                    <div>
                      <p className="text-zinc-400">Vehicle</p>
                      <p className="text-zinc-800 font-medium capitalize">{getVehicleType(app)}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-zinc-400">Experience</p>
                      <p className="text-zinc-800 font-medium">{getExperience(app) || 'None'}</p>
                    </div>
                  </div>

                  <Link
                    href={`/delivery/pending-applications/${app.delivery_id || app.applicationId}`}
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
      {!loading && Math.ceil(totalCount / itemsPerPage) > 1 && (
        <div className="flex justify-center items-center gap-2 mt-6">
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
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
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    currentPage === page
                      ? 'bg-zinc-900 text-white font-semibold'
                      : 'bg-white border border-zinc-200 text-zinc-700 hover:bg-zinc-100'
                  }`}
                >
                  {page}
                </button>
              ))}
          </div>
          <button
            onClick={() => setCurrentPage(p => Math.min(Math.ceil(totalCount / itemsPerPage), p + 1))}
            disabled={currentPage === Math.ceil(totalCount / itemsPerPage)}
            className="px-3 py-1.5 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs sm:text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
