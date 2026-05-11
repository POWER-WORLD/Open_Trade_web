import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { Button } from '@/components/ui/button';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { apiRequest } from '@/services/apiClient';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { AlertCircle, Building2, ChevronRight, RefreshCw, Check, Copy } from 'lucide-react';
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

  const [loading, setLoading] = useState(true);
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
  const loadBusinessDetails = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const [profileRes, businessRes] = await Promise.all([
        apiRequest('/api/profile/me', { method: 'GET', token }),
        apiRequest('/api/business-details/me', { method: 'GET', token })
      ]);

      const profile = profileRes?.profile || {};
      
      setSellerProfile(profile);

      const details = businessRes?.businessDetail || businessRes?.details || {};
      const shared = businessRes?.sharedData || {};
      setBusinessDetails(details);
      setBusinessSharedData(shared);
      setSharedData(shared);
    } catch (error) {
      toast({
        title: 'Load Failed',
        description: (error as Error).message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [token, toast]);

  useEffect(() => {
    loadBusinessDetails();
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

  if (loading) {
    return (
      <>
        <Helmet>
          <title>Business Details - Seller Dashboard</title>
        </Helmet>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-3">
            <LoadingSpinner size="lg" />
            <p className="text-sm text-gray-500">Loading business details...</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>Business Details - Seller Dashboard</title>
      </Helmet>

      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="w-7 h-7 text-blue-600" />
              Business Details
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Update your business information based on your seller type
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing || saving}
            className="gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>

        {/* Info Banner */}
        {activeGroups.length === 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium mb-1">No Seller Category Assigned</p>
              <p className="text-amber-700/80">
                Update your profile to assign a seller category before you can enter business details.
              </p>
            </div>
          </div>
        )}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-6 space-y-8">
            {/* Shared Data - Read Only Reference */}
            {activeGroups.length > 0 && (
              <div className="pb-6 border-b border-gray-200">
                <h2 className="text-base font-semibold text-gray-900 mb-4">Current Profile Information</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {businessSharedData?.country && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Country</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.country}</p>
                    </div>
                  )}
                  {businessSharedData?.sellerCategory && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Seller Category</p>
                      <p className="text-sm font-medium text-gray-900">{Array.isArray(businessSharedData.sellerCategory) ? businessSharedData.sellerCategory.join(', ') : businessSharedData.sellerCategory}</p>
                    </div>
                  )}
                  {businessSharedData?.fullName && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Full Name</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.fullName}</p>
                    </div>
                  )}
                  {businessSharedData?.businessLegalName && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Business Legal Name</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.businessLegalName}</p>
                    </div>
                  )}
                  {businessSharedData?.businessContactEmail && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Business Email</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.businessContactEmail}</p>
                    </div>
                  )}
                  {businessSharedData?.businessContactPhone && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Business Phone</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.businessContactPhone}</p>
                    </div>
                  )}
                  {businessSharedData?.dateOfBirth && (
                    <div className="bg-gray-50 rounded-lg p-4">
                      <p className="text-xs text-gray-500 mb-1">Date of Birth</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.dateOfBirth}</p>
                    </div>
                  )}
                  {businessSharedData?.residentialAddress && (
                    <div className="bg-gray-50 rounded-lg p-4 lg:col-span-2">
                      <p className="text-xs text-gray-500 mb-1">Residential Address</p>
                      <p className="text-sm font-medium text-gray-900">{businessSharedData.residentialAddress}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Seller Type Summary */}
            {activeGroups.length > 0 && (
              <div className="pb-6 border-b border-gray-200">
                <h2 className="text-base font-semibold text-gray-900 mb-4">Seller Type</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeGroups.map((group: string) => (
                    <div
                      key={group}
                      className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold">
                          {group}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900">
                            {GROUP_LABELS[group as keyof typeof GROUP_LABELS]}
                          </p>
                          {documentsByGroup[group]?.length > 0 && (
                            <div className="mt-2 text-xs text-gray-600">
                              <p className="font-medium mb-1">Required Documents:</p>
                              <ul className="list-disc list-inside space-y-0.5">
                                {documentsByGroup[group].map((doc: string) => (
                                  <li key={doc}>{doc}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Form Fields by Group */}
            {activeGroups.length > 0 && (
              <div className="space-y-8">
                {activeGroups.map((group: string) => {
                  const groupFields = fieldMetadata.filter((m) => m.group === group);
                  return (
                    <div key={group} className="pb-6 border-b border-gray-100 last:pb-0 last:border-0">
                      <div className="flex items-center gap-2 mb-4">
                        <ChevronRight className="w-5 h-5 text-blue-600" />
                        <h3 className="text-base font-semibold text-gray-900">
                          {GROUP_LABELS[group as keyof typeof GROUP_LABELS]}
                        </h3>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                  {label}
                                </label>
                                <textarea
                                  value={businessDetails[field] || ''}
                                  onChange={(e) => handleFieldChange(field, e.target.value)}
                                  disabled={saving}
                                  rows={3}
                                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-500"
                                  placeholder={`Enter ${label.toLowerCase()}`}
                                />
                              </div>
                            )}

                            {type === 'file' && (
                              <FileUploadField
                                label={label}
                                disabled={saving}
                                onFilesSelected={(files) => {
                                  if (files && files.length > 0) {
                                    handleFieldChange(field, files[0]);
                                  }
                                }}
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
                      <div className="mt-4 flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                          disabled={savingGroup === group}
                        >
                          Back to Top
                        </Button>
                        <Button
                          onClick={() => handleSaveGroup(group)}
                          disabled={savingGroup !== null}
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          {savingGroup === group ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4 mr-2" />
                              Save {GROUP_LABELS[group as keyof typeof GROUP_LABELS]}
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Empty State */}
            {activeGroups.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                <Building2 className="w-12 h-12 mx-auto mb-3 opacity-40" />
                <p className="text-sm">
                  No seller category assigned. Please update your profile category first.
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons - Bottom (Optional: Save All at Once) */}
          {activeGroups.length > 0 && (
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-between items-center">
              <p className="text-sm text-gray-600">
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
