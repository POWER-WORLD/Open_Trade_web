'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { LockKeyhole, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest, isAbortError } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
import BaseModal from '@/components/common/BaseModal';

export const SecurityPage: React.FC = () => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [shopStatus, setShopStatus] = useState<'active' | 'inactive'>('active');
  const [statusLoading, setStatusLoading] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    previousPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const loadShopStatus = async (signal?: AbortSignal, notify = false) => {
    if (!token) return;
    setStatusLoading(true);
    try {
      const response = await apiRequest('/api/shop/me', {
        method: 'GET',
        token,
        signal
      });
      if (signal?.aborted) return;
      setShopStatus(response?.shop?.status === 'inactive' ? 'inactive' : 'active');
      if (notify) {
        toast({ title: 'Refreshed', description: 'Security data refreshed successfully.' });
      }
    } catch (error: any) {
      if (isAbortError(error) || signal?.aborted) return;
      if (notify) {
        toast({ title: 'Refresh failed', description: error.message, variant: 'destructive' });
      }
    } finally {
      if (!signal?.aborted) {
        setStatusLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    loadShopStatus(controller.signal, false);
    return () => controller.abort();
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

  const handleChangePassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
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
      toast({
        title: 'Account status updated',
        description: `Shop is now ${targetStatus === 'inactive' ? 'deactivated' : 'active'}.`
      });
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
        <PageHeader
          title="Security"
          subtitle="Manage your account password and store availability status."
          variant="simple"
          onRefresh={() => loadShopStatus(undefined, true)}
          isRefreshing={statusLoading}
        />

        <div className="space-y-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <section aria-labelledby="security-auth-heading" className="rounded-2xl border border-border bg-muted/30 p-5">
            <h2 id="security-auth-heading" className="text-base font-semibold text-foreground">
              Password & Authentication
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Update your seller account password regularly to protect your store credentials.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                type="button"
                onClick={() => setPasswordModalOpen(true)}
                className="gap-2 rounded-xl"
              >
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                Change Password
              </Button>
            </div>
          </section>

          <section aria-labelledby="security-sessions-heading" className="rounded-2xl border border-border bg-muted/30 p-5">
            <h2 id="security-sessions-heading" className="text-base font-semibold text-foreground">
              Session & Login Activity
            </h2>
            <div className="mt-3 flex items-start gap-3 rounded-xl border border-border bg-background p-4 text-sm text-muted-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="font-medium text-foreground">Session telemetry is managed by your auth token</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Changing your password or signing out from the navigation menu ends your active session. Multi-device session logs are not enabled for this workspace.
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="security-controls-heading" className="rounded-2xl border border-destructive/30 bg-destructive/5 p-5 space-y-3">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="security-controls-heading" className="text-base font-semibold text-destructive">
                  Store Visibility Controls
                </h2>
                <p className="text-xs text-muted-foreground">
                  Current shop status:{' '}
                  <span className="font-semibold text-foreground capitalize">{shopStatus}</span>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 pt-1">
              <Button
                type="button"
                variant={isShopActive ? 'destructive' : 'default'}
                onClick={handleToggleAccountStatus}
                disabled={statusLoading}
                className="rounded-xl"
              >
                {statusLoading
                  ? 'Updating...'
                  : isShopActive
                    ? 'Deactivate Storefront'
                    : 'Activate Storefront'}
              </Button>
            </div>
          </section>
        </div>
      </div>

      <BaseModal
        isOpen={passwordModalOpen}
        onClose={closePasswordModal}
        title="Change Password"
        description="Use a strong password and keep it private."
        icon={LockKeyhole}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={closePasswordModal}
              disabled={passwordSubmitting}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => handleChangePassword()}
              disabled={passwordSubmitting}
              className="rounded-xl"
            >
              {passwordSubmitting ? 'Updating...' : 'Update Password'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <FormInput
            label="Previous Password"
            type="password"
            value={passwordForm.previousPassword}
            onChange={setPasswordField('previousPassword')}
            disabled={passwordSubmitting}
            required
          />
          <FormInput
            label="New Password"
            type="password"
            value={passwordForm.newPassword}
            onChange={setPasswordField('newPassword')}
            disabled={passwordSubmitting}
            required
          />
          <FormInput
            label="Confirm Password"
            type="password"
            value={passwordForm.confirmPassword}
            onChange={setPasswordField('confirmPassword')}
            disabled={passwordSubmitting}
            required
          />
        </form>
      </BaseModal>
    </>
  );
};

export default SecurityPage;
