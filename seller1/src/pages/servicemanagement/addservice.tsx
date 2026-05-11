'use client';
import dynamic from 'next/dynamic';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { subcategoriesOptions } from '../sellerloginragistration/Sellertypes';
import { createServiceFromDynamicPayload, mapDynamicPayloadToService, updateService } from '@/services/serviceService';

import AddAccountingServicesPage from '@/components/servicemanagement/addservicepages/AddAccountingServicesPage';
import AddAppDevelopmentServicesPage from '@/components/servicemanagement/addservicepages/AddAppDevelopmentServicesPage';
import AddArchitectureServicesPage from '@/components/servicemanagement/addservicepages/AddArchitectureServicesPage';
import AddAutomotiveServicesPage from '@/components/servicemanagement/addservicepages/AddAutomotiveServicesPage';
import AddBPOServicesPage from '@/components/servicemanagement/addservicepages/AddBPOServicesPage';
import AddBusinessConsultingServicesPage from '@/components/servicemanagement/addservicepages/AddBusinessConsultingServicesPage';
import AddCloudServicesPage from '@/components/servicemanagement/addservicepages/AddCloudServicesPage';
import AddCoachingServicesPage from '@/components/servicemanagement/addservicepages/AddCoachingServicesPage';
import AddConsultingServicesPage from '@/components/servicemanagement/addservicepages/AddConsultingServicesPage';
import AddContentWritingServicesPage from '@/components/servicemanagement/addservicepages/AddContentWritingServicesPage';
import AddDesignAgencyServicesPage from '@/components/servicemanagement/addservicepages/AddDesignAgencyServicesPage';
import AddDevelopmentAgencyServicesPage from '@/components/servicemanagement/addservicepages/AddDevelopmentAgencyServicesPage';
import AddDigitalMarketingServicesPage from '@/components/servicemanagement/addservicepages/AddDigitalMarketingServicesPage';
import AddEventManagementAgencyServicesPage from '@/components/servicemanagement/addservicepages/AddEventManagementAgencyServicesPage';
import AddFinancialConsultingServicesPage from '@/components/servicemanagement/addservicepages/AddFinancialConsultingServicesPage';
import AddGraphicDesignServicesPage from '@/components/servicemanagement/addservicepages/AddGraphicDesignServicesPage';
import AddHealthcareServicesPage from '@/components/servicemanagement/addservicepages/AddHealthcareServicesPage';
import AddHomeServicesPage from '@/components/servicemanagement/addservicepages/AddHomeServicesPage';
import AddITInfrastructureServicesPage from '@/components/servicemanagement/addservicepages/AddITInfrastructureServicesPage';
import AddITSupportServicesPage from '@/components/servicemanagement/addservicepages/AddITSupportServicesPage';
import AddLegalServicesPage from '@/components/servicemanagement/addservicepages/AddLegalServicesPage';
import AddLogisticsServicesPage from '@/components/servicemanagement/addservicepages/AddLogisticsServicesPage';
import AddMarketingAgencyServicesPage from '@/components/servicemanagement/addservicepages/AddMarketingAgencyServicesPage';
import AddPersonalServicesPage from '@/components/servicemanagement/addservicepages/AddPersonalServicesPage';
import AddPrintShopServicesPage from '@/components/servicemanagement/addservicepages/AddPrintShopServicesPage';
import AddRecruitmentAgencyServicesPage from '@/components/servicemanagement/addservicepages/AddRecruitmentAgencyServicesPage';
import AddRepairMaintenanceServicesPage from '@/components/servicemanagement/addservicepages/AddRepairMaintenanceServicesPage';
import AddRepairShopServicesPage from '@/components/servicemanagement/addservicepages/AddRepairShopServicesPage';
import AddRestaurantServicesPage from '@/components/servicemanagement/addservicepages/AddRestaurantServicesPage';
import AddSalonSpaServicesPage from '@/components/servicemanagement/addservicepages/AddSalonSpaServicesPage';
import AddSEOSpecialistServicesPage from '@/components/servicemanagement/addservicepages/AddSEOSpecialistServicesPage';
import AddStartupConsultingServicesPage from '@/components/servicemanagement/addservicepages/AddStartupConsultingServicesPage';
import AddVideoEditingServicesPage from '@/components/servicemanagement/addservicepages/AddVideoEditingServicesPage';
import AddVirtualAssistanceServicesPage from '@/components/servicemanagement/addservicepages/AddVirtualAssistanceServicesPage';
import AddWebDevelopmentServicesPage from '@/components/servicemanagement/addservicepages/AddWebDevelopmentServicesPage';

