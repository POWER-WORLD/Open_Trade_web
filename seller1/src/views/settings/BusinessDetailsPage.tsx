'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileBadge2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { FormInput } from '@/components/ui/form-input';
import { FormSelect } from '@/components/ui/form-select';
import { CalendarSelect } from '@/components/ui/calendar-select';
import { Button } from '@/components/ui/button';
import { FileUploadField } from '@/components/ui/file-upload-field';
import { PageHeader } from '@/components/common/PageHeader';
import { ComplianceLicenseCard } from '@/components/settings/ComplianceLicenseCard';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { apiRequest, isAbortError } from '@/services/apiClient';
import { normalizeTaxonomyValues } from '@/lib/taxonomy';
import type {
  AdditionalCertificateItem,
  AuthorizedSignatoryState,
  BusinessDetailState,
  ComplianceCompletenessPayload,
  ComplianceLicenseItem,
  ComplianceRequirementsPayload,
  CustomComplianceDeclaration,
  LicenseEntryState,
  SharedBusinessData,
  TierProfile,
} from '@/types/businessCompliance';
import { cn } from '@/lib/utils';

const DEFAULT_ENTITY_TYPE = 'individual_sole_proprietor';
const DEFAULT_GST_STATUS = 'registered';

const CORPORATE_ESCALATION_ENTITIES = new Set<string>([
  'private_limited',
  'public_limited',
  'one_person_company',
  'llp',
  'trust_society_section8',
]);

const UPPERCASE_CORE_KEYS = new Set<string>([
  'panNumber',
  'gstin',
  'gstEnrollmentId',
  'cinOrLlpinOrRegNumber',
  'udyamRegistrationNumber',
  'authorizedSignatoryPan',
]);

const inferFileTypeFromUrl = (url: string): 'image' | 'pdf' =>
  url.toLowerCase().includes('.pdf') ? 'pdf' : 'image';

const inferFileNameFromUrl = (url: string, fallback: string): string => {
  try {
    const pathname = new URL(url).pathname;
    return pathname.split('/').filter(Boolean).pop() || fallback;
  } catch {
    return fallback;
  }
};

const testPattern = (patternStr: string | null | undefined, value: string): boolean => {
  if (!patternStr || !value.trim()) return true;
  try {
    return new RegExp(patternStr).test(value.trim());
  } catch {
    return true;
  }
};

const hydrateBusinessDetail = (
  rawDetail: Record<string, any> = {},
  requirements: ComplianceRequirementsPayload | null,
  shared: SharedBusinessData = {}
): BusinessDetailState => {
  const sigObj: AuthorizedSignatoryState =
    rawDetail.authorizedSignatory && typeof rawDetail.authorizedSignatory === 'object'
      ? { ...rawDetail.authorizedSignatory }
      : {};

  const hydratedLicenses: Record<string, LicenseEntryState> = {
    ...(rawDetail.licenses && typeof rawDetail.licenses === 'object' ? rawDetail.licenses : {}),
  };

  const allItems = [
    ...(requirements?.requiredItems || []),
    ...(requirements?.recommendedItems || []),
  ];

  allItems.forEach((item) => {
    const existing = hydratedLicenses[item.code] || {};
    const legacyNumber = item.numberField ? String(rawDetail[item.numberField] || '').trim() : '';
    const legacyDoc = item.docField ? String(rawDetail[item.docField] || '').trim() : '';

    if (!existing.licenseNumber && !existing.fileUrl && (legacyNumber || legacyDoc)) {
      hydratedLicenses[item.code] = {
        ...existing,
        ...(legacyNumber ? { licenseNumber: legacyNumber } : {}),
        ...(legacyDoc
          ? {
              fileUrl: legacyDoc,
              fileName: inferFileNameFromUrl(legacyDoc, item.code.toLowerCase()),
              fileType: inferFileTypeFromUrl(legacyDoc),
            }
          : {}),
      };
    }
  });

  const hydratedDeclarations: CustomComplianceDeclaration[] = Array.isArray(
    rawDetail.customComplianceDeclarations
  )
    ? rawDetail.customComplianceDeclarations
    : [];

  const unmappedTerms = requirements?.unmappedCustomTerms || [];
  const mergedDeclarations = unmappedTerms.map((termObj) => {
    const existing = hydratedDeclarations.find(
      (d) => d.term.toLowerCase() === termObj.term.toLowerCase()
    );
    return (
      existing || {
        term: termObj.term,
        hasApplicableLicense: false,
        notes: '',
      }
    );
  });

  const resolvedSigName = String(
    rawDetail.authorizedSignatoryName || sigObj.name || ''
  );
  const resolvedSigPan = String(rawDetail.authorizedSignatoryPan || sigObj.pan || '');
  const resolvedSigIdDoc = String(
    rawDetail.authorizedSignatoryIdProofFileUrl || sigObj.idProofFileUrl || ''
  );

  const resolvedEntityType = String(
    rawDetail.entityType ||
      requirements?.entityType ||
      requirements?.tierProfile?.defaultEntityType ||
      DEFAULT_ENTITY_TYPE
  );
  const resolvedGstStatus = String(
    rawDetail.gstStatus ||
      requirements?.gstStatus ||
      requirements?.tierProfile?.defaultGstStatus ||
      DEFAULT_GST_STATUS
  );
  const isMicroTier = requirements?.tierProfile?.complianceTier === 'individual_micro';

  const resolvedLegalName = String(
    rawDetail.legalEntityName ||
      rawDetail.businessLegalName ||
      rawDetail.legalFullName ||
      (isMicroTier ? shared.seller_full_name || '' : '')
  );
  const resolvedDobOrInc = String(
    rawDetail.dateOfIncorporationOrBirth ||
      (isMicroTier ? shared.seller_date_of_birth || '' : '')
  );

  return {
    ...rawDetail,
    entityType: resolvedEntityType,
    legalEntityName: resolvedLegalName,
    tradeOrBrandName: String(rawDetail.tradeOrBrandName || ''),
    dateOfIncorporationOrBirth: resolvedDobOrInc,
    registeredOfficeAddress: String(rawDetail.registeredOfficeAddress || ''),
    panNumber: String(rawDetail.panNumber || ''),
    gstStatus: resolvedGstStatus,
    gstin: String(rawDetail.gstin || rawDetail.gstNumber || ''),
    gstEnrollmentId: String(rawDetail.gstEnrollmentId || ''),
    cinOrLlpinOrRegNumber: String(
      rawDetail.cinOrLlpinOrRegNumber || rawDetail.cinNumber || ''
    ),
    udyamRegistrationNumber: String(rawDetail.udyamRegistrationNumber || ''),
    shopAndEstablishmentNumber: String(rawDetail.shopAndEstablishmentNumber || ''),
    municipalTradeLicenseNumber: String(rawDetail.municipalTradeLicenseNumber || ''),
    authorizedSignatoryName: resolvedSigName,
    authorizedSignatoryPan: resolvedSigPan,
    authorizedSignatoryIdProofFileUrl: resolvedSigIdDoc,
    authorizedSignatory: {
      name: resolvedSigName,
      designation: String(sigObj.designation || ''),
      pan: resolvedSigPan,
      idProofFileUrl: resolvedSigIdDoc,
      boardResolutionFileUrl: String(sigObj.boardResolutionFileUrl || ''),
      beneficialOwnerDeclared: Boolean(sigObj.beneficialOwnerDeclared),
      beneficialOwnerName: String(sigObj.beneficialOwnerName || ''),
    },
    licenses: hydratedLicenses,
    certificates: Array.isArray(rawDetail.certificates) ? rawDetail.certificates : [],
    customComplianceDeclarations: mergedDeclarations,
  };
};

