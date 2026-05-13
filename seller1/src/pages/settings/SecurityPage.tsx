'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { FormInput } from '@/components/ui/form-input';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { Fingerprint, LockKeyhole, ShieldCheck, LogOut, RefreshCw } from 'lucide-react';

export const SecurityPage: React.FC = () => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [shopStatus, setShopStatus] = useState('active');
  const [statusLoading, setStatusLoading] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    previousPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const recentLogins = [
    { device: 'Chrome on Windows', location: 'Mumbai, India', time: '2026-02-14 10:22 AM', status: 'Success' },
    { device: 'Mobile App (Android)', location: 'Mumbai, India', time: '2026-02-13 08:45 PM', status: 'Success' }
  ];

  const sessions = [
    { session: 'Current Session', device: 'Chrome on Windows', lastActive: 'Now' },
    { session: 'Session 2', device: 'Android App', lastActive: '2 hours ago' }
  ];

  useEffect(() => {
    if (!token) return;

    const loadShopStatus = async () => {
      try {
        const response = await apiRequest('/api/shop/me', {
          method: 'GET',
          token
        });

        setShopStatus(response?.shop?.status === 'inactive' ? 'inactive' : 'active');
      } catch {
        setShopStatus('active');
      }
    };

    loadShopStatus();
  }, [token]);

  const isShopActive = useMemo(() => shopStatus !== 'inactive', [shopStatus]);

  const setPasswordField = (field: keyof typeof passwordForm) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const closePasswordModal = () => {
    if (passwordSubmitting) return;
    setPasswordModalOpen(false);
    setPasswordForm({ previousPassword: '', newPassword: '', confirmPassword: '' });
  };

  const handleChangePassword = async () => {
    if (!token) return;

    if (!passwordForm.previousPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast({ title: 'Missing fields', description: 'Please fill all password fields.', variant: 'destructive' });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({ title: 'Password mismatch', description: 'New password and confirm password must match.', variant: 'destructive' });
      return;
    }

    try {
      setPasswordSubmitting(true);
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        token,
        body: {
          previousPassword: passwordForm.previousPassword,
          newPassword: passwordForm.newPassword,
          confirmPassword: passwordForm.confirmPassword
        }
      });

      toast({ title: 'Password updated', description: 'Your password has been changed successfully.' });
      closePasswordModal();
    } catch (error: any) {
      toast({ title: 'Password update failed', description: error.message, variant: 'destructive' });
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const handleToggleAccountStatus = async () => {
    if (!token || statusLoading) return;

    const targetStatus = isShopActive ? 'inactive' : 'active';

    try {
      setStatusLoading(true);
      const response = await apiRequest('/api/shop/me/status', {
        method: 'PATCH',
        token,
        body: { status: targetStatus }
      });

      setShopStatus(response?.shop?.status === 'inactive' ? 'inactive' : 'active');
      toast({ title: 'Account status updated', description: `Shop is now ${targetStatus === 'inactive' ? 'deactivated' : 'active'}.` });
    } catch (error: any) {
      toast({ title: 'Status update failed', description: error.message, variant: 'destructive' });
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Security - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        {/* Header */}
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                Account security
              </div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl text-slate-900">Security</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
                Manage your account security, sessions, and privacy settings from one place.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                try {
                  setStatusLoading(true);
                  const response = await apiRequest('/api/shop/me', {
                    method: 'GET',
                    token
                  });
                  setShopStatus(response?.shop?.status === 'inactive' ? 'inactive' : 'active');
                  toast({ title: 'Refreshed', description: 'Security data refreshed successfully.' });
                } catch (error: any) {
                  toast({ title: 'Refresh failed', description: error.message, variant: 'destructive' });
                  setShopStatus('active');
                } finally {
                  setStatusLoading(false);
                }
              }}
              disabled={statusLoading}
              className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white hover:bg-blue-600 shadow-md"
            >
              <RefreshCw className={`w-4 h-4 ${statusLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm sm:p-8">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">Authentication</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button type="button" onClick={() => setPasswordModalOpen(true)} className="gap-2 rounded-xl bg-slate-900 px-4 text-white shadow-sm hover:bg-slate-800">
                <LockKeyhole className="h-4 w-4" />
                Change Password
              </Button>
              <Button type="button" variant="outline" className="gap-2 rounded-xl">
                <Fingerprint className="h-4 w-4" />
                Enable / Disable Two-Factor Authentication
              </Button>
              <Button type="button" variant="outline" className="gap-2 rounded-xl">
                <ShieldCheck className="h-4 w-4" />
                Generate Backup Codes
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Login Activity</h2>

            <div>
              <h3 className="mb-2 text-sm font-medium text-slate-700">Active Sessions</h3>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Session</TableHead>
                      <TableHead>Device</TableHead>
                      <TableHead>Last Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessions.map((session, index) => (
                      <TableRow key={`${session.device}-${index}`}>
                        <TableCell>{session.session}</TableCell>
                        <TableCell>{session.device}</TableCell>
                        <TableCell>{session.lastActive}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-medium text-slate-700">Recent Login History</h3>
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Device</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Time</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentLogins.map((log, index) => (
                      <TableRow key={`${log.time}-${index}`}>
                        <TableCell>{log.device}</TableCell>
                        <TableCell>{log.location}</TableCell>
                        <TableCell>{log.time}</TableCell>
                        <TableCell>{log.status}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" className="gap-2 rounded-xl">
                <LogOut className="h-4 w-4" />
                Logout All Devices
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 space-y-3 shadow-sm">
            <h2 className="text-base font-semibold text-rose-700">Account Controls</h2>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleToggleAccountStatus}
                disabled={statusLoading}
                className={isShopActive ? 'rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-50' : 'rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-50'}
              >
                {statusLoading ? 'Updating...' : isShopActive ? 'Deactivate Account' : 'Activate Account'}
              </button>
              <button type="button" className="rounded-xl border border-rose-300 px-4 py-2 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-100">
                Request Account Deletion
              </button>
            </div>
          </div>
        </div>
      </div>

      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(15,23,42,0.2)]">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-slate-900 p-3 text-white">
                <LockKeyhole className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Change Password</h3>
                <p className="text-sm text-slate-500">Use a strong password and keep it private.</p>
              </div>
            </div>

            <FormInput label="Previous Password" type="password" value={passwordForm.previousPassword} onChange={setPasswordField('previousPassword')} disabled={passwordSubmitting} />
            <FormInput label="New Password" type="password" value={passwordForm.newPassword} onChange={setPasswordField('newPassword')} disabled={passwordSubmitting} />
            <FormInput label="Confirm Password" type="password" value={passwordForm.confirmPassword} onChange={setPasswordField('confirmPassword')} disabled={passwordSubmitting} />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={closePasswordModal} disabled={passwordSubmitting} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-50">
                Cancel
              </button>
              <button type="button" onClick={handleChangePassword} disabled={passwordSubmitting} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-50">
                {passwordSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SecurityPage;