// Types
interface SubcategoryOption {
	value: string;
	label: string;
}

interface SubcategoryMap {
	[key: string]: SubcategoryOption[];
}

interface SubcategoryPageEntry {
	subcategory: string;
	component: React.FC<any> | undefined;
}

interface EditPayload {
	sellerType: string;
	sellerSubType: string;
	category: string;
	subcategory: string;
	serviceName: string;
	description: string;
	status: string;
	price: number;
	location: string;
	images: any[];
	[key: string]: any;
}

interface UnavailableSubcategoryPageProps {
	subcategory: string;
}

interface AddServicePageProps {
	editPayload?: EditPayload | null;
	isEditMode?: boolean;
}

// Constants and utilities
const SUBCATEGORY_PAGE_MAP: { [key: string]: React.FC<any> } = {
	home_services: AddHomeServicesPage,
	personal_services: AddPersonalServicesPage,
	automotive: AddAutomotiveServicesPage,
	repair_maintenance: AddRepairMaintenanceServicesPage,
	salon_spa: AddSalonSpaServicesPage,
	restaurant: AddRestaurantServicesPage,
	repair_shop: AddRepairShopServicesPage,
	print_shop: AddPrintShopServicesPage,
	consulting: AddConsultingServicesPage,
	coaching: AddCoachingServicesPage,
	virtual_assistance: AddVirtualAssistanceServicesPage,
	digital_marketing: AddDigitalMarketingServicesPage,
	it_support: AddITSupportServicesPage,
	legal: AddLegalServicesPage,
	accounting: AddAccountingServicesPage,
	healthcare: AddHealthcareServicesPage,
	architecture: AddArchitectureServicesPage,
	web_development: AddWebDevelopmentServicesPage,
	app_development: AddAppDevelopmentServicesPage,
	graphic_design: AddGraphicDesignServicesPage,
	content_writing: AddContentWritingServicesPage,
	video_editing: AddVideoEditingServicesPage,
	seo_specialist: AddSEOSpecialistServicesPage,
	marketing: AddMarketingAgencyServicesPage,
	design: AddDesignAgencyServicesPage,
	development: AddDevelopmentAgencyServicesPage,
	recruitment: AddRecruitmentAgencyServicesPage,
	event_management: AddEventManagementAgencyServicesPage,
	business_consulting: AddBusinessConsultingServicesPage,
	financial_consulting: AddFinancialConsultingServicesPage,
	startup_consulting: AddStartupConsultingServicesPage,
	it_infrastructure: AddITInfrastructureServicesPage,
	cloud_services: AddCloudServicesPage,
	logistics_services: AddLogisticsServicesPage,
	bpo_services: AddBPOServicesPage
};

const SUBCATEGORY_LABEL_MAP: { [key: string]: string } = Object.values(subcategoriesOptions as SubcategoryMap)
	.flat()
	.reduce((accumulator: { [key: string]: string }, option: SubcategoryOption) => {
		accumulator[option.value] = option.label;
		return accumulator;
	}, {});

const SERVICE_PARENT_SUBCATEGORY_MAP: SubcategoryMap = {
	local_service: (subcategoriesOptions as SubcategoryMap).local_service || [],
	in_shop_service: (subcategoriesOptions as SubcategoryMap).in_shop_service || [],
	online_service: (subcategoriesOptions as SubcategoryMap).online_service || [],
	professional_service: (subcategoriesOptions as SubcategoryMap).professional_service || [],
	freelancer: (subcategoriesOptions as SubcategoryMap).freelancer || [],
	agency: (subcategoriesOptions as SubcategoryMap).agency || [],
	consulting_firm: (subcategoriesOptions as SubcategoryMap).consulting_firm || [],
	enterprise_service: (subcategoriesOptions as SubcategoryMap).enterprise_service || []
};

