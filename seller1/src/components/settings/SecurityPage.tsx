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

      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Security Settings</h1>

        <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
          <p className="text-sm text-gray-500">Maps to: seller_security, seller_login_logs, seller_sessions</p>

          <div className="border border-gray-200 rounded-lg p-4 space-y-3">
            <h2 className="text-base font-semibold text-gray-900">Authentication</h2>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setPasswordModalOpen(true)} className="rounded-lg border px-3 py-2 text-sm">
                Change Password
              </button>
              <button type="button" className="rounded-lg border px-3 py-2 text-sm">
                Enable / Disable Two-Factor Authentication
              </button>
              <button type="button" className="rounded-lg border px-3 py-2 text-sm">
                Generate Backup Codes
              </button>
            </div>
          </div>

          <div className="border border-gray-200 rounded-lg p-4 space-y-4">
            <h2 className="text-base font-semibold text-gray-900">Login Activity</h2>

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Active Sessions</h3>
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

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Recent Login History</h3>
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

            <button type="button" className="rounded-lg border px-3 py-2 text-sm">
              Logout All Devices
            </button>
          </div>

          <div className="border border-red-200 rounded-lg p-4 space-y-3 bg-red-50/40">
            <h2 className="text-base font-semibold text-red-700">Account Controls</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleToggleAccountStatus}
                disabled={statusLoading}
                className={isShopActive ? 'bg-red-600 hover:bg-red-700 text-white rounded-lg px-3 py-2 text-sm' : 'bg-green-600 hover:bg-green-700 text-white rounded-lg px-3 py-2 text-sm'}
              >
                {statusLoading ? 'Updating...' : isShopActive ? 'Deactivate Account' : 'Activate Account'}
              </button>
              <button type="button" className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-700">
                Request Account Deletion
              </button>
            </div>
          </div>
        </div>
      </div>

      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Change Password</h3>

            <FormInput label="Previous Password" type="password" value={passwordForm.previousPassword} onChange={setPasswordField('previousPassword')} disabled={passwordSubmitting} />
            <FormInput label="New Password" type="password" value={passwordForm.newPassword} onChange={setPasswordField('newPassword')} disabled={passwordSubmitting} />
            <FormInput label="Confirm Password" type="password" value={passwordForm.confirmPassword} onChange={setPasswordField('confirmPassword')} disabled={passwordSubmitting} />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={closePasswordModal} disabled={passwordSubmitting} className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50">
                Cancel
              </button>
              <button type="button" onClick={handleChangePassword} disabled={passwordSubmitting} className="rounded-lg bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50">
                {passwordSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
