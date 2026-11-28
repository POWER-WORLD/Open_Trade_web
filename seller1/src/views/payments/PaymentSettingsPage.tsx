'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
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
import { PageHeader } from '@/components/common/PageHeader';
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

export const PaymentSettingsPage: React.FC = () => {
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

  const loadPaymentDetails = async (silent = false) => {
    if (!token) return;
    if (!silent) setLoading(true);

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
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentDetails();
  }, [token]);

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
        <title>Payment Settings - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
        <PageHeader
          title="Payment Settings"
          subtitle="Configure your secure bank accounts, UPI, and PayPal credentials for settlement payouts."
          variant="gradient"
          badgeText="Secure Payout Options"
          badgeIcon={<ShieldCheck className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Financials', href: '/seller/payments' },
            { label: 'Payment Settings' }
          ]}
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={() => loadPaymentDetails(false)}
              disabled={loading || saving}
              className="gap-2 rounded-xl bg-white/85 text-slate-800 border-slate-200 shadow-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
        />

        <FinancialSubNav />

        <form onSubmit={handleSave} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="grid gap-6 lg:grid-cols-2">
            
            {/* Bank 1 */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-emerald-500/10 p-2.5 text-emerald-600">
                  <Landmark className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Bank 1 Details</h2>
                  <p className="text-[10px] text-slate-500">Primary payout account (required for payouts).</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

            {/* Bank 2 (Optional) */}
            {formData.bankAccounts.length > 1 ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 space-y-4 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-sky-500/10 p-2.5 text-sky-600">
                    <CreditCard className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">Bank 2 Details</h2>
                    <p className="text-[10px] text-slate-500">Optional backup account for routing withdrawals.</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
              /* Add Secondary Bank account block placeholder */
              <div className="rounded-2xl border border-dashed border-slate-300 p-5 flex flex-col justify-center items-center text-center space-y-3 bg-slate-50/10">
                <Plus className="w-8 h-8 text-slate-400" />
                <div className="space-y-1">
                  <h4 className="font-semibold text-slate-800 text-sm">Add Secondary Bank Account</h4>
                  <p className="text-xs text-slate-400 max-w-xs">Configure a second failover bank details for your settlement payouts.</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={addSecondBankAccount} disabled={loading || saving} className="rounded-xl border-slate-200">
                  Enable Bank 2
                </Button>
              </div>
            )}
          </div>

          {/* Remove second bank button */}
          {formData.bankAccounts.length > 1 && (
            <div className="flex justify-end">
              <Button type="button" variant="outline" onClick={removeSecondBankAccount} disabled={loading || saving} className="gap-1.5 rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50">
                <Trash2 className="h-4 w-4" />
                Remove Bank 2 details
              </Button>
            </div>
          )}

          {/* UPI and PayPal details grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            
            {/* UPI Details */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-violet-500/10 p-2.5 text-violet-600">
                  <Wallet className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">UPI Details</h2>
                  <p className="text-[10px] text-slate-500">Receive instant payouts to your virtual payment address.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput label="UPI Holder Name" value={formData.upiIdHolderName} onChange={setField('upiIdHolderName')} disabled={loading || saving} />
                <FormInput label="UPI ID" value={formData.upiId} onChange={setField('upiId')} disabled={loading || saving} />
              </div>
              <div className="space-y-2">
                <FileUploadField label="UPI QR Code" value={formData.upiQrCodeImage} onChange={setField('upiQrCodeImage')} disabled={loading || saving} />
                {formData.upiQrCodeImage && (
                  <button type="button" onClick={clearQrCodeImage} className="text-xs font-bold text-rose-600 hover:underline">
                    Remove QR Code Image
                  </button>
                )}
              </div>
            </div>

            {/* PayPal Details */}
            <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-5 space-y-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="rounded-2xl bg-indigo-500/10 p-2.5 text-indigo-600">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">PayPal Details</h2>
                  <p className="text-[10px] text-slate-500">Configure global settlement withdrawal destination.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormInput label="PayPal Holder Name" value={formData.paypalAccountHolderName} onChange={setField('paypalAccountHolderName')} disabled={loading || saving} />
                <FormInput label="PayPal Email / ID" value={formData.paypalId} onChange={setField('paypalId')} disabled={loading || saving} />
              </div>
            </div>

          </div>

          {/* Form Actions */}
          <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
            <Button type="submit" disabled={loading || saving} className="gap-2 rounded-xl bg-slate-900 px-6 text-white hover:bg-slate-800 shadow-md font-semibold">
              {saving ? 'Saving Settings...' : 'Save Settings'}
            </Button>
            <Button type="button" variant="outline" onClick={resetPaymentDetails} disabled={loading || saving} className="gap-1.5 rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50">
              <RefreshCw className="h-4 w-4" />
              Reset Settings
            </Button>
          </div>
        </form>
      </div>
    </>
  );
};

export default PaymentSettingsPage;
