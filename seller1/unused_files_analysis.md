# Unused Files Analysis Report for `seller1`

We ran a full static analysis on the `src` directory of the `seller1` codebase. The tool traced imports recursively starting from the main application entry points (defined in Next.js page routing and `src/app`). 

A total of **97 unused source files** were identified. They have been categorized below along with the rationale for why they are currently unused.

---

## 1. Legacy Product Add Form Pages (35 Files)
**Path:** [src/components/productmanagement/addproductpages/](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages)

These individual form files were created for each product type. However, the product creation flow in [addproduct.tsx](file:///d:/Working/work3/seller1/src/pages/productmanagement/addproduct.tsx) was refactored to use a single [DynamicCategoryForm](file:///d:/Working/work3/seller1/src/components/forms/DynamicCategoryForm.tsx) and configuration schema files, making these static form pages completely obsolete.

* [AddB2BSupplierProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddB2BSupplierProductPage.tsx)
* [AddBeautyProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddBeautyProductPage.tsx)
* [AddBooksProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddBooksProductPage.tsx)
* [AddBrandStoreProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddBrandStoreProductPage.tsx)
* [AddBulkDistributorProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddBulkDistributorProductPage.tsx)
* [AddConsumerGoodsManufacturingProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddConsumerGoodsManufacturingProductPage.tsx)
* [AddCoursesProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddCoursesProductPage.tsx)
* [AddCustomManufacturingProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddCustomManufacturingProductPage.tsx)
* [AddD2CBrandProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddD2CBrandProductPage.tsx)
* [AddDigitalContentProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddDigitalContentProductPage.tsx)
* [AddDomesticDropshipperProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddDomesticDropshipperProductPage.tsx)
* [AddEbooksProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddEbooksProductPage.tsx)
* [AddElectronicsProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddElectronicsProductPage.tsx)
* [AddFashionProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddFashionProductPage.tsx)
* [AddFranchiseStoreProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddFranchiseStoreProductPage.tsx)
* [AddGlobalTraderProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddGlobalTraderProductPage.tsx)
* [AddHandmadeProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddHandmadeProductPage.tsx)
* [AddHomeDecorProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddHomeDecorProductPage.tsx)
* [AddIndustrialManufacturingProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddIndustrialManufacturingProductPage.tsx)
* [AddInternationalDropshipperProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddInternationalDropshipperProductPage.tsx)
* [AddInternationalExporterProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddInternationalExporterProductPage.tsx)
* [AddInternationalImporterProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddInternationalImporterProductPage.tsx)
* [AddMultiCategoryProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddMultiCategoryProductPage.tsx)
* [AddMultiSupplierDropshippingProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddMultiSupplierDropshippingProductPage.tsx)
* [AddNationalDistributorProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddNationalDistributorProductPage.tsx)
* [AddOwnBrandProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddOwnBrandProductPage.tsx)
* [AddPrivateBrandProductionProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddPrivateBrandProductionProductPage.tsx)
* [AddRebrandedProductsPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddRebrandedProductsPage.tsx)
* [AddRegionalDistributorProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddRegionalDistributorProductPage.tsx)
* [AddSoftwareProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddSoftwareProductPage.tsx)
* [AddSpecialtyStoreProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddSpecialtyStoreProductPage.tsx)
* [AddSportsProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddSportsProductPage.tsx)
* [AddSupermarketProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddSupermarketProductPage.tsx)
* [AddTemplatesProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddTemplatesProductPage.tsx)
* [AddWhiteLabelProductPage.tsx](file:///d:/Working/work3/seller1/src/components/productmanagement/addproductpages/AddWhiteLabelProductPage.tsx)

---

## 2. Legacy Service Add Form Pages (35 Files)
**Path:** [src/components/servicemanagement/addservicepages/](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages)

Similar to products, the service creation flow in [addservice.tsx](file:///d:/Working/work3/seller1/src/pages/servicemanagement/addservice.tsx) was also refactored to render dynamically via config schemas. Consequently, these static service forms are no longer referenced or loaded:

* [AddAccountingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddAccountingServicesPage.tsx)
* [AddAppDevelopmentServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddAppDevelopmentServicesPage.tsx)
* [AddArchitectureServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddArchitectureServicesPage.tsx)
* [AddAutomotiveServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddAutomotiveServicesPage.tsx)
* [AddBPOServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddBPOServicesPage.tsx)
* [AddBusinessConsultingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddBusinessConsultingServicesPage.tsx)
* [AddCloudServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddCloudServicesPage.tsx)
* [AddCoachingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddCoachingServicesPage.tsx)
* [AddConsultingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddConsultingServicesPage.tsx)
* [AddContentWritingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddContentWritingServicesPage.tsx)
* [AddDesignAgencyServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddDesignAgencyServicesPage.tsx)
* [AddDevelopmentAgencyServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddDevelopmentAgencyServicesPage.tsx)
* [AddDigitalMarketingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddDigitalMarketingServicesPage.tsx)
* [AddEventManagementAgencyServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddEventManagementAgencyServicesPage.tsx)
* [AddFinancialConsultingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddFinancialConsultingServicesPage.tsx)
* [AddGraphicDesignServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddGraphicDesignServicesPage.tsx)
* [AddHealthcareServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddHealthcareServicesPage.tsx)
* [AddHomeServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddHomeServicesPage.tsx)
* [AddITInfrastructureServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddITInfrastructureServicesPage.tsx)
* [AddITSupportServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddITSupportServicesPage.tsx)
* [AddLegalServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddLegalServicesPage.tsx)
* [AddLogisticsServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddLogisticsServicesPage.tsx)
* [AddMarketingAgencyServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddMarketingAgencyServicesPage.tsx)
* [AddPersonalServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddPersonalServicesPage.tsx)
* [AddPrintShopServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddPrintShopServicesPage.tsx)
* [AddRecruitmentAgencyServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddRecruitmentAgencyServicesPage.tsx)
* [AddRepairMaintenanceServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddRepairMaintenanceServicesPage.tsx)
* [AddRepairShopServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddRepairShopServicesPage.tsx)
* [AddRestaurantServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddRestaurantServicesPage.tsx)
* [AddSalonSpaServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddSalonSpaServicesPage.tsx)
* [AddSEOSpecialistServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddSEOSpecialistServicesPage.tsx)
* [AddStartupConsultingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddStartupConsultingServicesPage.tsx)
* [AddVideoEditingServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddVideoEditingServicesPage.tsx)
* [AddVirtualAssistanceServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddVirtualAssistanceServicesPage.tsx)
* [AddWebDevelopmentServicesPage.tsx](file:///d:/Working/work3/seller1/src/components/servicemanagement/addservicepages/AddWebDevelopmentServicesPage.tsx)

---

## 3. Unused Components & Layout Shells (11 Files)
**Path:** `src/components/`

* [CallToAction.tsx](file:///d:/Working/work3/seller1/src/components/CallToAction.tsx) — Hero CTA block, not rendered in active layouts.
* [common/BaseModal.tsx](file:///d:/Working/work3/seller1/src/components/common/BaseModal.tsx) — Replaced by Radix UI dialog or newer modals.
* [common/ConfirmationModal.tsx](file:///d:/Working/work3/seller1/src/components/common/ConfirmationModal.tsx) — Replaced by Radix UI Alert Dialogs.
* [dashboard/VerificationBanner.tsx](file:///d:/Working/work3/seller1/src/components/dashboard/VerificationBanner.tsx) — Used only in `MainContent.tsx` which is itself unused.
* [DynamicSellerDashboard.tsx](file:///d:/Working/work3/seller1/src/components/DynamicSellerDashboard.tsx) — Replaced by dashboard routes/components.
* [forms/SellerRegistrationForm.backup.tsx](file:///d:/Working/work3/seller1/src/components/forms/SellerRegistrationForm.backup.tsx) — Backup copy of the registration form, not used.
* [HeroImage.tsx](file:///d:/Working/work3/seller1/src/components/HeroImage.tsx) — Aesthetic asset component, not rendered.
* [layout/MainContent.tsx](file:///d:/Working/work3/seller1/src/components/layout/MainContent.tsx) — Legacy main content wrapper.
* [settings/BankDetailsPage.tsx](file:///d:/Working/work3/seller1/src/components/settings/BankDetailsPage.tsx) — Simple proxy re-export file; pages import the target page directly from `src/pages/settings` instead.
* [settings/SecurityPage.tsx](file:///d:/Working/work3/seller1/src/components/settings/SecurityPage.tsx) — Simple proxy re-export file; pages import the target page directly from `src/pages/settings` instead.
* [WelcomeMessage.tsx](file:///d:/Working/work3/seller1/src/components/WelcomeMessage.tsx) — Not imported in the dashboard or login workflows.

---

## 4. Unused Config & Permission Modules (5 Files)
**Path:** `src/config/`

* [config/modules/hybridModules.ts](file:///d:/Working/work3/seller1/src/config/modules/hybridModules.ts)
* [config/modules/permissions/accountStatusPermissions.ts](file:///d:/Working/work3/seller1/src/config/modules/permissions/accountStatusPermissions.ts)
* [config/modules/permissions/featureToggles.ts](file:///d:/Working/work3/seller1/src/config/modules/permissions/featureToggles.ts)
* [config/modules/permissions/subscriptionTierPermissions.ts](file:///d:/Working/work3/seller1/src/config/modules/permissions/subscriptionTierPermissions.ts)
* [config/modules/subcategorydatafield.ts](file:///d:/Working/work3/seller1/src/config/modules/subcategorydatafield.ts) — Empty 0-byte file.

*(Note: These files were intended for fine-grained feature toggle/permission hooks like `useFeaturePermissions`, which are not currently imported in the codebase).*

---

## 5. Unused React Hooks (4 Files)
**Path:** `src/hooks/`

* [useDataTable.ts](file:///d:/Working/work3/seller1/src/hooks/useDataTable.ts) — Replaced by inline handlers or local table states.
* [useFeaturePermissions.ts](file:///d:/Working/work3/seller1/src/hooks/useFeaturePermissions.ts) — Unused permission check wrapper.
* [useMockData.ts](file:///d:/Working/work3/seller1/src/hooks/useMockData.ts) — Mock generator hook.
* [useModal.ts](file:///d:/Working/work3/seller1/src/hooks/useModal.ts) — Unused custom modal toggle helper.

---

## 6. Unused Document Generators & Services (5 Files)

* [lib/documents/GenerateInvoicePDF.ts](file:///d:/Working/work3/seller1/src/lib/documents/GenerateInvoicePDF.ts)
* [lib/documents/GeneratePackagingSlipPDF.ts](file:///d:/Working/work3/seller1/src/lib/documents/GeneratePackagingSlipPDF.ts)
* [lib/documents/GenerateShippingLabelPDF.ts](file:///d:/Working/work3/seller1/src/lib/documents/GenerateShippingLabelPDF.ts)
* [services/mockData.ts](file:///d:/Working/work3/seller1/src/services/mockData.ts) — Mock dataset, not imported.
* [types/index.ts](file:///d:/Working/work3/seller1/src/types/index.ts) — Defines types like `Order` and `Booking`. Unused because pages (e.g. `OrdersPage.tsx`) define their own matching types locally.

---

## 7. TypeScript Ambient Declarations (2 Files)
**Path:** `src/types/`

*(Note: These are type definition files. Although they are not explicitly imported, they are processed by the TypeScript compiler globally).*

* [react-helmet.d.ts](file:///d:/Working/work3/seller1/src/types/react-helmet.d.ts)
* [react-hook-form-compat.d.ts](file:///d:/Working/work3/seller1/src/types/react-hook-form-compat.d.ts)