const BusinessDetailsPage: React.FC = () => {
  const { token } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sharedData, setSharedData] = useState<SharedBusinessData>({});
  const [businessDetail, setBusinessDetail] = useState<BusinessDetailState>({
    entityType: DEFAULT_ENTITY_TYPE,
    gstStatus: DEFAULT_GST_STATUS,
    licenses: {},
    certificates: [],
    customComplianceDeclarations: [],
  });
  const [complianceRequirements, setComplianceRequirements] =
    useState<ComplianceRequirementsPayload | null>(null);
  const [complianceCompleteness, setComplianceCompleteness] =
    useState<ComplianceCompletenessPayload | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [licenseErrors, setLicenseErrors] = useState<Record<string, string>>({});
  const [showAllEntityTypes, setShowAllEntityTypes] = useState(false);
  const [optionalDrawerOpen, setOptionalDrawerOpen] = useState(false);

  const applyServerResponse = useCallback((res: Record<string, any>) => {
    const nextShared = (res?.sharedData || {}) as SharedBusinessData;
    const nextRequirements = (res?.complianceRequirements ||
      null) as ComplianceRequirementsPayload | null;
    const nextCompleteness = (res?.complianceCompleteness ||
      null) as ComplianceCompletenessPayload | null;
    const rawDetail = (res?.businessDetail || res?.details || {}) as Record<string, any>;

    setSharedData(nextShared);
    setComplianceRequirements(nextRequirements);
    setComplianceCompleteness(nextCompleteness);
    setBusinessDetail(hydrateBusinessDetail(rawDetail, nextRequirements, nextShared));
  }, []);

  const loadBusinessDetails = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return;
      try {
        setLoading(true);
        const response = (await apiRequest('/api/business-details/me', {
          method: 'GET',
          token,
          signal,
        })) as Record<string, any>;
        if (signal?.aborted) return;
        applyServerResponse(response);
      } catch (error) {
        if (isAbortError(error) || signal?.aborted) return;
        toast({
          title: 'Load Failed',
          description: (error as Error).message,
          variant: 'destructive',
        });
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [applyServerResponse, toast, token]
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadBusinessDetails(controller.signal);
    return () => controller.abort();
  }, [loadBusinessDetails]);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await loadBusinessDetails();
    setRefreshing(false);
  };

  const countryCode =
    complianceRequirements?.countryCode || sharedData.countryCode || 'IN';
  const isIndia = countryCode === 'IN';
  const jurisdiction = complianceRequirements?.jurisdictionProfile;

  const selectedEntityType =
    businessDetail.entityType || complianceRequirements?.entityType || DEFAULT_ENTITY_TYPE;
  const selectedGstStatus = businessDetail.gstStatus || DEFAULT_GST_STATUS;

  const activeEntityMeta = useMemo(() => {
    const list = complianceRequirements?.entityTypes || [];
    return (
      list.find((e) => e.value === selectedEntityType) ||
      list[0] || {
        value: selectedEntityType,
        label: 'Individual / Sole Proprietorship',
        requiresCorporateReg: false,
        corporateRegField: null,
        corporateRegLabel: null,
        corporateRegRegex: null,
        corporateRegFormatHint: null,
        corporateDocField: null,
        requiresAuthorizedSignatory: false,
        panFourthCharHint: 'P (Individual PAN)',
      }
    );
  }, [complianceRequirements?.entityTypes, selectedEntityType]);

  const activeGstMeta = useMemo(() => {
    const list = complianceRequirements?.gstStatusOptions || [];
    return list.find((g) => g.value === selectedGstStatus) || list[0];
  }, [complianceRequirements?.gstStatusOptions, selectedGstStatus]);

  const effectiveTierProfile = useMemo<TierProfile>(() => {
    const base: TierProfile = complianceRequirements?.tierProfile || {
      complianceTier: 'commercial_smb',
      tierLabel: 'Commercial & SMB Store',
      tierDescription:
        'Standard commercial compliance tailored to your business structure and catalog.',
      visibleCoreSections: [
        'personal_tax_identity',
        'gst_threshold_status',
        'premises_trade_licenses',
        ...(activeEntityMeta.requiresCorporateReg
          ? (['corporate_registration', 'authorized_signatory_ubo'] as const)
          : []),
      ],
      allowedEntityTypes: (complianceRequirements?.entityTypes || []).map((e) => e.value),
      allowEntityUpgradeToggle: false,
      defaultEntityType: DEFAULT_ENTITY_TYPE,
      resolvedEntityType: selectedEntityType,
      defaultGstStatus: DEFAULT_GST_STATUS,
      effectiveGstStatus: selectedGstStatus,
      requiredCoreFields: [
        'entityType',
        'legalEntityName',
        'dateOfIncorporationOrBirth',
        'panNumber',
        'gstStatus',
      ],
      optionalCoreFields: [
        'tradeOrBrandName',
        'registeredOfficeAddress',
        'udyamRegistrationNumber',
        'shopAndEstablishmentNumber',
        'municipalTradeLicenseNumber',
      ],
      hiddenCoreFields: activeEntityMeta.requiresCorporateReg
        ? []
        : [
            'cinOrLlpinOrRegNumber',
            'authorizedSignatoryName',
            'authorizedSignatoryPan',
            'authorizedSignatoryIdProofFileUrl',
            'boardResolutionFileUrl',
            'beneficialOwnerDeclared',
            'beneficialOwnerName',
          ],
      triggeredByTierRule: 'default',
    };

    const isCorporateEscalated = CORPORATE_ESCALATION_ENTITIES.has(selectedEntityType);
    const isPartnershipEscalated =
      selectedEntityType === 'partnership_firm' && base.complianceTier === 'individual_micro';

    if (isCorporateEscalated && base.complianceTier !== 'enterprise_regulated') {
      const nextRequired = [
        'entityType',
        'legalEntityName',
        'dateOfIncorporationOrBirth',
        'registeredOfficeAddress',
        'panNumber',
        'gstStatus',
        'shopAndEstablishmentNumber',
        'cinOrLlpinOrRegNumber',
        'authorizedSignatoryName',
        'authorizedSignatoryPan',
      ];
      if (selectedGstStatus === 'registered') nextRequired.push('gstin');
      else if (selectedGstStatus === 'exempt_intrastate_ecommerce') {
        nextRequired.push('gstEnrollmentId');
      }

      return {
        ...base,
        complianceTier: 'enterprise_regulated',
        tierLabel: 'Enterprise & Regulated Entity',
        tierDescription:
          'Full statutory, corporate, signatory, and premises compliance for registered corporate entities.',
        visibleCoreSections: [
          'personal_tax_identity',
          'gst_threshold_status',
          'corporate_registration',
          'premises_trade_licenses',
          'authorized_signatory_ubo',
        ],
        allowEntityUpgradeToggle: true,
        resolvedEntityType: selectedEntityType,
        effectiveGstStatus: selectedGstStatus,
        requiredCoreFields: nextRequired,
        optionalCoreFields: [
          'tradeOrBrandName',
          'udyamRegistrationNumber',
          'municipalTradeLicenseNumber',
        ],
        hiddenCoreFields: [],
      };
    }

    if (isPartnershipEscalated) {
      const nextRequired = [
        'entityType',
        'legalEntityName',
        'dateOfIncorporationOrBirth',
        'panNumber',
        'gstStatus',
        ...(activeEntityMeta.requiresCorporateReg
          ? ['cinOrLlpinOrRegNumber', 'authorizedSignatoryName', 'authorizedSignatoryPan']
          : []),
      ];
      if (selectedGstStatus === 'registered') nextRequired.push('gstin');
      else if (selectedGstStatus === 'exempt_intrastate_ecommerce') {
        nextRequired.push('gstEnrollmentId');
      }

      return {
        ...base,
        complianceTier: 'commercial_smb',
        tierLabel: 'Commercial & SMB Store',
        tierDescription:
          'Standard commercial compliance for partnership firms and registered commercial entities.',
        visibleCoreSections: [
          'personal_tax_identity',
          'gst_threshold_status',
          'premises_trade_licenses',
          ...(activeEntityMeta.requiresCorporateReg
            ? (['corporate_registration', 'authorized_signatory_ubo'] as const)
            : []),
        ],
        allowEntityUpgradeToggle: true,
        resolvedEntityType: selectedEntityType,
        effectiveGstStatus: selectedGstStatus,
        requiredCoreFields: nextRequired,
        optionalCoreFields: [
          'tradeOrBrandName',
          'registeredOfficeAddress',
          'udyamRegistrationNumber',
          'shopAndEstablishmentNumber',
          'municipalTradeLicenseNumber',
        ],
        hiddenCoreFields: [],
      };
    }

    return {
      ...base,
      resolvedEntityType: selectedEntityType,
      effectiveGstStatus: selectedGstStatus,
    };
  }, [
    activeEntityMeta.requiresCorporateReg,
    complianceRequirements?.entityTypes,
    complianceRequirements?.tierProfile,
    selectedEntityType,
    selectedGstStatus,
  ]);

  const visibleSectionsSet = useMemo(
    () => new Set(effectiveTierProfile.visibleCoreSections),
    [effectiveTierProfile.visibleCoreSections]
  );
  const hiddenFieldsSet = useMemo(
    () => new Set(effectiveTierProfile.hiddenCoreFields),
    [effectiveTierProfile.hiddenCoreFields]
  );
  const requiredFieldsSet = useMemo(
    () => new Set(effectiveTierProfile.requiredCoreFields),
    [effectiveTierProfile.requiredCoreFields]
  );
  const isIndividualMicro = effectiveTierProfile.complianceTier === 'individual_micro';

  const isFieldVisible = useCallback(
    (fieldKey: string) => !hiddenFieldsSet.has(fieldKey),
    [hiddenFieldsSet]
  );
  const isFieldRequired = useCallback(
    (fieldKey: string) => requiredFieldsSet.has(fieldKey),
    [requiredFieldsSet]
  );

  const visibleEntityTypeOptions = useMemo(() => {
    const allOptions = complianceRequirements?.entityTypes || [];
    if (
      showAllEntityTypes ||
      !isIndividualMicro ||
      !effectiveTierProfile.allowedEntityTypes.length
    ) {
      return allOptions;
    }
    const allowedSet = new Set([...effectiveTierProfile.allowedEntityTypes, selectedEntityType]);
    return allOptions.filter((opt) => allowedSet.has(opt.value));
  }, [
    complianceRequirements?.entityTypes,
    effectiveTierProfile.allowedEntityTypes,
    isIndividualMicro,
    selectedEntityType,
    showAllEntityTypes,
  ]);

  const updateCoreField = (key: string, rawValue: string) => {
    const value = UPPERCASE_CORE_KEYS.has(key) ? rawValue.toUpperCase() : rawValue;
    setBusinessDetail((prev) => {
      const next: BusinessDetailState = { ...prev, [key]: value };
      if (key === 'authorizedSignatoryName') {
        next.authorizedSignatory = { ...(prev.authorizedSignatory || {}), name: value };
      } else if (key === 'authorizedSignatoryPan') {
        next.authorizedSignatory = { ...(prev.authorizedSignatory || {}), pan: value };
      } else if (key === 'authorizedSignatoryIdProofFileUrl') {
        next.authorizedSignatory = { ...(prev.authorizedSignatory || {}), idProofFileUrl: value };
      }
      return next;
    });
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const updateSignatorySubField = <K extends keyof AuthorizedSignatoryState>(
    key: K,
    value: AuthorizedSignatoryState[K]
  ) => {
    setBusinessDetail((prev) => ({
      ...prev,
      ...(key === 'name' ? { authorizedSignatoryName: String(value || '') } : {}),
      ...(key === 'pan' ? { authorizedSignatoryPan: String(value || '').toUpperCase() } : {}),
      ...(key === 'idProofFileUrl'
        ? { authorizedSignatoryIdProofFileUrl: String(value || '') }
        : {}),
      authorizedSignatory: {
        ...(prev.authorizedSignatory || {}),
        [key]: key === 'pan' && typeof value === 'string' ? value.toUpperCase() : value,
      },
    }));
  };

  const updateLicenseEntry = (code: string, nextEntry: LicenseEntryState) => {
    setBusinessDetail((prev) => ({
      ...prev,
      licenses: {
        ...(prev.licenses || {}),
        [code]: nextEntry,
      },
    }));
    if (licenseErrors[code]) {
      setLicenseErrors((prev) => {
        const copy = { ...prev };
        delete copy[code];
        return copy;
      });
    }
  };

  const handleAddCertificate = () => {
    setBusinessDetail((prev) => ({
      ...prev,
      certificates: [
        ...(prev.certificates || []),
        {
          certificateName: '',
          providerName: '',
          licenseNumber: '',
          issueDate: '',
          expiryDate: '',
          noExpiry: false,
          documentStatus: 'Pending',
          fileName: '',
          fileType: 'pdf',
          fileUrl: '',
        },
      ],
    }));
  };

  const handleUpdateCertificate = (
    index: number,
    patch: Partial<AdditionalCertificateItem>
  ) => {
    setBusinessDetail((prev) => ({
      ...prev,
      certificates: (prev.certificates || []).map((cert, idx) =>
        idx === index ? { ...cert, ...patch } : cert
      ),
    }));
  };

  const handleRemoveCertificate = (index: number) => {
    setBusinessDetail((prev) => ({
      ...prev,
      certificates: (prev.certificates || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleUpdateDeclaration = (
    index: number,
    patch: Partial<CustomComplianceDeclaration>
  ) => {
    setBusinessDetail((prev) => ({
      ...prev,
      customComplianceDeclarations: (prev.customComplianceDeclarations || []).map((decl, idx) =>
        idx === index ? { ...decl, ...patch } : decl
      ),
    }));
  };

  const validateBeforeSave = (): boolean => {
    const nextFieldErrors: Record<string, string> = {};
    const nextLicenseErrors: Record<string, string> = {};

    if (!String(businessDetail.legalEntityName || '').trim()) {
      nextFieldErrors.legalEntityName = 'Legal Entity Name is required.';
    }

    const panVal = String(businessDetail.panNumber || '').trim();
    if (
      isFieldVisible('panNumber') &&
      panVal &&
      jurisdiction?.taxIdRegex &&
      !testPattern(jurisdiction.taxIdRegex, panVal)
    ) {
      nextFieldErrors.panNumber = `Expected format: ${jurisdiction.taxIdFormatHint}`;
    }

    const gstVal = String(businessDetail.gstin || '').trim();
    if (
      isFieldVisible('gstin') &&
      gstVal &&
      (!isIndia || selectedGstStatus === 'registered') &&
      jurisdiction?.indirectTaxRegex &&
      !testPattern(jurisdiction.indirectTaxRegex, gstVal)
    ) {
      nextFieldErrors.gstin = `Expected format: ${jurisdiction.indirectTaxFormatHint}`;
    }

    const udyamVal = String(businessDetail.udyamRegistrationNumber || '').trim();
    if (
      isFieldVisible('udyamRegistrationNumber') &&
      udyamVal &&
      jurisdiction?.msmeRegex &&
      !testPattern(jurisdiction.msmeRegex, udyamVal)
    ) {
      nextFieldErrors.udyamRegistrationNumber = `Expected format: ${jurisdiction.msmeFormatHint}`;
    }

    const corpVal = String(businessDetail.cinOrLlpinOrRegNumber || '').trim();
    if (
      visibleSectionsSet.has('corporate_registration') &&
      activeEntityMeta.requiresCorporateReg &&
      corpVal &&
      activeEntityMeta.corporateRegRegex &&
      !testPattern(activeEntityMeta.corporateRegRegex, corpVal)
    ) {
      nextFieldErrors.cinOrLlpinOrRegNumber = `Expected format: ${activeEntityMeta.corporateRegFormatHint}`;
    }

    const sigPanVal = String(
      businessDetail.authorizedSignatoryPan || businessDetail.authorizedSignatory?.pan || ''
    ).trim();
    if (
      visibleSectionsSet.has('authorized_signatory_ubo') &&
      activeEntityMeta.requiresAuthorizedSignatory &&
      sigPanVal &&
      jurisdiction?.taxIdRegex &&
      !testPattern(jurisdiction.taxIdRegex, sigPanVal)
    ) {
      nextFieldErrors.authorizedSignatoryPan = `Expected format: ${jurisdiction.taxIdFormatHint}`;
    }

    const allItems: ComplianceLicenseItem[] = [
      ...(complianceRequirements?.requiredItems || []),
      ...(complianceRequirements?.recommendedItems || []),
    ];

    allItems.forEach((item) => {
      const entry = businessDetail.licenses?.[item.code];
      const num = String(entry?.licenseNumber || '').trim();
      if (num && item.regex && !testPattern(item.regex, num)) {
        nextLicenseErrors[item.code] = `Expected format: ${item.formatHint || item.regex}`;
      }
    });

    const certs = businessDetail.certificates || [];
    for (let i = 0; i < certs.length; i += 1) {
      const cert = certs[i];
      if ((cert.fileUrl || cert.fileName) && (!cert.certificateName?.trim() || !cert.providerName?.trim())) {
        nextFieldErrors[`certificate_${i}`] =
          'Certificate Name and Issuing Provider are required when attaching a document.';
      }
    }

    setFieldErrors(nextFieldErrors);
    setLicenseErrors(nextLicenseErrors);

    if (Object.keys(nextFieldErrors).length > 0 || Object.keys(nextLicenseErrors).length > 0) {
      toast({
        title: 'Validation Failed',
        description: 'Please fix the highlighted format or required-field errors before saving.',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const buildSavePayload = (): Record<string, unknown> => {
    const cleanOptionalUrl = (url?: string) => {
      const trimmed = String(url || '').trim();
      return trimmed || undefined;
    };

    const cleanedLicenses: Record<string, LicenseEntryState> = {};
    Object.entries(businessDetail.licenses || {}).forEach(([code, entry]) => {
      if (!entry) return;
      const hasAnyValue = Boolean(
        entry.licenseNumber?.trim() ||
          entry.issuingAuthority?.trim() ||
          entry.issueDate?.trim() ||
          entry.expiryDate?.trim() ||
          entry.noExpiry ||
          entry.fileUrl?.trim() ||
          entry.notes?.trim()
      );
      if (!hasAnyValue) return;

      cleanedLicenses[code] = {
        ...(entry.licenseNumber?.trim() ? { licenseNumber: entry.licenseNumber.trim() } : {}),
        ...(entry.issuingAuthority?.trim()
          ? { issuingAuthority: entry.issuingAuthority.trim() }
          : {}),
        ...(entry.issueDate?.trim() ? { issueDate: entry.issueDate.trim() } : {}),
        ...(entry.expiryDate?.trim() && !entry.noExpiry
          ? { expiryDate: entry.expiryDate.trim() }
          : {}),
        ...(entry.noExpiry ? { noExpiry: true } : {}),
        ...(entry.fileUrl?.trim()
          ? {
              fileUrl: entry.fileUrl.trim(),
              fileName: entry.fileName?.trim() || inferFileNameFromUrl(entry.fileUrl, code),
              fileType: entry.fileType || inferFileTypeFromUrl(entry.fileUrl),
            }
          : {}),
        ...(entry.verificationStatus ? { verificationStatus: entry.verificationStatus } : {}),
        ...(entry.notes?.trim() ? { notes: entry.notes.trim() } : {}),
      };
    });

    const cleanedCertificates = (businessDetail.certificates || [])
      .filter((c) => Boolean(c.certificateName?.trim() || c.fileUrl?.trim()))
      .map((c) => ({
        certificateName: c.certificateName.trim(),
        providerName: c.providerName.trim(),
        ...(c.complianceCode?.trim() ? { complianceCode: c.complianceCode.trim() } : {}),
        ...(c.licenseNumber?.trim() ? { licenseNumber: c.licenseNumber.trim() } : {}),
        ...(c.issueDate?.trim() ? { issueDate: c.issueDate.trim() } : {}),
        ...(c.expiryDate?.trim() && !c.noExpiry ? { expiryDate: c.expiryDate.trim() } : {}),
        ...(c.noExpiry ? { noExpiry: true } : {}),
        ...(c.documentStatus ? { documentStatus: c.documentStatus } : {}),
        ...(c.fileUrl?.trim()
          ? {
              fileUrl: c.fileUrl.trim(),
              fileName: c.fileName?.trim() || inferFileNameFromUrl(c.fileUrl, 'certificate'),
              fileType: c.fileType || inferFileTypeFromUrl(c.fileUrl),
            }
          : {}),
      }));

    const sig = businessDetail.authorizedSignatory || {};
    const sigName = String(businessDetail.authorizedSignatoryName || sig.name || '').trim();
    const sigPan = String(businessDetail.authorizedSignatoryPan || sig.pan || '').trim();
    const sigIdDoc = cleanOptionalUrl(
      businessDetail.authorizedSignatoryIdProofFileUrl || sig.idProofFileUrl
    );

    const showCorporateInPayload =
      visibleSectionsSet.has('corporate_registration') && activeEntityMeta.requiresCorporateReg;
    const showSignatoryInPayload =
      visibleSectionsSet.has('authorized_signatory_ubo') &&
      activeEntityMeta.requiresAuthorizedSignatory;

    const payload: Record<string, unknown> = {
      entityType: selectedEntityType,
      legalEntityName: String(businessDetail.legalEntityName || '').trim(),
      ...(isFieldVisible('tradeOrBrandName')
        ? { tradeOrBrandName: String(businessDetail.tradeOrBrandName || '').trim() }
        : {}),
      dateOfIncorporationOrBirth: String(businessDetail.dateOfIncorporationOrBirth || '').trim(),
      ...(isFieldVisible('registeredOfficeAddress')
        ? { registeredOfficeAddress: String(businessDetail.registeredOfficeAddress || '').trim() }
        : {}),
      panNumber: String(businessDetail.panNumber || '').trim(),
      gstStatus: selectedGstStatus,
      ...(selectedGstStatus === 'registered' || !isIndia
        ? {
            gstin: String(businessDetail.gstin || '').trim(),
            gstCertificateFileUrl: cleanOptionalUrl(businessDetail.gstCertificateFileUrl),
          }
        : {}),
      ...(selectedGstStatus === 'exempt_intrastate_ecommerce' && isIndia
        ? { gstEnrollmentId: String(businessDetail.gstEnrollmentId || '').trim() }
        : {}),
      ...(showCorporateInPayload
        ? {
            cinOrLlpinOrRegNumber: String(businessDetail.cinOrLlpinOrRegNumber || '').trim(),
            certificateOfIncorporationFileUrl: cleanOptionalUrl(
              businessDetail.certificateOfIncorporationFileUrl
            ),
            llpAgreementOrIncorporationFileUrl: cleanOptionalUrl(
              businessDetail.llpAgreementOrIncorporationFileUrl
            ),
            partnershipDeedFileUrl: cleanOptionalUrl(businessDetail.partnershipDeedFileUrl),
            registrationCertificateFileUrl: cleanOptionalUrl(
              businessDetail.registrationCertificateFileUrl
            ),
          }
        : {}),
      ...(isFieldVisible('udyamRegistrationNumber')
        ? {
            udyamRegistrationNumber: String(businessDetail.udyamRegistrationNumber || '').trim(),
            udyamCertificateFileUrl: cleanOptionalUrl(businessDetail.udyamCertificateFileUrl),
          }
        : {}),
      ...(isFieldVisible('shopAndEstablishmentNumber')
        ? {
            shopAndEstablishmentNumber: String(
              businessDetail.shopAndEstablishmentNumber || ''
            ).trim(),
            shopActCertificateFileUrl: cleanOptionalUrl(businessDetail.shopActCertificateFileUrl),
          }
        : {}),
      ...(isFieldVisible('municipalTradeLicenseNumber')
        ? {
            municipalTradeLicenseNumber: String(
              businessDetail.municipalTradeLicenseNumber || ''
            ).trim(),
            tradeLicenseFileUrl: cleanOptionalUrl(businessDetail.tradeLicenseFileUrl),
          }
        : {}),
      panCardFileUrl: cleanOptionalUrl(businessDetail.panCardFileUrl),
      ...(showSignatoryInPayload
        ? {
            authorizedSignatoryName: sigName,
            authorizedSignatoryPan: sigPan,
            ...(sigIdDoc ? { authorizedSignatoryIdProofFileUrl: sigIdDoc } : {}),
            authorizedSignatory: {
              name: sigName,
              designation: String(sig.designation || '').trim(),
              pan: sigPan,
              ...(sigIdDoc ? { idProofFileUrl: sigIdDoc } : {}),
              ...(cleanOptionalUrl(sig.boardResolutionFileUrl)
                ? { boardResolutionFileUrl: cleanOptionalUrl(sig.boardResolutionFileUrl) }
                : {}),
              beneficialOwnerDeclared: Boolean(sig.beneficialOwnerDeclared),
              beneficialOwnerName: String(sig.beneficialOwnerName || '').trim(),
            },
          }
        : {}),
      licenses: cleanedLicenses,
      certificates: cleanedCertificates,
      customComplianceDeclarations: (businessDetail.customComplianceDeclarations || []).map(
        (d) => ({
          term: d.term,
          hasApplicableLicense: Boolean(d.hasApplicableLicense),
          notes: String(d.notes || '').trim(),
          ...(cleanOptionalUrl(d.certificateFileUrl)
            ? { certificateFileUrl: cleanOptionalUrl(d.certificateFileUrl) }
            : {}),
        })
      ),
    };

    return payload;
  };

  const handleSave = async () => {
    if (!token || !validateBeforeSave()) return;

    try {
      setSaving(true);
      const response = (await apiRequest('/api/business-details/me', {
        method: 'PUT',
        token,
        body: buildSavePayload(),
      })) as Record<string, any>;

      applyServerResponse(response);
      toast({
        title: 'Saved',
        description: 'Business legal & compliance details updated successfully.',
      });
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const requiredItems = complianceRequirements?.requiredItems || [];
  const recommendedItems = complianceRequirements?.recommendedItems || [];
  const customTaxonomyMatches = complianceRequirements?.customTaxonomyMatches || [];
  const unmappedCustomTerms = complianceRequirements?.unmappedCustomTerms || [];

  const categoriesList = normalizeTaxonomyValues(sharedData.categories);
  const subcategoriesList = normalizeTaxonomyValues(sharedData.subcategories);

  const corpDocField =
    (activeEntityMeta.corporateDocField as keyof BusinessDetailState | null) ||
    'certificateOfIncorporationFileUrl';

  return (
    <>
      <Helmet>
        <title>Business Details &amp; Compliance - OpenedTrade Seller Hub</title>
      </Helmet>

      <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">
        <PageHeader
          title="Business Details & Legal Compliance"
          subtitle="Dynamic statutory, tax, organizational, and category-specific licensing tailored to your business structure and catalog."
          variant="simple"
          onRefresh={handleRefresh}
          isRefreshing={refreshing || loading}
          refreshLabel={refreshing ? 'Refreshing...' : 'Refresh'}
        />

        {/* Compliance Readiness Bar */}
        {complianceCompleteness && (
          <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-white to-orange-50/70 p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-amber-600" aria-hidden="true" />
                  <h2 className="text-base font-bold text-slate-900">Compliance Readiness</h2>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-900">
                    {complianceCompleteness.percentage}%
                  </span>
                </div>
                <p className="text-xs text-slate-600 sm:text-sm">
                  <span className="font-semibold text-slate-900">
                    {complianceCompleteness.completedRequired} of{' '}
                    {complianceCompleteness.totalRequired}
                  </span>{' '}
                  required entity, tax, and category statutory items completed.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {complianceCompleteness.expiredCodes.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    {complianceCompleteness.expiredCodes.length} expired
                  </span>
                )}
                {complianceCompleteness.expiringSoonCodes.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {complianceCompleteness.expiringSoonCodes.length} expiring within 30 days
                  </span>
                )}
              </div>
            </div>

            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, complianceCompleteness.percentage))}%` }}
              />
            </div>

            {complianceCompleteness.missingCodes.length > 0 && (
              <p className="mt-2.5 text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Missing required items:</span>{' '}
                {complianceCompleteness.missingCodes.join(', ')}
              </p>
            )}
          </div>
        )}

        {/* Current Profile & Shop Context (Read-Only Reference) */}
        <div className="rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Current Profile &amp; Storefront Context
              </h2>
              <p className="text-xs text-slate-500">
                Read-only context synced from Profile Information and Space/Shop Information.
              </p>
            </div>
            <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700">
              Jurisdiction: {jurisdiction?.countryName || countryCode}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">Personal Seller Name</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {sharedData.seller_full_name || '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">Storefront / Space Name</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">
                {sharedData.shop_name || '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">Space Type</p>
              <p className="mt-0.5 text-sm font-semibold capitalize text-slate-900">
                {(sharedData.shop_type || 'goods').replace(/_/g, ' ')}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-xs text-slate-500">Business Email / Phone</p>
              <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                {sharedData.shop_business_email || sharedData.businessContactEmail || '—'} •{' '}
                {sharedData.shop_business_phone || sharedData.businessContactPhone || '—'}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 lg:col-span-2">
              <p className="text-xs text-slate-500">Business Address</p>
              <p className="mt-0.5 text-sm font-medium text-slate-900">
                {sharedData.businessAddress || sharedData.residentialAddress || '—'}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5">
              <p className="mb-1.5 text-xs font-semibold text-slate-600">
                Active Categories ({categoriesList.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {categoriesList.length > 0 ? (
                  categoriesList.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-900"
                    >
                      {cat.replace(/_/g, ' ')}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No categories found</span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3.5">
              <p className="mb-1.5 text-xs font-semibold text-slate-600">
                Active Subcategories ({subcategoriesList.length})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {subcategoriesList.length > 0 ? (
                  subcategoriesList.map((sub) => (
                    <span
                      key={sub}
                      className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-emerald-900"
                    >
                      {sub.replace(/_/g, ' ')}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">No subcategories found</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Core Legal Entity, Tax & Organizational Details */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Building2 className="h-5 w-5 text-amber-500" aria-hidden="true" />
                {isIndividualMicro
                  ? '1. Personal Identity & Tax Compliance'
                  : '1. Core Legal Entity, Tax & Organizational Details'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {effectiveTierProfile.tierDescription}
              </p>
            </div>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
                isIndividualMicro
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : effectiveTierProfile.complianceTier === 'commercial_smb'
                    ? 'border-amber-200 bg-amber-50 text-amber-900'
                    : 'border-slate-300 bg-slate-100 text-slate-800'
              )}
            >
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {effectiveTierProfile.tierLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <FormSelect
                label="Business Entity Type *"
                value={selectedEntityType}
                onChange={(e) =>
                  updateCoreField(
                    'entityType',
                    Array.isArray(e.target.value) ? e.target.value[0] || '' : e.target.value
                  )
                }
                disabled={loading || saving}
                options={visibleEntityTypeOptions.map((opt) => ({
                  value: opt.value,
                  label: opt.label,
                }))}
              />
              <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>
                  Expected PAN 4th character:{' '}
                  <span className="font-semibold">{activeEntityMeta.panFourthCharHint}</span>
                </span>
                {effectiveTierProfile.allowEntityUpgradeToggle && (
                  <button
                    type="button"
                    onClick={() => setShowAllEntityTypes((prev) => !prev)}
                    className="font-semibold text-amber-700 underline decoration-amber-400 underline-offset-2 hover:text-amber-800"
                  >
                    {showAllEntityTypes
                      ? 'Show standard individual options'
                      : 'Registered as Partnership / LLP / Pvt Ltd? Switch'}
                  </button>
                )}
              </div>
            </div>

            <div>
              <FormInput
                label={
                  isIndividualMicro
                    ? 'Full Legal Name (As per PAN) *'
                    : 'Legal Entity Name (As per PAN / COI) *'
                }
                value={String(businessDetail.legalEntityName || '')}
                onChange={(e) => updateCoreField('legalEntityName', e.target.value)}
                disabled={loading || saving}
                placeholder={
                  isIndividualMicro
                    ? 'Exact full name as printed on your PAN card'
                    : 'Official registered legal name'
                }
              />
              {fieldErrors.legalEntityName && (
                <p className="mt-1 text-xs text-rose-600" role="alert">
                  {fieldErrors.legalEntityName}
                </p>
              )}
            </div>

            {isFieldVisible('tradeOrBrandName') && (
              <FormInput
                label="Trade / DBA Brand Name"
                value={String(businessDetail.tradeOrBrandName || '')}
                onChange={(e) => updateCoreField('tradeOrBrandName', e.target.value)}
                disabled={loading || saving}
                placeholder="Optional if different from Legal Entity Name"
              />
            )}

            <CalendarSelect
              mode="date"
              label={
                activeEntityMeta.requiresCorporateReg
                  ? 'Date of Incorporation *'
                  : 'Date of Birth (Proprietor) *'
              }
              minDate="1900-01-01"
              maxDate={new Date().toISOString().split('T')[0]}
              value={String(businessDetail.dateOfIncorporationOrBirth || '')}
              onChange={(nextDate) => updateCoreField('dateOfIncorporationOrBirth', nextDate)}
              disabled={loading || saving}
            />

            {isFieldVisible('registeredOfficeAddress') && (
              <div className="md:col-span-2">
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Registered Office / Statutory Address
                  {isFieldRequired('registeredOfficeAddress') && (
                    <span className="ml-1 text-destructive">*</span>
                  )}
                </label>
                <textarea
                  rows={2}
                  value={String(businessDetail.registeredOfficeAddress || '')}
                  onChange={(e) => updateCoreField('registeredOfficeAddress', e.target.value)}
                  disabled={loading || saving}
                  placeholder="Official address on GST / MCA / Shop Act records (leave synced with Business Address if same)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-400/30 disabled:bg-slate-50"
                />
              </div>
            )}
          </div>

          {/* Tax IDs (PAN & GST / Jurisdiction Tax) */}
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Tax &amp; GST Compliance ({jurisdiction?.countryName || countryCode})
            </h3>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <FormInput
                  label={`${jurisdiction?.taxIdLabel || 'PAN (Permanent Account Number)'} *`}
                  value={String(businessDetail.panNumber || '')}
                  onChange={(e) => updateCoreField('panNumber', e.target.value)}
                  disabled={loading || saving}
                  placeholder={jurisdiction?.taxIdFormatHint || 'ABCDE1234F'}
                />
                {jurisdiction?.taxIdFormatHint && (
                  <p className="text-[11px] text-slate-500">
                    Format: {jurisdiction.taxIdFormatHint}
                  </p>
                )}
                {fieldErrors.panNumber && (
                  <p className="text-xs text-rose-600" role="alert">
                    {fieldErrors.panNumber}
                  </p>
                )}
                <FileUploadField
                  label="PAN / Tax ID Document"
                  accept=".pdf,image/*"
                  disabled={loading || saving}
                  uploadFolder="openedtrade/sellers/business_docs"
                  value={String(businessDetail.panCardFileUrl || '')}
                  previewUrl={businessDetail.panCardFileUrl || undefined}
                  buttonLabel="Upload PAN / Tax ID"
                  onChange={(url) =>
                    updateCoreField(
                      'panCardFileUrl',
                      typeof url === 'string' ? url : Array.isArray(url) ? url[0] || '' : ''
                    )
                  }
                  onRemove={() => updateCoreField('panCardFileUrl', '')}
                  onError={(err) =>
                    toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                  }
                />
              </div>

              <div className="space-y-3">
                {isIndia && (
                  <div>
                    <FormSelect
                      label="GST Compliance Status *"
                      value={selectedGstStatus}
                      onChange={(e) =>
                        updateCoreField(
                          'gstStatus',
                          Array.isArray(e.target.value) ? e.target.value[0] || '' : e.target.value
                        )
                      }
                      disabled={loading || saving}
                      options={(complianceRequirements?.gstStatusOptions || []).map((opt) => ({
                        value: opt.value,
                        label: opt.label,
                      }))}
                    />
                    {activeGstMeta?.instructorNote && (
                      <div className="mt-2 rounded-xl border border-amber-200/70 bg-amber-50/70 p-2.5 text-xs text-amber-950">
                        <span className="font-semibold">Legal Instructor:</span>{' '}
                        {activeGstMeta.instructorNote}
                      </div>
                    )}
                  </div>
                )}

                {(!isIndia || selectedGstStatus === 'registered') && (
                  <>
                    <FormInput
                      label={`${jurisdiction?.indirectTaxLabel || 'GSTIN'} ${isIndia ? '*' : ''}`}
                      value={String(businessDetail.gstin || '')}
                      onChange={(e) => updateCoreField('gstin', e.target.value)}
                      disabled={loading || saving}
                      placeholder={jurisdiction?.indirectTaxFormatHint || '07AAAAA0000A1Z5'}
                    />
                    {jurisdiction?.indirectTaxFormatHint && (
                      <p className="text-[11px] text-slate-500">
                        Format: {jurisdiction.indirectTaxFormatHint}
                      </p>
                    )}
                    {fieldErrors.gstin && (
                      <p className="text-xs text-rose-600" role="alert">
                        {fieldErrors.gstin}
                      </p>
                    )}
                    <FileUploadField
                      label="GST / Indirect Tax Certificate"
                      accept=".pdf,image/*"
                      disabled={loading || saving}
                      uploadFolder="openedtrade/sellers/business_docs"
                      value={String(businessDetail.gstCertificateFileUrl || '')}
                      previewUrl={businessDetail.gstCertificateFileUrl || undefined}
                      buttonLabel="Upload GST Certificate"
                      onChange={(url) =>
                        updateCoreField(
                          'gstCertificateFileUrl',
                          typeof url === 'string' ? url : Array.isArray(url) ? url[0] || '' : ''
                        )
                      }
                      onRemove={() => updateCoreField('gstCertificateFileUrl', '')}
                      onError={(err) =>
                        toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                      }
                    />
                  </>
                )}

                {isIndia && selectedGstStatus === 'exempt_intrastate_ecommerce' && (
                  <div>
                    <FormInput
                      label="GST Portal Enrolment ID (Sec 23(2) / Notif. 34/2023) *"
                      value={String(businessDetail.gstEnrollmentId || '')}
                      onChange={(e) => updateCoreField('gstEnrollmentId', e.target.value)}
                      disabled={loading || saving}
                      placeholder="15-char GST Common Portal Enrolment ID"
                    />
                    <p className="mt-1 text-[11px] text-slate-500">
                      Valid only for intra-state goods supply below ₹40L turnover.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Incorporation & Organizational Registrations (Commercial / Enterprise) */}
          {((visibleSectionsSet.has('corporate_registration') &&
            activeEntityMeta.requiresCorporateReg) ||
            (visibleSectionsSet.has('premises_trade_licenses') && !isIndividualMicro)) && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {visibleSectionsSet.has('corporate_registration') &&
                activeEntityMeta.requiresCorporateReg && (
                  <div className="space-y-3 rounded-2xl border border-amber-200/70 bg-amber-50/40 p-4 md:col-span-2">
                    <h4 className="text-sm font-bold text-slate-900">
                      Corporate / Entity Incorporation Proof ({activeEntityMeta.label})
                    </h4>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <FormInput
                          label={`${activeEntityMeta.corporateRegLabel || 'Registration Number'} *`}
                          value={String(businessDetail.cinOrLlpinOrRegNumber || '')}
                          onChange={(e) => updateCoreField('cinOrLlpinOrRegNumber', e.target.value)}
                          disabled={loading || saving}
                          placeholder={
                            activeEntityMeta.corporateRegFormatHint || 'Enter registration ID'
                          }
                        />
                        {activeEntityMeta.corporateRegFormatHint && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            Format: {activeEntityMeta.corporateRegFormatHint}
                          </p>
                        )}
                        {fieldErrors.cinOrLlpinOrRegNumber && (
                          <p className="mt-1 text-xs text-rose-600" role="alert">
                            {fieldErrors.cinOrLlpinOrRegNumber}
                          </p>
                        )}
                      </div>

                      <FileUploadField
                        label="Incorporation / Partnership / Registration Certificate"
                        accept=".pdf,image/*"
                        disabled={loading || saving}
                        uploadFolder="openedtrade/sellers/business_docs"
                        value={String(businessDetail[corpDocField] || '')}
                        previewUrl={String(businessDetail[corpDocField] || '') || undefined}
                        buttonLabel="Upload Entity Certificate"
                        onChange={(url) =>
                          updateCoreField(
                            String(corpDocField),
                            typeof url === 'string'
                              ? url
                              : Array.isArray(url)
                                ? url[0] || ''
                                : ''
                          )
                        }
                        onRemove={() => updateCoreField(String(corpDocField), '')}
                        onError={(err) =>
                          toast({
                            title: 'Upload Error',
                            description: err,
                            variant: 'destructive',
                          })
                        }
                      />
                    </div>
                  </div>
                )}

              {visibleSectionsSet.has('premises_trade_licenses') &&
                !isIndividualMicro &&
                isFieldVisible('udyamRegistrationNumber') && (
                  <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <FormInput
                      label={jurisdiction?.msmeLabel || 'Udyam / MSME Registration Number'}
                      value={String(businessDetail.udyamRegistrationNumber || '')}
                      onChange={(e) => updateCoreField('udyamRegistrationNumber', e.target.value)}
                      disabled={loading || saving}
                      placeholder={jurisdiction?.msmeFormatHint || 'UDYAM-XX-00-0000000'}
                    />
                    {fieldErrors.udyamRegistrationNumber && (
                      <p className="text-xs text-rose-600" role="alert">
                        {fieldErrors.udyamRegistrationNumber}
                      </p>
                    )}
                    <FileUploadField
                      label="Udyam / MSME Certificate (Optional)"
                      accept=".pdf,image/*"
                      disabled={loading || saving}
                      uploadFolder="openedtrade/sellers/business_docs"
                      value={String(businessDetail.udyamCertificateFileUrl || '')}
                      previewUrl={businessDetail.udyamCertificateFileUrl || undefined}
                      buttonLabel="Upload Udyam Certificate"
                      onChange={(url) =>
                        updateCoreField(
                          'udyamCertificateFileUrl',
                          typeof url === 'string'
                            ? url
                            : Array.isArray(url)
                              ? url[0] || ''
                              : ''
                        )
                      }
                      onRemove={() => updateCoreField('udyamCertificateFileUrl', '')}
                      onError={(err) =>
                        toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                      }
                    />
                  </div>
                )}

              {visibleSectionsSet.has('premises_trade_licenses') &&
                !isIndividualMicro &&
                isFieldVisible('shopAndEstablishmentNumber') && (
                  <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4">
                    <FormInput
                      label={`Shop & Establishment Registration No. (Gumasta / Labour Act)${isFieldRequired('shopAndEstablishmentNumber') ? ' *' : ''}`}
                      value={String(businessDetail.shopAndEstablishmentNumber || '')}
                      onChange={(e) => updateCoreField('shopAndEstablishmentNumber', e.target.value)}
                      disabled={loading || saving}
                      placeholder="State Labour Dept Registration No."
                    />
                    <FileUploadField
                      label="Shop & Establishment Certificate"
                      accept=".pdf,image/*"
                      disabled={loading || saving}
                      uploadFolder="openedtrade/sellers/business_docs"
                      value={String(businessDetail.shopActCertificateFileUrl || '')}
                      previewUrl={businessDetail.shopActCertificateFileUrl || undefined}
                      buttonLabel="Upload Shop Act Certificate"
                      onChange={(url) =>
                        updateCoreField(
                          'shopActCertificateFileUrl',
                          typeof url === 'string'
                            ? url
                            : Array.isArray(url)
                              ? url[0] || ''
                              : ''
                        )
                      }
                      onRemove={() => updateCoreField('shopActCertificateFileUrl', '')}
                      onError={(err) =>
                        toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                      }
                    />
                  </div>
                )}

              {visibleSectionsSet.has('premises_trade_licenses') &&
                !isIndividualMicro &&
                isFieldVisible('municipalTradeLicenseNumber') && (
                  <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 md:col-span-2">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <FormInput
                        label={`Municipal Trade License Number${isFieldRequired('municipalTradeLicenseNumber') ? ' *' : ''}`}
                        value={String(businessDetail.municipalTradeLicenseNumber || '')}
                        onChange={(e) =>
                          updateCoreField('municipalTradeLicenseNumber', e.target.value)
                        }
                        disabled={loading || saving}
                        placeholder="Municipal Corporation Trade License No."
                      />
                      <FileUploadField
                        label="Municipal Trade License Document"
                        accept=".pdf,image/*"
                        disabled={loading || saving}
                        uploadFolder="openedtrade/sellers/business_docs"
                        value={String(businessDetail.tradeLicenseFileUrl || '')}
                        previewUrl={businessDetail.tradeLicenseFileUrl || undefined}
                        buttonLabel="Upload Trade License"
                        onChange={(url) =>
                          updateCoreField(
                            'tradeLicenseFileUrl',
                            typeof url === 'string'
                              ? url
                              : Array.isArray(url)
                                ? url[0] || ''
                                : ''
                          )
                        }
                        onRemove={() => updateCoreField('tradeLicenseFileUrl', '')}
                        onError={(err) =>
                          toast({
                            title: 'Upload Error',
                            description: err,
                            variant: 'destructive',
                          })
                        }
                      />
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* Optional Micro-Business Registrations Drawer (Collapsed by default for individual_micro) */}
          {isIndividualMicro &&
            (isFieldVisible('udyamRegistrationNumber') ||
              isFieldVisible('shopAndEstablishmentNumber')) && (
              <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50">
                <button
                  type="button"
                  onClick={() => setOptionalDrawerOpen((prev) => !prev)}
                  aria-expanded={optionalDrawerOpen}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-slate-100/70"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      Optional Micro-Business Registrations
                    </p>
                    <p className="text-xs text-slate-500">
                      Add Udyam / MSME or Shop Act (Gumasta) only if you rent a dedicated shop or hire staff. Not required for 100% readiness.
                    </p>
                  </div>
                  {optionalDrawerOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                  )}
                </button>

                {optionalDrawerOpen && (
                  <div className="grid grid-cols-1 gap-4 border-t border-slate-200/80 p-4 md:grid-cols-2">
                    {isFieldVisible('udyamRegistrationNumber') && (
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                        <FormInput
                          label={`${jurisdiction?.msmeLabel || 'Udyam / MSME Registration Number'} (Optional)`}
                          value={String(businessDetail.udyamRegistrationNumber || '')}
                          onChange={(e) =>
                            updateCoreField('udyamRegistrationNumber', e.target.value)
                          }
                          disabled={loading || saving}
                          placeholder={jurisdiction?.msmeFormatHint || 'UDYAM-XX-00-0000000'}
                        />
                        {fieldErrors.udyamRegistrationNumber && (
                          <p className="text-xs text-rose-600" role="alert">
                            {fieldErrors.udyamRegistrationNumber}
                          </p>
                        )}
                        <FileUploadField
                          label="Udyam / MSME Certificate (Optional)"
                          accept=".pdf,image/*"
                          disabled={loading || saving}
                          uploadFolder="openedtrade/sellers/business_docs"
                          value={String(businessDetail.udyamCertificateFileUrl || '')}
                          previewUrl={businessDetail.udyamCertificateFileUrl || undefined}
                          buttonLabel="Upload Udyam Certificate"
                          onChange={(url) =>
                            updateCoreField(
                              'udyamCertificateFileUrl',
                              typeof url === 'string'
                                ? url
                                : Array.isArray(url)
                                  ? url[0] || ''
                                  : ''
                            )
                          }
                          onRemove={() => updateCoreField('udyamCertificateFileUrl', '')}
                          onError={(err) =>
                            toast({
                              title: 'Upload Error',
                              description: err,
                              variant: 'destructive',
                            })
                          }
                        />
                      </div>
                    )}

                    {isFieldVisible('shopAndEstablishmentNumber') && (
                      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                        <FormInput
                          label="Shop & Establishment (Gumasta) — Optional"
                          value={String(businessDetail.shopAndEstablishmentNumber || '')}
                          onChange={(e) =>
                            updateCoreField('shopAndEstablishmentNumber', e.target.value)
                          }
                          disabled={loading || saving}
                          placeholder="Only if you rent a commercial shop or hire staff"
                        />
                        <FileUploadField
                          label="Shop & Establishment Certificate (Optional)"
                          accept=".pdf,image/*"
                          disabled={loading || saving}
                          uploadFolder="openedtrade/sellers/business_docs"
                          value={String(businessDetail.shopActCertificateFileUrl || '')}
                          previewUrl={businessDetail.shopActCertificateFileUrl || undefined}
                          buttonLabel="Upload Shop Act Certificate"
                          onChange={(url) =>
                            updateCoreField(
                              'shopActCertificateFileUrl',
                              typeof url === 'string'
                                ? url
                                : Array.isArray(url)
                                  ? url[0] || ''
                                  : ''
                            )
                          }
                          onRemove={() => updateCoreField('shopActCertificateFileUrl', '')}
                          onError={(err) =>
                            toast({
                              title: 'Upload Error',
                              description: err,
                              variant: 'destructive',
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

          {/* Authorized Signatory & Beneficial Owner (for Non-Individual Entities) */}
          {visibleSectionsSet.has('authorized_signatory_ubo') &&
            activeEntityMeta.requiresAuthorizedSignatory && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900">
                  Authorized Signatory &amp; Beneficial Owner (UBO) KYC
                </h3>
                <p className="text-xs text-slate-500">
                  Required under PMLA / RBI KYC norms for Companies, LLPs, Partnerships, and Trusts.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <FormInput
                  label="Authorized Signatory Full Name *"
                  value={String(businessDetail.authorizedSignatoryName || '')}
                  onChange={(e) => updateCoreField('authorizedSignatoryName', e.target.value)}
                  disabled={loading || saving}
                  placeholder="Director / Managing Partner"
                />

                <FormInput
                  label="Signatory Designation"
                  value={String(businessDetail.authorizedSignatory?.designation || '')}
                  onChange={(e) => updateSignatorySubField('designation', e.target.value)}
                  disabled={loading || saving}
                  placeholder="e.g. Director, Designated Partner"
                />

                <div>
                  <FormInput
                    label={`Signatory ${jurisdiction?.taxIdLabel || 'PAN'} ${isIndia ? '*' : ''}`}
                    value={String(businessDetail.authorizedSignatoryPan || '')}
                    onChange={(e) => updateCoreField('authorizedSignatoryPan', e.target.value)}
                    disabled={loading || saving}
                    placeholder={jurisdiction?.taxIdFormatHint || 'ABCDE1234F'}
                  />
                  {fieldErrors.authorizedSignatoryPan && (
                    <p className="mt-1 text-xs text-rose-600" role="alert">
                      {fieldErrors.authorizedSignatoryPan}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FileUploadField
                  label="Authorized Signatory ID Proof (PAN / Passport / Aadhaar)"
                  accept=".pdf,image/*"
                  disabled={loading || saving}
                  uploadFolder="openedtrade/sellers/business_docs"
                  value={String(businessDetail.authorizedSignatoryIdProofFileUrl || '')}
                  previewUrl={businessDetail.authorizedSignatoryIdProofFileUrl || undefined}
                  buttonLabel="Upload Signatory ID"
                  onChange={(url) =>
                    updateCoreField(
                      'authorizedSignatoryIdProofFileUrl',
                      typeof url === 'string' ? url : Array.isArray(url) ? url[0] || '' : ''
                    )
                  }
                  onRemove={() => updateCoreField('authorizedSignatoryIdProofFileUrl', '')}
                  onError={(err) =>
                    toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                  }
                />

                <FileUploadField
                  label="Board Resolution / Letter of Authorization"
                  accept=".pdf,image/*"
                  disabled={loading || saving}
                  uploadFolder="openedtrade/sellers/business_docs"
                  value={String(businessDetail.authorizedSignatory?.boardResolutionFileUrl || '')}
                  previewUrl={
                    businessDetail.authorizedSignatory?.boardResolutionFileUrl || undefined
                  }
                  buttonLabel="Upload Authorization Letter"
                  onChange={(url) =>
                    updateSignatorySubField(
                      'boardResolutionFileUrl',
                      typeof url === 'string' ? url : Array.isArray(url) ? url[0] || '' : ''
                    )
                  }
                  onRemove={() => updateSignatorySubField('boardResolutionFileUrl', '')}
                  onError={(err) =>
                    toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 pt-1 md:grid-cols-2">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(businessDetail.authorizedSignatory?.beneficialOwnerDeclared)}
                    onChange={(e) =>
                      updateSignatorySubField('beneficialOwnerDeclared', e.target.checked)
                    }
                    disabled={loading || saving}
                    className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                  />
                  I declare all Ultimate Beneficial Owners (&gt;10% / 25% ownership)
                </label>

                <FormInput
                  label="Primary Beneficial Owner Name (if applicable)"
                  value={String(businessDetail.authorizedSignatory?.beneficialOwnerName || '')}
                  onChange={(e) =>
                    updateSignatorySubField('beneficialOwnerName', e.target.value)
                  }
                  disabled={loading || saving}
                  placeholder="Full legal name of beneficial owner"
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Category & Subcategory Statutory Licenses & Certifications */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <BookOpen className="h-5 w-5 text-amber-500" aria-hidden="true" />
              2. Category &amp; Subcategory Statutory Licenses &amp; Certifications
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Automatically derived from your registered categories, subcategories, and hybrid offerings.
            </p>
          </div>

          {customTaxonomyMatches.length > 0 && (
            <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-4 text-xs text-violet-950">
              <p className="flex items-center gap-1.5 font-bold">
                <Sparkles className="h-4 w-4 text-violet-600" aria-hidden="true" />
                Custom Category Compliance Match Detected
              </p>
              <ul className="mt-1.5 list-inside list-disc space-y-1 text-violet-900">
                {customTaxonomyMatches.map((match) => (
                  <li key={`${match.scope}-${match.term}`}>
                    Custom {match.scope} <span className="font-semibold">&ldquo;{match.term.replace(/_/g, ' ')}&rdquo;</span>{' '}
                    mapped to: <span className="font-mono font-semibold">{match.matchedCodes.join(', ')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {requiredItems.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-900">
                Required Statutory Compliance ({requiredItems.length})
              </h3>
              <div className="space-y-4">
                {requiredItems.map((item) => (
                  <ComplianceLicenseCard
                    key={item.code}
                    item={item}
                    entry={businessDetail.licenses?.[item.code] || {}}
                    disabled={loading || saving}
                    isExpiringSoon={complianceCompleteness?.expiringSoonCodes.includes(item.code)}
                    isExpired={complianceCompleteness?.expiredCodes.includes(item.code)}
                    validationError={licenseErrors[item.code]}
                    onChange={(nextEntry) => updateLicenseEntry(item.code, nextEntry)}
                    onUploadError={(err) =>
                      toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {recommendedItems.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
                Recommended / Threshold-Triggered Compliance ({recommendedItems.length})
              </h3>
              <div className="space-y-4">
                {recommendedItems.map((item) => (
                  <ComplianceLicenseCard
                    key={item.code}
                    item={item}
                    entry={businessDetail.licenses?.[item.code] || {}}
                    disabled={loading || saving}
                    isExpiringSoon={complianceCompleteness?.expiringSoonCodes.includes(item.code)}
                    isExpired={complianceCompleteness?.expiredCodes.includes(item.code)}
                    validationError={licenseErrors[item.code]}
                    onChange={(nextEntry) => updateLicenseEntry(item.code, nextEntry)}
                    onUploadError={(err) =>
                      toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                    }
                  />
                ))}
              </div>
            </div>
          )}

          {requiredItems.length === 0 && recommendedItems.length === 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 text-sm text-slate-600">
              No additional sector-specific statutory licenses are triggered for your current categories beyond the Core Legal Entity &amp; Tax baseline above.
            </div>
          )}
        </div>

        {/* Section 3: Custom Taxonomy Declarations & Additional Certificates */}
        <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <FileBadge2 className="h-5 w-5 text-amber-500" aria-hidden="true" />
                3. Additional &amp; Custom Taxonomy Certificates
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Upload ISO certifications, local permits, or compliance documents for custom categories/subcategories.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddCertificate}
              disabled={loading || saving}
              className="gap-1.5 rounded-xl"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Certificate
            </Button>
          </div>

          {unmappedCustomTerms.length > 0 && (
            <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-900">
                Unmapped Custom Category / Subcategory Compliance Declarations
              </p>
              <p className="text-xs text-violet-800">
                Confirm whether any specialized government/local license applies to your custom trade and upload supporting proof if applicable.
              </p>

              {(businessDetail.customComplianceDeclarations || []).map((decl, idx) => (
                <div
                  key={`${decl.term}-${idx}`}
                  className="space-y-3 rounded-xl border border-violet-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold capitalize text-slate-900">
                      {decl.term.replace(/_/g, ' ')}
                    </span>
                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={decl.hasApplicableLicense}
                        onChange={(e) =>
                          handleUpdateDeclaration(idx, { hasApplicableLicense: e.target.checked })
                        }
                        disabled={loading || saving}
                        className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                      />
                      Statutory / local license applies
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <FormInput
                      label="Compliance Notes / License Reference"
                      value={decl.notes}
                      onChange={(e) => handleUpdateDeclaration(idx, { notes: e.target.value })}
                      disabled={loading || saving}
                      placeholder="Specify applicable permit or self-declaration"
                    />
                    <FileUploadField
                      label="Supporting Permit / Certificate (Optional)"
                      accept=".pdf,image/*"
                      disabled={loading || saving}
                      uploadFolder="openedtrade/sellers/business_docs"
                      value={decl.certificateFileUrl || ''}
                      previewUrl={decl.certificateFileUrl || undefined}
                      buttonLabel="Upload Proof"
                      onChange={(url) =>
                        handleUpdateDeclaration(idx, {
                          certificateFileUrl:
                            typeof url === 'string'
                              ? url
                              : Array.isArray(url)
                                ? url[0] || ''
                                : '',
                        })
                      }
                      onRemove={() => handleUpdateDeclaration(idx, { certificateFileUrl: '' })}
                      onError={(err) =>
                        toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {(businessDetail.certificates || []).length > 0 ? (
            <div className="space-y-4">
              {(businessDetail.certificates || []).map((cert, index) => (
                <div
                  key={index}
                  className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      Additional Certificate #{index + 1}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveCertificate(index)}
                      disabled={loading || saving}
                      className="rounded-xl text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <FormInput
                      label="Certificate Name *"
                      value={cert.certificateName}
                      onChange={(e) =>
                        handleUpdateCertificate(index, { certificateName: e.target.value })
                      }
                      disabled={loading || saving}
                      placeholder="e.g. ISO 9001:2015, NPOP Organic"
                    />
                    <FormInput
                      label="Issuing Authority / Provider *"
                      value={cert.providerName}
                      onChange={(e) =>
                        handleUpdateCertificate(index, { providerName: e.target.value })
                      }
                      disabled={loading || saving}
                      placeholder="e.g. APEDA, TUV SUD"
                    />
                    <FormInput
                      label="Certificate / License No."
                      value={cert.licenseNumber || ''}
                      onChange={(e) =>
                        handleUpdateCertificate(index, { licenseNumber: e.target.value })
                      }
                      disabled={loading || saving}
                      placeholder="Optional ID"
                    />
                    <CalendarSelect
                      mode="date"
                      label="Issue Date"
                      value={cert.issueDate || ''}
                      onChange={(nextDate) =>
                        handleUpdateCertificate(index, { issueDate: nextDate })
                      }
                      disabled={loading || saving}
                    />
                    <CalendarSelect
                      mode="date"
                      label="Expiry Date"
                      value={cert.noExpiry ? '' : cert.expiryDate || ''}
                      onChange={(nextDate) =>
                        handleUpdateCertificate(index, { expiryDate: nextDate })
                      }
                      disabled={loading || saving || Boolean(cert.noExpiry)}
                    />
                    <FileUploadField
                      label="Certificate File"
                      accept=".pdf,image/*"
                      disabled={loading || saving}
                      uploadFolder="openedtrade/sellers/business_docs"
                      value={cert.fileUrl || ''}
                      previewUrl={cert.fileUrl || undefined}
                      buttonLabel="Upload File"
                      onChange={(url) => {
                        const fileUrl =
                          typeof url === 'string'
                            ? url
                            : Array.isArray(url)
                              ? url[0] || ''
                              : '';
                        handleUpdateCertificate(index, {
                          fileUrl,
                          fileName: fileUrl ? inferFileNameFromUrl(fileUrl, 'certificate') : '',
                          fileType: fileUrl ? inferFileTypeFromUrl(fileUrl) : 'pdf',
                        });
                      }}
                      onRemove={() =>
                        handleUpdateCertificate(index, { fileUrl: '', fileName: '' })
                      }
                      onError={(err) =>
                        toast({ title: 'Upload Error', description: err, variant: 'destructive' })
                      }
                    />
                  </div>
                  {fieldErrors[`certificate_${index}`] && (
                    <p className="text-xs text-rose-600" role="alert">
                      {fieldErrors[`certificate_${index}`]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              No additional certificates added yet. Click &ldquo;Add Certificate&rdquo; to attach optional quality or local permits.
            </p>
          )}
        </div>

        {/* Sticky / Bottom Save Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs text-slate-600 sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span>
              All statutory numbers and uploaded documents are validated against your jurisdiction and category matrix.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              disabled={saving}
              className="rounded-xl"
            >
              Back to Top
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={loading || saving}
              className="gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-6 font-bold text-slate-950 shadow-sm hover:brightness-105"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? 'Saving Compliance Details...' : 'Save Business & Compliance Details'}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
};

export default BusinessDetailsPage;
