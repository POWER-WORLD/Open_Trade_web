import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { Button } from '@/components/ui/button';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { apiRequest, isAbortError } from '@/services/apiClient';
import { Building2, ChevronRight, RefreshCw, Check, Copy } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import {
  GROUP_KEYS,
  GROUP_LABELS,
  GROUP_REQUIRED_FIELDS,
  GROUP_DOCUMENTS,
  getActiveGroupsFromCategories,
  getCategoriesFromSeller,
  getRequiredFieldsFromGroups
} from '@/config/businessDetailsConfig';

interface BusinessDetailsData {
  [key: string]: any;
}

interface FieldMeta {
  field: string;
  label: string;
  isRequired: boolean;
  type: 'text' | 'email' | 'phone' | 'number' | 'date' | 'select' | 'file' | 'textarea';
  group: string;
}

/**
 * BusinessDetailsPage: Dynamic form-driven editor for seller business details
 * driven by seller's category group (A-F). Each group has different required fields.
 */
const BusinessDetailsPage: React.FC = () => {
  const { token } = useAuth();
  const { toast } = useToast();

  const [saving, setSaving] = useState(false);
  const [savingGroup, setSavingGroup] = useState<string | null>(null); // Track which group is saving
  const [refreshing, setRefreshing] = useState(false);
  const [businessDetails, setBusinessDetails] = useState<BusinessDetailsData>({});
  const [sellerProfile, setSellerProfile] = useState<any>(null);
  const [businessSharedData, setBusinessSharedData] = useState<any>({});
  const [sharedData, setSharedData] = useState<any>({}); // Keep for backward compatibility

  // Compute active groups from BOTH profile AND businessSharedData
  const activeGroups = useMemo(() => {
    // Try to get categories from profile first
    let categories = getCategoriesFromSeller(sellerProfile);
    
    // If not found in profile, try businessSharedData.sellerCategory
    if (!categories || categories.length === 0) {
      const sharedCategories = businessSharedData?.sellerCategory;
      if (sharedCategories) {
        categories = Array.isArray(sharedCategories) ? sharedCategories : [sharedCategories];
      }
    }
    
    return getActiveGroupsFromCategories(categories);
  }, [sellerProfile, businessSharedData]);

  const requiredFieldsByGroup = useMemo(() => {
    const map: { [key: string]: string[] } = {};
    activeGroups.forEach((group: string) => {
      map[group] = GROUP_REQUIRED_FIELDS[group as keyof typeof GROUP_REQUIRED_FIELDS] || [];
    });
    return map;
  }, [activeGroups]);

  const allRequiredFields = useMemo(
    () => getRequiredFieldsFromGroups(activeGroups),
    [activeGroups]
  );

  const documentsByGroup = useMemo(() => {
    const map: { [key: string]: string[] } = {};
    activeGroups.forEach((group: string) => {
      map[group] = GROUP_DOCUMENTS[group as keyof typeof GROUP_DOCUMENTS] || [];
    });
    return map;
  }, [activeGroups]);

  const fieldMetadata: FieldMeta[] = useMemo(() => {
    const meta: FieldMeta[] = [];
    activeGroups.forEach((group: string) => {
      const fields = requiredFieldsByGroup[group] || [];
      fields.forEach((field: string) => {
        const label = field
          .replace(/([A-Z])/g, ' $1')
          .trim()
          .split(' ')
          .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');

        let type: FieldMeta['type'] = 'text';
        if (field.toLowerCase().includes('email')) type = 'email';
        else if (field.toLowerCase().includes('phone') || field.toLowerCase().includes('number')) type = 'phone';
        else if (field.toLowerCase().includes('date')) type = 'date';
        else if (field.toLowerCase().includes('address')) type = 'textarea';
        else if (field.toLowerCase().includes('upload') || field.toLowerCase().includes('certificate')) type = 'file';

        meta.push({ field, label, isRequired: true, type, group });
      });
    });

    // Sort by group then by field name for consistent ordering
    return meta.sort((a, b) => {
      if (a.group !== b.group) return a.group.localeCompare(b.group);
      return a.field.localeCompare(b.field);
    });
  }, [activeGroups, requiredFieldsByGroup]);

  /**
   * Load seller profile, shop, and business details
   */
  const loadBusinessDetails = useCallback(async (signal?: AbortSignal) => {
    if (!token) return;

    try {
      const [profileRes, businessRes] = await Promise.all([
        apiRequest('/api/profile/me', { method: 'GET', token, signal }),
        apiRequest('/api/business-details/me', { method: 'GET', token, signal })
      ]);
      if (signal?.aborted) return;

      const profile = profileRes?.profile || {};
      
      setSellerProfile(profile);

      const details = businessRes?.businessDetail || businessRes?.details || {};
      const shared = businessRes?.sharedData || {};
      setBusinessDetails(details);
      setBusinessSharedData(shared);
      setSharedData(shared);
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) return;
      toast({
        title: 'Load Failed',
        description: (error as Error).message,
        variant: 'destructive'
      });
    }
  }, [token, toast]);

  useEffect(() => {
    const controller = new AbortController();
    loadBusinessDetails(controller.signal);
    return () => controller.abort();
  }, [loadBusinessDetails]);

  /**
   * Handle field value changes
   */
  const handleFieldChange = (field: string, value: any) => {
    setBusinessDetails((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  /**
   * Auto-fill field from businessSharedData if available
   */
  const handleAutoFill = (field: string, sourceKey: string) => {
    const value = businessSharedData[sourceKey];
    if (value) {
      handleFieldChange(field, value);
      toast({
        title: 'Auto-filled',
        description: `${field} filled from your profile information`
      });
    }
  };

  /**
   * Save updated business details
   */
  const handleSave = async () => {
    if (!token) return;

    try {
      setSaving(true);
      const response = await apiRequest('/api/business-details/me', {
        method: 'PUT',
        token,
        body: businessDetails
      });

      // Update state with server response if available
      if (response?.businessDetail) {
        setBusinessDetails(response.businessDetail);
      }
      if (response?.sharedData) {
        setSharedData(response.sharedData);
      }

      toast({
        title: 'Saved',
        description: 'Business details updated successfully.'
      });
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  /**
   * Save specific group fields only
   */
  const handleSaveGroup = async (group: string) => {
    if (!token) return;

    try {
      setSavingGroup(group);
      
      // Get fields for this group only
      const groupFields = fieldMetadata.filter(m => m.group === group);
      const groupData: BusinessDetailsData = {};
      
      groupFields.forEach(({ field }) => {
        if (businessDetails[field] !== undefined) {
          groupData[field] = businessDetails[field];
        }
      });

      const response = await apiRequest('/api/business-details/me', {
        method: 'PUT',
        token,
        body: groupData
      });

      // Update state with server response
      if (response?.businessDetail) {
        setBusinessDetails(response.businessDetail);
      }
      if (response?.sharedData) {
        setSharedData(response.sharedData);
      }

      toast({
        title: 'Saved',
        description: `${GROUP_LABELS[group as keyof typeof GROUP_LABELS]} details saved successfully.`
      });
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setSavingGroup(null);
    }
  };

  /**
   * Refresh data from server
   */
  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await loadBusinessDetails();
    setRefreshing(false);
  };

  return (
    <>
      <Helmet>
        <title>Business Details - Seller Dashboard</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Business Details"
          subtitle="Update business information by seller group with a cleaner layout, better spacing, and stronger focus on the data you need to complete."
          variant="simple"
          badgeText="Dynamic business profile"
          badgeIcon={<Building2 className="h-3.5 w-3.5" />}
          breadcrumbs={[
            { label: 'Home', href: '/seller' },
            { label: 'Settings', href: '/seller/settings/Profileinfo' },
            { label: 'Business Details' }
          ]}
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={handleRefresh}
              disabled={refreshing || saving}
              className="gap-2 rounded-xl border-blue-300 bg-blue-500 text-white hover:bg-blue-600 shadow-md"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          }
        />

        <div className="rounded-3xl border border-slate-200/80 bg-white/95 shadow-sm">
          <div className="space-y-8 p-5 sm:p-6">
            {/* Shared Data - Read Only Reference */}
            <div className="border-b border-slate-200 pb-6">
              <h2 className="mb-4 text-base font-semibold text-slate-900">Current Profile Information</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Country</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.country || '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Seller Category</p>
                  <p className="text-sm font-medium text-slate-900">
                    {businessSharedData?.sellerCategory
                      ? Array.isArray(businessSharedData.sellerCategory)
                        ? businessSharedData.sellerCategory.join(', ')
                        : businessSharedData.sellerCategory
                      : 'Loading key...'}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Full Name</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.seller_full_name || businessSharedData?.fullName || '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Business Legal Name</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.businessLegalName || '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Business Email</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.businessContactEmail || '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Business Phone</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.businessContactPhone || '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Date of Birth</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.seller_date_of_birth || businessSharedData?.dateOfBirth || '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 lg:col-span-2 shadow-sm">
                  <p className="mb-1 text-xs text-slate-500">Residential Address</p>
                  <p className="text-sm font-medium text-slate-900">{businessSharedData?.residentialAddress || '—'}</p>
                </div>
              </div>
            </div>

            {/* Seller Type Summary */}
            <div className="border-b border-slate-200 pb-6">
              <h2 className="mb-4 text-base font-semibold text-slate-900">Seller Type</h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {activeGroups.length > 0 ? activeGroups.map((group: string) => (
                  <div
                    key={group}
                    className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 to-indigo-50 p-4 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                        {group}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-slate-900">
                          {GROUP_LABELS[group as keyof typeof GROUP_LABELS]}
                        </p>
                        {documentsByGroup[group]?.length > 0 && (
                          <div className="mt-2 text-xs text-slate-600">
                            <p className="mb-1 font-medium">Required Documents:</p>
                            <ul className="list-inside list-disc space-y-0.5">
                              {documentsByGroup[group].map((doc: string) => (
                                <li key={doc}>{doc}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-4 text-sm text-slate-500 md:col-span-2">
                    Seller key is loading. This section will update automatically when the profile data arrives.
                  </div>
                )}
              </div>
            </div>

            {/* Form Fields by Group */}
            <div className="space-y-8">
              {activeGroups.length > 0 ? activeGroups.map((group: string) => {
                const groupFields = fieldMetadata.filter((m) => m.group === group);
                return (
                  <div key={group} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 shadow-sm last:pb-5">
                    <div className="mb-4 flex items-center gap-2">
                      <ChevronRight className="w-5 h-5 text-slate-900" />
                      <h3 className="text-base font-semibold text-slate-900">
                        {GROUP_LABELS[group as keyof typeof GROUP_LABELS]}
                      </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {groupFields.map(({ field, label, type }) => (
                        <div key={field}>
                          {type === 'email' && (
                            <FormInput
                              type="email"
                              label={label}
                              value={businessDetails[field] || ''}
                              onChange={(e) => handleFieldChange(field, e.target.value)}
                              disabled={saving}
                              placeholder={`Enter ${label.toLowerCase()}`}
                            />
                          )}

                          {type === 'phone' && (
                            <FormInput
                              type="tel"
                              label={label}
                              value={businessDetails[field] || ''}
                              onChange={(e) => handleFieldChange(field, e.target.value)}
                              disabled={saving}
                              placeholder={`Enter ${label.toLowerCase()}`}
                            />
                          )}

                          {type === 'date' && (
                            <FormInput
                              type="date"
                              label={label}
                              value={businessDetails[field] || ''}
                              onChange={(e) => handleFieldChange(field, e.target.value)}
                              disabled={saving}
                            />
                          )}

                          {type === 'textarea' && (
                            <div>
                              <label className="mb-2 block text-sm font-medium text-gray-700">
                                {label}
                              </label>
                              <textarea
                                value={businessDetails[field] || ''}
                                onChange={(e) => handleFieldChange(field, e.target.value)}
                                disabled={saving}
                                rows={3}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                                placeholder={`Enter ${label.toLowerCase()}`}
                              />
                            </div>
                          )}

                          {type === 'file' && (
                            <FileUploadField
                              label={label}
                              disabled={saving}
                              uploadFolder="openedtrade/sellers/business_docs"
                              value={typeof businessDetails[field] === 'string' ? businessDetails[field] : ''}
                              previewUrl={typeof businessDetails[field] === 'string' ? businessDetails[field] : undefined}
                              buttonLabel="Upload Document"
                              onChange={(url) => {
                                const docUrl = typeof url === 'string' ? url : (Array.isArray(url) ? url[0] : '');
                                handleFieldChange(field, docUrl);
                              }}
                              onRemove={() => handleFieldChange(field, '')}
                              onError={(error) => {
                                toast({
                                  title: 'Upload Error',
                                  description: error,
                                  variant: 'destructive'
                                });
                              }}
                            />
                          )}

                          {type === 'text' && (
                            <FormInput
                              label={label}
                              value={businessDetails[field] || ''}
                              onChange={(e) => handleFieldChange(field, e.target.value)}
                              disabled={saving}
                              placeholder={`Enter ${label.toLowerCase()}`}
                            />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Save Button for This Group */}
                    <div className="mt-4 flex flex-wrap justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                        disabled={savingGroup === group}
                        className="rounded-xl"
                      >
                        Back to Top
                      </Button>
                      <Button
                        onClick={() => handleSaveGroup(group)}
                        disabled={savingGroup !== null}
                        className="rounded-xl bg-slate-900 text-white shadow-sm hover:bg-slate-800"
                      >
                        {savingGroup === group ? (
                          <>
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Check className="mr-2 h-4 w-4" />
                            Save {GROUP_LABELS[group as keyof typeof GROUP_LABELS]}
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                );
              }) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-6 text-sm text-slate-500">
                  Business detail sections will appear here after the seller key is resolved.
                </div>
              )}
            </div>

          </div>

          {/* Action Buttons - Bottom (Optional: Save All at Once) */}
          {activeGroups.length > 0 && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-6 py-4">
              <p className="text-sm text-slate-600">
                💡 Tip: You can save each section individually using the buttons above, or save all at once here.
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default BusinessDetailsPage;