const SERVICE_CHILD_SUBCATEGORY_VALUES = Object.values(SERVICE_PARENT_SUBCATEGORY_MAP)
	.flat()
	.map((option: SubcategoryOption) => option.value);

const toSnakeCase = (value: string = ''): string => {
	return value
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
		.replace(/([a-z0-9])([A-Z])/g, '$1_$2')
		.replace(/[\s-]+/g, '_')
		.toLowerCase()
		.trim();
};

const normalizeSubcategory = (value: any): string => {
	if (typeof value !== 'string') return '';
	return toSnakeCase(value.replace(/^seller_subcategory:/i, '').replace(/^subcategory:/i, ''));
};

const normalizeRawSubcategoryInput = (rawSubcategories: any): string[] => {
	if (Array.isArray(rawSubcategories)) {
		return rawSubcategories
			.flatMap((item: any) => {
				if (typeof item === 'string') return item.split(',');
				return [];
			})
			.map((item: string) => normalizeSubcategory(item))
			.filter(Boolean);
	}

	if (typeof rawSubcategories === 'string') {
		return rawSubcategories
			.split(',')
			.map((item: string) => normalizeSubcategory(item))
			.filter(Boolean);
	}

	return [];
};

const buildLabelAliasMap = (): { [key: string]: string } => {
	const aliasMap: { [key: string]: string } = {};
	Object.values(SERVICE_PARENT_SUBCATEGORY_MAP)
		.flat()
		.forEach((option: SubcategoryOption) => {
			aliasMap[normalizeSubcategory(option.value)] = option.value;
			aliasMap[normalizeSubcategory(option.label)] = option.value;
		});

	return aliasMap;
};

const LABEL_ALIAS_MAP = buildLabelAliasMap();

const expandServiceSubcategories = (normalizedValues: string[]): string[] => {
	const resolved: string[] = [];

	normalizedValues.forEach((value: string) => {
		const canonicalValue = LABEL_ALIAS_MAP[value] || value;

		if (SUBCATEGORY_PAGE_MAP[canonicalValue]) {
			resolved.push(canonicalValue);
			return;
		}

		if (SERVICE_PARENT_SUBCATEGORY_MAP[canonicalValue]) {
			SERVICE_PARENT_SUBCATEGORY_MAP[canonicalValue].forEach((option: SubcategoryOption) => {
				resolved.push(option.value);
			});
		}
	});

	return [...new Set(resolved.filter((value: string) => SERVICE_CHILD_SUBCATEGORY_VALUES.includes(value)))];
};

const getSellerSubcategories = (currentUser: any): string[] => {
	const rawSubcategories = currentUser?.subcategories || [];
	const normalized = normalizeRawSubcategoryInput(rawSubcategories);
	const expanded = expandServiceSubcategories(normalized);

	return [...new Set(expanded)];
};

const getSubcategoryLabel = (value: string): string => SUBCATEGORY_LABEL_MAP[value] || value;

const buildEditPayload = (service: any): EditPayload => {
	const attributes = service?.attributes && typeof service.attributes === 'object' ? service.attributes : {};
	const basePrice = Number(service?.price ?? 0);

	return {
		sellerType: service?.category || '',
		sellerSubType: service?.subcategory || '',
		category: service?.category || '',
		subcategory: service?.subcategory || '',
		serviceName: service?.serviceName || '',
		description: service?.description || '',
		status: service?.status || 'active',
		price: basePrice,
		location: service?.location || '',
		images: Array.isArray(service?.images) ? service.images : [],
		...attributes
	};
};

const UnavailableSubcategoryPage: React.FC<UnavailableSubcategoryPageProps> = ({ subcategory }) => (
	<div className="p-8 bg-white rounded-lg border">
		<h1 className="text-2xl font-semibold text-gray-900">{getSubcategoryLabel(subcategory)}</h1>
		<p className="mt-3 text-sm text-gray-600">We are working on this page.</p>
	</div>
);

