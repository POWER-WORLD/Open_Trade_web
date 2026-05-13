'use client';

import React, { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet';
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

      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">Bank Details</h1>

        <form onSubmit={handleSave} className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Bank 1 Details</h2>
            <p className="text-sm text-gray-500">Primary payout account (required).</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

          {formData.bankAccounts.length > 1 && (
            <>
              <div className="border-t border-gray-200 pt-6">
                <h2 className="text-lg font-semibold text-gray-900">Bank 2 Details (Optional)</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            </>
          )}

          <div className="flex gap-3">
            {formData.bankAccounts.length < 2 && (
              <button type="button" onClick={addSecondBankAccount} disabled={loading || saving} className="rounded-lg border border-gray-300 px-4 py-2 text-sm">
                Add second bank account
              </button>
            )}
            {formData.bankAccounts.length > 1 && (
              <button type="button" onClick={removeSecondBankAccount} disabled={loading || saving} className="rounded-lg border border-gray-300 px-4 py-2 text-sm">
                Remove second bank account
              </button>
            )}
          </div>

          <div className="border-t border-gray-200 pt-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">UPI Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput label="UPI Holder Name" value={formData.upiIdHolderName} onChange={setField('upiIdHolderName')} disabled={loading || saving} />
              <FormInput label="UPI ID" value={formData.upiId} onChange={setField('upiId')} disabled={loading || saving} />
            </div>
            <div className="space-y-2">
              <FileUploadField label="UPI QR Code" value={formData.upiQrCodeImage} onChange={setField('upiQrCodeImage')} disabled={loading || saving} />
              {formData.upiQrCodeImage && (
                <button type="button" onClick={clearQrCodeImage} className="text-sm text-red-600">
                  Remove QR code
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6 space-y-4">
            <h2 className="text-lg font-semibold text-gray-900">PayPal Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput label="PayPal Holder Name" value={formData.paypalAccountHolderName} onChange={setField('paypalAccountHolderName')} disabled={loading || saving} />
              <FormInput label="PayPal Email / ID" value={formData.paypalId} onChange={setField('paypalId')} disabled={loading || saving} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" disabled={loading || saving} className="rounded-lg bg-blue-600 px-4 py-2 text-white text-sm font-medium disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Payment Details'}
            </button>
            <button type="button" onClick={resetPaymentDetails} disabled={loading || saving} className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-700 disabled:opacity-50">
              {saving ? 'Clearing...' : 'Reset Payment Details'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};
