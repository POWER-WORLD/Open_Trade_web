'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { Calendar as CalendarIcon, Clock, Lock, Unlock, ShieldAlert, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CalendarSelect } from '@/components/ui/calendar-select';
import PageHeader from '@/components/common/PageHeader';
import { getShopSettings } from '@/services/calendarService';

interface BlockedSlot {
  id: string;
  date: string;
  slot: string; // e.g. "09:00 AM - 10:00 AM"
  reason?: string;
}

const PRESET_SLOTS = [
  '09:00 AM - 10:00 AM',
  '10:00 AM - 11:00 AM',
  '11:00 AM - 12:00 PM',
  '12:00 PM - 01:00 PM',
  '01:00 PM - 02:00 PM',
  '02:00 PM - 03:00 PM',
  '03:00 PM - 04:00 PM',
  '04:00 PM - 05:00 PM',
  '05:00 PM - 06:00 PM'
];

const AvailabilityCalendar: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [blockedSlots, setBlockedSlots] = useState<BlockedSlot[]>([]);
  const [reason, setReason] = useState('');
  const [activeSlotSelection, setActiveSlotSelection] = useState<string>('');

  // Load blocked slots from local storage for persistence
  useEffect(() => {
    const saved = localStorage.getItem('seller_blocked_slots');
    if (saved) {
      try {
        setBlockedSlots(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse blocked slots', e);
      }
    }
  }, []);

  const saveBlockedSlots = (newSlots: BlockedSlot[]) => {
    setBlockedSlots(newSlots);
    localStorage.setItem('seller_blocked_slots', JSON.stringify(newSlots));
  };

  const handleBlockSlot = (slot: string) => {
    // Check if already blocked
    const exists = blockedSlots.some(
      (b) => b.date === selectedDate && b.slot === slot
    );

    if (exists) {
      // Unblock it
      const updated = blockedSlots.filter(
        (b) => !(b.date === selectedDate && b.slot === slot)
      );
      saveBlockedSlots(updated);
      toast.success(`Slot ${slot} is now available`);
    } else {
      // Block it
      const newBlock: BlockedSlot = {
        id: Math.random().toString(36).substring(2, 9),
        date: selectedDate,
        slot,
        reason: reason.trim() || 'Scheduled Break / Personal time'
      };
      saveBlockedSlots([...blockedSlots, newBlock]);
      setReason('');
      toast.success(`Slot ${slot} has been blocked`);
    }
  };

  const handleRemoveBlock = (id: string) => {
    const updated = blockedSlots.filter((b) => b.id !== id);
    saveBlockedSlots(updated);
    toast.success('Block removed successfully');
  };

  const currentDayBlocked = blockedSlots.filter((b) => b.date === selectedDate);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Set Availability"
        subtitle="Manage and block out specific calendar time slots to prevent bookings during breaks, meetings, or personal hours."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/seller/calendar/view" className="inline-flex items-center gap-1.5">
              <CalendarIcon className="h-4 w-4" aria-hidden="true" />
              Calendar View
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Slot Grid Selector */}
        <Card className="lg:col-span-2 shadow-sm border-slate-100 overflow-hidden">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-blue-600" />
              Daily Slot Manager
            </h3>

            {/* Date Input */}
            <CalendarSelect
              mode="date"
              size="sm"
              align="right"
              ariaLabel="Select availability date"
              value={selectedDate}
              onChange={(nextDate) => setSelectedDate(nextDate)}
              className="w-full sm:w-44"
            />
          </div>
          <CardContent className="p-6 space-y-6">
            <div className="bg-slate-50/50 border border-slate-100 rounded-2xl p-4 flex gap-3 text-sm text-slate-600">
              <ShieldAlert className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <p>
                Click any slot below to toggle its status for{' '}
                <span className="font-bold text-slate-800">{selectedDate}</span>. Blocked slots will show as busy, preventing client bookings.
              </p>
            </div>

            {/* Block Reason Form (Optional) */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Block Out Reason (Optional)
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Doctor's appointment, lunch break, offline meeting"
                className="w-full rounded-xl border border-slate-200 p-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Slots Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {PRESET_SLOTS.map((slot) => {
                const isBlocked = currentDayBlocked.some((b) => b.slot === slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleBlockSlot(slot)}
                    className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                      isBlocked
                        ? 'border-red-200 bg-red-50/30 hover:bg-red-50/50'
                        : 'border-green-200 bg-green-50/20 hover:bg-green-50/40'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <span className="font-semibold text-slate-900 text-xs block">{slot}</span>
                      <span
                        className={`text-[10px] font-bold ${
                          isBlocked ? 'text-red-600' : 'text-green-600'
                        }`}
                      >
                        {isBlocked ? 'Blocked (Busy)' : 'Available'}
                      </span>
                    </div>

                    <span
                      className={`h-7 w-7 rounded-lg flex items-center justify-center border ${
                        isBlocked
                          ? 'bg-red-100 border-red-200 text-red-600'
                          : 'bg-green-100 border-green-200 text-green-600'
                      }`}
                    >
                      {isBlocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Blocked Slots Summary */}
        <Card className="shadow-sm border-slate-100 overflow-hidden h-fit">
          <div className="bg-slate-50/50 border-b border-slate-100 px-6 py-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Lock className="h-4.5 w-4.5 text-blue-600" />
              Blocked Slots Directory
            </h3>
          </div>
          <CardContent className="p-6">
            {blockedSlots.length === 0 ? (
              <div className="text-center py-12 text-slate-400 space-y-2">
                <Unlock className="h-8 w-8 mx-auto text-slate-200" />
                <p className="text-xs">No active blocked dates. You are completely open for bookings according to operating hours!</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                {blockedSlots.map((block) => (
                  <div
                    key={block.id}
                    className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl gap-2 transition-all hover:bg-slate-100/50"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <span className="font-bold text-slate-800 text-xs block">{block.date}</span>
                      <span className="font-semibold text-slate-600 text-[11px] block">{block.slot}</span>
                      <span className="text-[10px] text-slate-400 italic block truncate">
                        {block.reason}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveBlock(block.id)}
                      className="h-8 w-8 rounded-lg flex items-center justify-center border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:border-red-200 transition-all shrink-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AvailabilityCalendar;