const AddServicePage: React.FC = () => {
	const { id: routeServiceId } = useParams<{ id: string }>();
	const location = useLocation();
	const { currentUser, token } = useAuth() as any;
	const editService = (location.state as any)?.service;
	const isEditMode = Boolean(routeServiceId && editService);
	const editPayload = useMemo(() => (isEditMode ? buildEditPayload(editService) : null), [isEditMode, editService]);

	const sellerSubcategories = useMemo(() => getSellerSubcategories(currentUser), [currentUser]);

	const subcategoryEntries = useMemo(() => {
		return sellerSubcategories.map((subcategory: string) => ({
			subcategory,
			component: SUBCATEGORY_PAGE_MAP[subcategory]
		}));
	}, [sellerSubcategories]);

	const [activeSubcategory, setActiveSubcategory] = useState('');
	const formSectionRef = useRef<HTMLDivElement>(null);
	const [sidebarMaxHeight, setSidebarMaxHeight] = useState<number | null>(null);
	const hasManySubcategories = subcategoryEntries.length > 2;

	useEffect(() => {
		if (!subcategoryEntries.length) {
			setActiveSubcategory('');
			return;
		}

		if (!subcategoryEntries.some((entry: SubcategoryPageEntry) => entry.subcategory === activeSubcategory)) {
			setActiveSubcategory(subcategoryEntries[0].subcategory);
		}
	}, [subcategoryEntries, activeSubcategory]);

	useEffect(() => {
		if (!isEditMode || !editPayload?.sellerSubType || !subcategoryEntries.length) return;

		const normalizedEditSubcategory = normalizeSubcategory(editPayload.sellerSubType);
		if (subcategoryEntries.some((entry: SubcategoryPageEntry) => entry.subcategory === normalizedEditSubcategory)) {
			setActiveSubcategory(normalizedEditSubcategory);
		}
	}, [isEditMode, editPayload, subcategoryEntries]);

	useEffect(() => {
		if (typeof window === 'undefined') return undefined;

		(window as any).__submitSellerService = async (rawPayload: any) => {
			if (!token) {
				throw new Error('Authentication required');
			}

			const payloadWithShop = {
				...rawPayload,
				...(currentUser?.shop_id || currentUser?.shopId
					? { shopId: currentUser?.shop_id || currentUser?.shopId }
					: {})
			};

			if (isEditMode && routeServiceId) {
				const normalizedPayload = mapDynamicPayloadToService(payloadWithShop);
				return updateService({
					token,
					serviceId: routeServiceId,
					payload: normalizedPayload
				});
			}

			return createServiceFromDynamicPayload({
				token,
				payload: payloadWithShop
			});
		};

		(window as any).__serviceEditMode = Boolean(isEditMode);
		(window as any).__serviceEditPayload = editPayload;

		return () => {
			delete (window as any).__submitSellerService;
			delete (window as any).__serviceEditMode;
			delete (window as any).__serviceEditPayload;
		};
	}, [token, isEditMode, routeServiceId, editPayload, currentUser?.shop_id, currentUser?.shopId]);

	useEffect(() => {
		if (typeof window === 'undefined') return;
		if (!isEditMode || !editPayload || !activeSubcategory) return;

		const editSubcategory = normalizeSubcategory(editPayload.sellerSubType || editPayload.subcategory);
		if (!editSubcategory || editSubcategory !== activeSubcategory) return;

		const formData = {
			...editPayload,
			sellerSubType: editSubcategory,
			sellerType: editPayload.sellerType || editPayload.category
		};

		const applyValue = (field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, value: string) => {
			if (!field) return;

			if (field.type === 'checkbox') {
				(field as HTMLInputElement).checked = Boolean(value);
				field.dispatchEvent(new Event('change', { bubbles: true }));
				return;
			}

			field.value = value;
			field.dispatchEvent(new Event('input', { bubbles: true }));
			field.dispatchEvent(new Event('change', { bubbles: true }));
		};

		const timer = setTimeout(() => {
			const form = document.querySelector('form');
			if (!form) return;

			Object.entries(formData).forEach(([key, rawValue]: [string, any]) => {
				if (rawValue === undefined || rawValue === null) return;

				const field = form.querySelector(`[name="${key}"]`) as any;
				if (!field) return;

				const value = Array.isArray(rawValue) ? rawValue.join(', ') : String(rawValue);
				applyValue(field, value);
			});

			const editor = form.querySelector('[contenteditable="true"]') as any;
			if (editor && typeof formData.description === 'string') {
				editor.innerHTML = formData.description;
				editor.dispatchEvent(new Event('input', { bubbles: true }));
			}
		}, 0);

		return () => clearTimeout(timer);
	}, [isEditMode, editPayload, activeSubcategory]);

	useEffect(() => {
		if (!hasManySubcategories || typeof window === 'undefined') {
			setSidebarMaxHeight(null);
			return undefined;
		}

		const formSection = formSectionRef.current;
		if (!formSection) {
			setSidebarMaxHeight(null);
			return undefined;
		}

		const updateSidebarHeight = () => {
			setSidebarMaxHeight(Math.ceil(formSection.getBoundingClientRect().height));
		};

		updateSidebarHeight();

		if (typeof ResizeObserver !== 'undefined') {
			const observer = new ResizeObserver(updateSidebarHeight);
			observer.observe(formSection);

			return () => observer.disconnect();
		}

		window.addEventListener('resize', updateSidebarHeight);
		return () => window.removeEventListener('resize', updateSidebarHeight);
	}, [hasManySubcategories, activeSubcategory]);

	const activeEntry = subcategoryEntries.find((entry: SubcategoryPageEntry) => entry.subcategory === activeSubcategory);
	const ActiveServicePage = activeEntry?.component;

	if (!sellerSubcategories.length) {
		return (
			<div className="p-8 bg-white rounded-lg border">
				<h1 className="text-2xl font-semibold text-gray-900">Add Service</h1>
				<p className="mt-3 text-sm text-gray-600">
					No seller subcategory found. Please complete your seller profile first.
				</p>
			</div>
		);
	}

	if (Boolean(routeServiceId) && !editService) {
		return (
			<div className="p-8 bg-white rounded-lg border">
				<h1 className="text-2xl font-semibold text-gray-900">Edit Service</h1>
				<p className="mt-3 text-sm text-gray-600">Service data not found. Please click Edit Service from services list again.</p>
			</div>
		);
	}

	if (!hasManySubcategories) {
		return (
			<div className="p-6">
				{subcategoryEntries.length > 1 && (
					<div className="bg-white border rounded-lg p-8 flex gap-3">
						{subcategoryEntries.map((entry: SubcategoryPageEntry) => (
							<button
								key={entry.subcategory}
								type="button"
								onClick={() => setActiveSubcategory(entry.subcategory)}
								className={`px-4 py-2 rounded-md text-sm font-medium border ${
									activeSubcategory === entry.subcategory
										? 'bg-gray-900 text-white border-gray-900'
										: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
								}`}
							>
								{getSubcategoryLabel(entry.subcategory)}
							</button>
						))}
					</div>
				)}

				{ActiveServicePage ? (
					<ActiveServicePage editPayload={editPayload} isEditMode={isEditMode} />
				) : (
					<UnavailableSubcategoryPage subcategory={activeSubcategory} />
				)}
			</div>
		);
	}

	return (
		<div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4 items-start">
			<aside
				className="bg-white border rounded-lg p-3 h-fit md:sticky md:top-4 flex flex-col max-w-full"
				style={sidebarMaxHeight ? { maxHeight: `${sidebarMaxHeight}px` } : undefined}
			>
				<h2 className="text-sm font-semibold text-gray-900 px-2 py-1">Subcategories</h2>
				<nav className="mt-2 flex gap-2 overflow-x-auto pb-1 md:flex-col md:flex-1 md:min-h-0 md:overflow-y-auto md:overflow-x-hidden pr-1">
					{subcategoryEntries.map((entry: SubcategoryPageEntry) => (
						<button
							key={entry.subcategory}
							type="button"
							onClick={() => setActiveSubcategory(entry.subcategory)}
							className={`shrink-0 md:shrink text-left px-3 py-2 rounded-md text-sm border ${
								activeSubcategory === entry.subcategory
									? 'bg-gray-900 text-white border-gray-900'
									: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
							}`}
						>
							{getSubcategoryLabel(entry.subcategory)}
						</button>
					))}
				</nav>
			</aside>

			<section ref={formSectionRef}>
				{ActiveServicePage ? (
					<ActiveServicePage editPayload={editPayload} isEditMode={isEditMode} />
				) : (
					<UnavailableSubcategoryPage subcategory={activeSubcategory} />
				)}
			</section>
		</div>
	);
};

export default dynamic(() => Promise.resolve(AddServicePage), { ssr: false });
