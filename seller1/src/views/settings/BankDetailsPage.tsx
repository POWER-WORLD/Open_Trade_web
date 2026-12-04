'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { CreditCard, Landmark, Plus, RefreshCw, Trash2, Wallet, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest, isAbortError } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { PageHeader } from '@/components/common/PageHeader';
import ConfirmationModal from '@/components/common/ConfirmationModal';
import ErrorState from '@/components/common/ErrorState';
import { FinancialSubNav } from '@/components/payments/FinancialSubNav';

const createEmptyBankAccount = () => ({
  accountHolderName: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  branchName: '',
  accountType: ''
});

const sanitizeOptionalString = (value: string) => {
  const nextValue = (value || '').trim();
  return nextValue ? nextValue : undefined;
};

interface PaymentDetailsManagerProps {
  variant?: 'settings' | 'payments';
}

export const PaymentDetailsManager: React.FC<PaymentDetailsManagerProps> = ({ variant = 'settings' }) => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [formData, setFormData] = useState<any>({
    bankAccounts: [createEmptyBankAccount()],
    upiIdHolderName: '',
    upiId: '',
    upiQrCodeImage: '',
    paypalAccountHolderName: '',
    paypalId: ''
  });

  const loadPaymentDetails = async (signal?: AbortSignal, notify = false) => {
    if (!token) return;
    setLoading(true);
    setLoadError(null);
    try {
      const response = await apiRequest('/api/profile/payment-details', {
        method: 'GET',
        token,
        signal
      });
      if (signal?.aborted) return;

      const data = response.paymentDetails || response.paymentMethodDetails || {};
      const incomingAccounts = Array.isArray(data.bankAccounts) ? data.bankAccounts.slice(0, 2) : [];

      setFormData({
        bankAccounts: incomingAccounts.length > 0 ? incomingAccounts : [createEmptyBankAccount()],
        upiIdHolderName: data.upi?.idHolderName || '',
        upiId: data.upi?.upiId || '',
        upiQrCodeImage: data.upi?.qrCodeImage || '',
        paypalAccountHolderName: data.paypal?.accountHolderName || '',
        paypalId: data.paypal?.paypalId || ''
      });

      if (notify) {
        toast({ title: 'Refreshed', description: 'Payment details refreshed successfully.' });
      }
    } catch (error: any) {
      if (isAbortError(error) || signal?.aborted) return;
      setLoadError(error.message || 'Failed to load payment details.');
      toast({ title: 'Load Failed', description: error.message, variant: 'destructive' });
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    loadPaymentDetails(controller.signal, false);
    return () => controller.abort();
  }, [token]);

  const setBankField = (index: number, field: string) => (event: { target: { value: string | string[] } }) => {
    const value = Array.isArray(event.target.value) ? event.target.value[0] || '' : event.target.value;
    setFormData((prev: any) => ({
      ...prev,
      bankAccounts: prev.bankAccounts.map((account: any, accountIndex: number) =>
        accountIndex === index ? { ...account, [field]: value } : account
      )
    }));
  };

  const addSecondBankAccount = () => {
    setFormData((prev: any) => {
      if (prev.bankAccounts.length >= 2) return prev;
      return { ...prev, bankAccounts: [...prev.bankAccounts, createEmptyBankAccount()] };
    });
  };

  const removeSecondBankAccount = () => {
    setFormData((prev: any) => ({
      ...prev,
      bankAccounts: prev.bankAccounts.slice(0, 1)
    }));
  };

  const setField = (field: string) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev: any) => ({ ...prev, [field]: event.target.value }));
  };

  const clearQrCodeImage = () => {
    setFormData((prev: any) => ({ ...prev, upiQrCodeImage: '' }));
  };

  const handleConfirmReset = async () => {
    if (!token) return;
    setSaving(true);
    try {
      await apiRequest('/api/profile/payment-details', {
        method: 'DELETE',
        token
      });

      setFormData({
        bankAccounts: [createEmptyBankAccount()],
        upiIdHolderName: '',
        upiId: '',
        upiQrCodeImage: '',
        paypalAccountHolderName: '',
        paypalId: ''
      });
      setConfirmResetOpen(false);
      toast({ title: 'Cleared', description: 'All payment details have been removed.' });
    } catch (error: any) {
      toast({ title: 'Clear Failed', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const buildPayload = () => {
    const bankAccounts = formData.bankAccounts
      .map((account: any) => ({
        accountHolderName: (account.accountHolderName || '').trim(),
        bankName: (account.bankName || '').trim(),
        accountNumber: (account.accountNumber || '').trim(),
        ifscCode: (account.ifscCode || '').trim(),
        branchName: (account.branchName || '').trim(),
        accountType: account.accountType || ''
      }))
      .filter((account: any) => account.accountHolderName || account.bankName || account.accountNumber || account.ifscCode || account.branchName || account.accountType);

    return {
      bankAccounts,
      upi: {
        idHolderName: sanitizeOptionalString(formData.upiIdHolderName),
        upiId: sanitizeOptionalString(formData.upiId),
        qrCodeImage: sanitizeOptionalString(formData.upiQrCodeImage)
      },
      paypal: {
        accountHolderName: sanitizeOptionalString(formData.paypalAccountHolderName),
        paypalId: sanitizeOptionalString(formData.paypalId)
      }
    };
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) return;

    const payload = buildPayload();

    if (payload.bankAccounts.length === 0) {
      toast({ title: 'Missing bank account', description: 'At least Bank 1 details are required.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    try {
      const response = await apiRequest('/api/profile/payment-details', {
        method: 'PUT',
        token,
        body: payload
      });

      const saved = response.paymentDetails || response.paymentMethodDetails || {};
      setFormData({
        bankAccounts:
          Array.isArray(saved.bankAccounts) && saved.bankAccounts.length > 0
            ? saved.bankAccounts.slice(0, 2)
            : [createEmptyBankAccount()],
        upiIdHolderName: saved.upi?.idHolderName || '',
        upiId: saved.upi?.upiId || '',
        upiQrCodeImage: saved.upi?.qrCodeImage || '',
        paypalAccountHolderName: saved.paypal?.accountHolderName || '',
        paypalId: saved.paypal?.paypalId || ''
      });

      toast({ title: 'Saved', description: 'Bank and payment details updated successfully.' });
    } catch (error: any) {
      toast({ title: 'Save Failed', description: error.message, variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  const isPaymentsVariant = variant === 'payments';

  return (
    <>
      <Helmet>
        <title>{isPaymentsVariant ? 'Payment Settings' : 'Bank Details'} - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title={isPaymentsVariant ? 'Payment Settings' : 'Bank Details'}
          subtitle="Configure your bank accounts, UPI, and PayPal credentials for settlement payouts."
          variant={isPaymentsVariant ? 'gradient' : 'simple'}
          onRefresh={() => loadPaymentDetails(undefined, true)}
          isRefreshing={loading || saving}
        />

        {isPaymentsVariant && <FinancialSubNav />}

        {loadError && (
          <ErrorState
            message={loadError}
            onRetry={() => loadPaymentDetails(undefined, false)}
            retrying={loading}
            compact
          />
        )}

        <form onSubmit={handleSave} className="space-y-6 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-muted/30 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                  <Landmark className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">Bank 1 Details</h2>
                  <p className="text-xs text-muted-foreground">Primary payout account, required for settlement.</p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormInput label="Account Holder Name" value={formData.bankAccounts[0]?.accountHolderName || ''} onChange={setBankField(0, 'accountHolderName')} disabled={loading || saving} />
                <FormInput label="Bank Name" value={formData.bankAccounts[0]?.bankName || ''} onChange={setBankField(0, 'bankName')} disabled={loading || saving} />
                <FormInput label="Account Number" value={formData.bankAccounts[0]?.accountNumber || ''} onChange={setBankField(0, 'accountNumber')} disabled={loading || saving} />
                <FormInput label="IFSC Code" value={formData.bankAccounts[0]?.ifscCode || ''} onChange={setBankField(0, 'ifscCode')} disabled={loading || saving} />
                <FormInput label="Branch Name" value={formData.bankAccounts[0]?.branchName || ''} onChange={setBankField(0, 'branchName')} disabled={loading || saving} />
                <FormSelect
                  label="Account Type"
                  value={formData.bankAccounts[0]?.accountType || ''}
                  onChange={setBankField(0, 'accountType')}
                  disabled={loading || saving}
                  options={[
                    { value: 'savings', label: 'Savings Account' },
                    { value: 'current', label: 'Current Account' },
                    { value: 'businessSavings', label: 'Business Savings' },
                    { value: 'businessCurrent', label: 'Business Current' }
                  ]}
                />
              </div>
            </div>

            {formData.bankAccounts.length > 1 ? (
              <div className="rounded-2xl border border-border bg-muted/30 p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                    <CreditCard className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-foreground">Bank 2 Details</h2>
                    <p className="text-xs text-muted-foreground">Optional backup account for failover payouts.</p>
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <FormInput label="Account Holder Name" value={formData.bankAccounts[1]?.accountHolderName || ''} onChange={setBankField(1, 'accountHolderName')} disabled={loading || saving} />
                  <FormInput label="Bank Name" value={formData.bankAccounts[1]?.bankName || ''} onChange={setBankField(1, 'bankName')} disabled={loading || saving} />
                  <FormInput label="Account Number" value={formData.bankAccounts[1]?.accountNumber || ''} onChange={setBankField(1, 'accountNumber')} disabled={loading || saving} />
                  <FormInput label="IFSC Code" value={formData.bankAccounts[1]?.ifscCode || ''} onChange={setBankField(1, 'ifscCode')} disabled={loading || saving} />
                  <FormInput label="Branch Name" value={formData.bankAccounts[1]?.branchName || ''} onChange={setBankField(1, 'branchName')} disabled={loading || saving} />
                  <FormSelect
                    label="Account Type"
                    value={formData.bankAccounts[1]?.accountType || ''}
                    onChange={setBankField(1, 'accountType')}
                    disabled={loading || saving}
                    options={[
                      { value: 'savings', label: 'Savings Account' },
                      { value: 'current', label: 'Current Account' },
                      { value: 'businessSavings', label: 'Business Savings' },
                      { value: 'businessCurrent', label: 'Business Current' }
                    ]}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-3 rounded-2xl border border-dashed border-border bg-muted/10 p-6 text-center">
                <Plus className="h-7 w-7 text-muted-foreground" aria-hidden="true" />
                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-foreground">Secondary Bank Account</h2>
                  <p className="max-w-xs text-xs text-muted-foreground">
                    Add an optional backup bank account for settlement payouts.
                  </p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addSecondBankAccount} disabled={loading || saving} className="rounded-xl">
                  Add Second Bank Account
                </Button>
              </div>
            )}
          </div>

          {formData.bankAccounts.length > 1 && (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={removeSecondBankAccount}
                disabled={loading || saving}
                className="gap-2 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Remove Second Bank Account
              </Button>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-muted/30 p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-violet-500/10 p-3 text-violet-600">
                  <Wallet className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">UPI Details</h2>
                  <p className="text-xs text-muted-foreground">Fast digital payment credentials and QR upload.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormInput label="UPI Holder Name" value={formData.upiIdHolderName} onChange={setField('upiIdHolderName')} disabled={loading || saving} />
                <FormInput label="UPI ID" value={formData.upiId} onChange={setField('upiId')} disabled={loading || saving} />
              </div>
              <FileUploadField
                label="UPI QR Code"
                value={formData.upiQrCodeImage}
                previewUrl={formData.upiQrCodeImage || undefined}
                uploadFolder="openedtrade/sellers/payment"
                buttonLabel="Upload QR Code"
                onChange={(val) => {
                  const url = typeof val === 'string' ? val : (Array.isArray(val) ? val[0] : '');
                  setFormData((prev: any) => ({ ...prev, upiQrCodeImage: url }));
                }}
                onRemove={clearQrCodeImage}
                disabled={loading || saving}
              />
            </div>

            <div className="rounded-2xl border border-border bg-muted/30 p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-foreground">PayPal Details</h2>
                  <p className="text-xs text-muted-foreground">Optional global payout route for supported markets.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FormInput label="PayPal Holder Name" value={formData.paypalAccountHolderName} onChange={setField('paypalAccountHolderName')} disabled={loading || saving} />
                <FormInput label="PayPal Email / ID" value={formData.paypalId} onChange={setField('paypalId')} disabled={loading || saving} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-border pt-4">
            <Button type="submit" disabled={loading || saving} className="gap-2 rounded-xl px-5">
              {saving ? 'Saving...' : 'Save Payment Details'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmResetOpen(true)}
              disabled={loading || saving}
              className="gap-2 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Clearing...' : 'Reset Payment Details'}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmationModal
        isOpen={confirmResetOpen}
        onClose={() => !saving && setConfirmResetOpen(false)}
        onConfirm={handleConfirmReset}
        title="Clear Payment Details"
        message="Clear all saved bank account, UPI, and PayPal details? This action cannot be undone."
        confirmText="Clear Details"
        variant="destructive"
        submitting={saving}
      />
    </>
  );
};

export const BankDetailsPage: React.FC = () => <PaymentDetailsManager variant="settings" />;

export default BankDetailsPage;
