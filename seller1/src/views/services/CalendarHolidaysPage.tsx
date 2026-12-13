'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { Palmtree, AlertTriangle, CheckCircle, Power, ShieldAlert, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { getShopSettings, updateShopSettings, OperatingHours } from '@/services/calendarService';

const CalendarHolidaysPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [holidayMode, setHolidayMode] = useState(false);
  const [currentHours, setCurrentHours] = useState<OperatingHours>({});

  const loadSettings = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await getShopSettings({ token });
      const hours = response?.shop?.operating_hours || {};
      setCurrentHours(hours);
      // The holiday_mode can be returned at the top level or within operating_hours
      setHolidayMode(response?.shop?.holiday_mode ?? hours?.holidayMode ?? false);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load holiday settings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [token]);

  const handleToggleHolidayMode = async () => {
    if (!token) return;
    setSaving(true);
    try {
      const newStatus = !holidayMode;
      const updatedHours: OperatingHours = {
        ...currentHours,
        holidayMode: newStatus
      };

      await updateShopSettings({
        token,
        payload: {
          operating_hours: updatedHours,
          holiday_mode: newStatus
        }
      });

      setHolidayMode(newStatus);
      toast.success(
        newStatus
          ? 'Holiday Mode enabled. Your shop is now offline.'
          : 'Holiday Mode disabled. Your shop is now active!'
      );
    } catch (error: any) {
      toast.error(error?.message || 'Failed to toggle holiday mode');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Holiday Mode"
        subtitle="Temporarily take your services offline for vacations, public holidays, or scheduled breaks."
        onRefresh={loadSettings}
        isRefreshing={loading}
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/calendar/hours">Working Hours</Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {loading ? (
          <div className="lg:col-span-3 flex h-[250px] items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/50 shadow-inner">
            <div className="flex flex-col items-center gap-2">
              <LoadingSpinner className="h-8 w-8 text-blue-600" />
              <span className="text-xs text-slate-500 font-medium animate-pulse">Loading holiday settings...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Main Toggle Control */}
            <Card className="lg:col-span-2 shadow-sm border-slate-100 overflow-hidden">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Power className="h-4.5 w-4.5 text-blue-600" />
              Vacation Activation Status
            </h3>
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">Holiday & Vacation Mode</span>
                  {holidayMode ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      <AlertTriangle className="h-3 w-3" /> Enabled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">
                      <CheckCircle className="h-3 w-3" /> Active & Online
                    </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 max-w-md">
                  Enable this to block booking inquiries, hide your shop from categories listings, and signal that you are currently away.
                </p>
              </div>

              <div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleToggleHolidayMode}
                  className={`relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 ${
                    holidayMode ? 'bg-amber-500' : 'bg-slate-200'
                  } ${saving ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      holidayMode ? 'translate-x-7' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Warning Message if Active */}
            {holidayMode && (
              <div className="flex gap-3 p-4 rounded-xl bg-amber-50/50 border border-amber-100 text-amber-800 text-sm">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold mb-1">Holiday mode is currently active!</h4>
                  <p className="text-amber-700">
                    Buyers cannot place new orders or book appointments for your services. Existing orders and bookings should still be managed, or communicated with clients.
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Informational Panel */}
        <Card className="shadow-sm border-slate-100 overflow-hidden">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-blue-600" />
              What to Expect
            </h3>
          </div>
          <CardContent className="p-6 space-y-4">
            <div className="space-y-3 text-sm">
              <div className="p-3 bg-slate-50 rounded-lg">
                <span className="font-medium text-slate-900 block mb-0.5">Booking Requests</span>
                <span className="text-slate-500 text-xs">
                  All service calendar slots will show as unavailable. Buyers will see a notice that your shop is temporarily resting.
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <span className="font-medium text-slate-900 block mb-0.5">Catalog Listing Visibility</span>
                <span className="text-slate-500 text-xs">
                  Your search result ranking will be preserved, but you will be filtered out of active searches until you return.
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg">
                <span className="font-medium text-slate-900 block mb-0.5">Instant Resumption</span>
                <span className="text-slate-500 text-xs">
                  Turning Holiday Mode off immediately restores your business hours, listings, and opens booking slots.
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default CalendarHolidaysPage;
