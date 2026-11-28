import React, { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Clock, Calendar, Check, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { getShopSettings, updateShopSettings, OperatingHours } from '@/services/calendarService';

const WEEK_DAYS = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' }
];

const CalendarHoursPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Local operating hours state
  const [openingTime, setOpeningTime] = useState('09:00');
  const [closingTime, setClosingTime] = useState('18:00');
  const [preset, setPreset] = useState<'mon_sat' | 'mon_sun' | 'custom'>('mon_sat');
  const [selectedDays, setSelectedDays] = useState<string[]>(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']);

  const loadSettings = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await getShopSettings({ token });
      const hours = response?.shop?.operating_hours || {};
      
      if (hours.openingTime) setOpeningTime(hours.openingTime);
      if (hours.closingTime) setClosingTime(hours.closingTime);
      
      if (hours.workingDays) {
        if (hours.workingDays === 'mon_sat') {
          setPreset('mon_sat');
          setSelectedDays(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']);
        } else if (hours.workingDays === 'mon_sun') {
          setPreset('mon_sun');
          setSelectedDays(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
        } else if (hours.workingDays === 'custom') {
          setPreset('custom');
          setSelectedDays([]);
        } else if (Array.isArray(hours.workingDays)) {
          setPreset('custom');
          setSelectedDays(hours.workingDays);
        }
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load operating hours');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, [token]);

  // Sync selectedDays with preset changes
  const handlePresetChange = (selectedPreset: 'mon_sat' | 'mon_sun' | 'custom') => {
    setPreset(selectedPreset);
    if (selectedPreset === 'mon_sat') {
      setSelectedDays(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']);
    } else if (selectedPreset === 'mon_sun') {
      setSelectedDays(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']);
    }
  };

  // Toggle individual day selection
  const toggleDay = (day: string) => {
    setPreset('custom');
    if (selectedDays.includes(day)) {
      setSelectedDays(selectedDays.filter((d) => d !== day));
    } else {
      setSelectedDays([...selectedDays, day]);
    }
  };

  const handleSave = async () => {
    if (!token) return;
    if (preset === 'custom' && selectedDays.length === 0) {
      toast.error('Please select at least one working day');
      return;
    }

    setSaving(true);
    try {
      const workingDays = preset === 'custom' ? selectedDays : preset;
      const payload: OperatingHours = {
        openingTime,
        closingTime,
        workingDays
      };

      await updateShopSettings({
        token,
        payload: { operating_hours: payload }
      });

      toast.success('Operating hours updated successfully');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update operating hours');
    } finally {
      setSaving(false);
    }
  };

  const breadcrumbs = [
    { label: 'Dashboard', href: '/seller/dashboard' },
    { label: 'Calendar', href: '/seller/calendar' },
    { label: 'Working Hours' }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Working Hours"
        subtitle="Configure your service operating hours and working days. Scheduled appointments will align with these times."
        breadcrumbs={breadcrumbs}
        badgeText="Scheduler Settings"
        badgeIcon={<Clock className="h-3.5 w-3.5 text-blue-600" />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {loading ? (
          <div className="lg:col-span-3 flex h-[250px] items-center justify-center rounded-2xl border border-slate-100 bg-slate-50/50 shadow-inner">
            <div className="flex flex-col items-center gap-2">
              <LoadingSpinner className="h-8 w-8 text-blue-600" />
              <span className="text-xs text-slate-500 font-medium animate-pulse">Loading operating hours...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Weekly Schedulers */}
        <Card className="lg:col-span-2 shadow-sm border-slate-100 overflow-hidden">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Calendar className="h-4.5 w-4.5 text-blue-600" />
              Working Days Presets
            </h3>
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Presets Cards */}
              <button
                type="button"
                onClick={() => handlePresetChange('mon_sat')}
                className={`flex flex-col text-left p-4 rounded-xl border transition-all ${
                  preset === 'mon_sat'
                    ? 'border-blue-600 bg-blue-50/30 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="font-semibold text-slate-900 text-sm">Mon - Sat</span>
                  {preset === 'mon_sat' && (
                    <span className="h-4 w-4 bg-blue-600 text-white rounded-full flex items-center justify-center p-0.5">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">Six days a week, Sunday closed.</span>
              </button>

              <button
                type="button"
                onClick={() => handlePresetChange('mon_sun')}
                className={`flex flex-col text-left p-4 rounded-xl border transition-all ${
                  preset === 'mon_sun'
                    ? 'border-blue-600 bg-blue-50/30 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="font-semibold text-slate-900 text-sm">Mon - Sun</span>
                  {preset === 'mon_sun' && (
                    <span className="h-4 w-4 bg-blue-600 text-white rounded-full flex items-center justify-center p-0.5">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">Every day of the week.</span>
              </button>

              <button
                type="button"
                onClick={() => handlePresetChange('custom')}
                className={`flex flex-col text-left p-4 rounded-xl border transition-all ${
                  preset === 'custom'
                    ? 'border-blue-600 bg-blue-50/30 ring-2 ring-blue-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="font-semibold text-slate-900 text-sm">Custom Days</span>
                  {preset === 'custom' && (
                    <span className="h-4 w-4 bg-blue-600 text-white rounded-full flex items-center justify-center p-0.5">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500">Select custom working days.</span>
              </button>
            </div>

            {/* Custom Days Grid */}
            <div className="space-y-3">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Select Working Days
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                {WEEK_DAYS.map((day) => {
                  const isChecked = selectedDays.includes(day.value);
                  return (
                    <button
                      key={day.value}
                      type="button"
                      onClick={() => toggleDay(day.value)}
                      className={`py-3 px-2 rounded-lg font-medium text-xs border text-center transition-all ${
                        isChecked
                          ? 'border-blue-600 bg-blue-600 text-white font-semibold shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {day.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Start & End Times */}
        <Card className="shadow-sm border-slate-100 overflow-hidden">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-blue-600" />
              Daily Business Hours
            </h3>
          </div>
          <CardContent className="p-6 space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 block">Opening Time</label>
              <input
                type="time"
                value={openingTime}
                onChange={(e) => setOpeningTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 block">Closing Time</label>
              <input
                type="time"
                value={closingTime}
                onChange={(e) => setClosingTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <hr className="border-slate-100 my-4" />

            <div className="pt-2">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl shadow-sm hover:shadow-md transition-all"
              >
                <Save className="h-4 w-4" />
                {saving ? 'Saving Settings...' : 'Save Operations Hours'}
              </Button>
            </div>
          </CardContent>
        </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default CalendarHoursPage;
