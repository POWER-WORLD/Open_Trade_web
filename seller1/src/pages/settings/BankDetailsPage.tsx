'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
import { Button } from '@/components/ui/button';
// require UI primitives as `any` to avoid typing mismatches during migration
// @ts-ignore
const FormInput: any = require('@/components/ui/form-input').FormInput || require('@/components/ui/form-input').default;
// @ts-ignore
const FormSelect: any = require('@/components/ui/form-select').FormSelect || require('@/components/ui/form-select').default;
// @ts-ignore
const FileUploadField: any = require('@/components/ui/file-upload-field').FileUploadField || require('@/components/ui/file-upload-field').default;
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest } from '@/services/apiClient';
import { useToast } from '@/components/ui/use-toast';
import { CreditCard, Landmark, Plus, RefreshCw, ShieldCheck, Trash2, Wallet } from 'lucide-react';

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

export const BankDetailsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<any>({
    bankAccounts: [createEmptyBankAccount()],
    upiIdHolderName: '',
    upiId: '',
    upiQrCodeImage: '',
    paypalAccountHolderName: '',
    paypalId: ''
  });

  useEffect(() => {
    if (!token) return;

    const loadPaymentDetails = async () => {
      setLoading(true);
      try {
        const response = await apiRequest('/api/profile/payment-details', {
          method: 'GET',
          token
        });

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
      } catch (error: any) {
        toast({ title: 'Load Failed', description: error.message, variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };

    loadPaymentDetails();
  }, [token, toast]);

  const setBankField = (index: number, field: string) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = event.target.value;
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

  const resetPaymentDetails = async () => {
    if (!token) return;

    const confirmed = window.confirm('Clear all saved payment details? This action cannot be undone.');
    if (!confirmed) return;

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
        accountHolderName: account.accountHolderName.trim(),
        bankName: account.bankName.trim(),
        accountNumber: account.accountNumber.trim(),
        ifscCode: account.ifscCode.trim(),
        branchName: account.branchName.trim(),
        accountType: account.accountType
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

  return (
    <>
      <Helmet>
        <title>Bank Details - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <div className="relative overflow-hidden rounded-3xl border border-blue-200/50 bg-gradient-to-br from-white via-blue-50 to-blue-600 px-6 py-8 shadow-[0_24px_80px_rgba(59,130,246,0.15)] sm:px-8">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/30 bg-blue-50/40 px-3 py-1 text-xs font-medium text-blue-700/80 backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5" />
                Secure payout settings
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Bank Details</h1>
              <p className="max-w-2xl text-sm leading-6 text-slate-700 sm:text-base">
                Keep your payout accounts, UPI, and PayPal details organized in a cleaner workspace designed for quick edits and safe review.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  setLoading(true);
                  try {
                    const response = await apiRequest('/api/profile/payment-details', {
                      method: 'GET',
                      token
                    });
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
                    toast({ title: 'Refreshed', description: 'Bank details refreshed successfully.' });
                  } catch (error: any) {
                    toast({ title: 'Refresh failed', description: error.message, variant: 'destructive' });
                  } finally {
                    setLoading(false);
                  }
                }}
                disabled={loading || saving}
                className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white hover:bg-blue-600 shadow-md"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-5 shadow-sm sm:p-8">
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-500/10 p-3 text-emerald-600">
                  <Landmark className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">Bank 1 Details</h2>
                  <p className="text-sm text-slate-500">Primary payout account, required for settlement.</p>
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

            {formData.bankAccounts.length > 1 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-sky-500/10 p-3 text-sky-600">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Bank 2 Details</h2>
                    <p className="text-sm text-slate-500">Optional backup account for failover payouts.</p>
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
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {formData.bankAccounts.length < 2 && (
              <Button type="button" variant="outline" onClick={addSecondBankAccount} disabled={loading || saving} className="gap-2 rounded-xl">
                <Plus className="h-4 w-4" />
                Add second bank account
              </Button>
            )}
            {formData.bankAccounts.length > 1 && (
              <Button type="button" variant="outline" onClick={removeSecondBankAccount} disabled={loading || saving} className="gap-2 rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800">
                <Trash2 className="h-4 w-4" />
                Remove second bank account
              </Button>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-violet-500/10 p-3 text-violet-600">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">UPI Details</h2>
                <p className="text-sm text-slate-500">Fast digital payment credentials and QR upload.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormInput label="UPI Holder Name" value={formData.upiIdHolderName} onChange={setField('upiIdHolderName')} disabled={loading || saving} />
              <FormInput label="UPI ID" value={formData.upiId} onChange={setField('upiId')} disabled={loading || saving} />
            </div>
            <div className="space-y-2">
              <FileUploadField label="UPI QR Code" value={formData.upiQrCodeImage} onChange={setField('upiQrCodeImage')} disabled={loading || saving} />
              {formData.upiQrCodeImage && (
                <button type="button" onClick={clearQrCodeImage} className="text-sm font-medium text-rose-600 transition-colors hover:text-rose-700">
                  Remove QR code
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5 space-y-4 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-indigo-500/10 p-3 text-indigo-600">
                <CreditCard className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900">PayPal Details</h2>
                <p className="text-sm text-slate-500">Optional global payout route for supported markets.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FormInput label="PayPal Holder Name" value={formData.paypalAccountHolderName} onChange={setField('paypalAccountHolderName')} disabled={loading || saving} />
              <FormInput label="PayPal Email / ID" value={formData.paypalId} onChange={setField('paypalId')} disabled={loading || saving} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button type="submit" disabled={loading || saving} className="gap-2 rounded-xl bg-slate-900 px-5 text-white shadow-lg shadow-slate-900/15 hover:bg-slate-800">
              {saving ? 'Saving...' : 'Save Payment Details'}
            </Button>
            <Button type="button" variant="outline" onClick={resetPaymentDetails} disabled={loading || saving} className="gap-2 rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 hover:text-rose-800">
              <RefreshCw className="h-4 w-4" />
              {saving ? 'Clearing...' : 'Reset Payment Details'}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
};

export default BankDetailsPage;
