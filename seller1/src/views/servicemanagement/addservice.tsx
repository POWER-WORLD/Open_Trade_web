'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { subcategoriesOptions } from '../sellerloginragistration/Sellertypes';
import {
	createServiceFromDynamicPayload,
	getServices,
	getSingleService,
	mapDynamicPayloadToService,
	updateService
} from '@/services/serviceService';
import {
	NAV_STATE_KEYS,
	clearNavigationState,
	getNavigationState,
	type EditServiceNavigationState
} from '@/lib/navigation-state';

import { getServiceFormConfig } from '@/config/modules/servicesmanagement/subcategoriesFields';
import DynamicServiceCategoriesForm from '@/components/forms/DynamicServiceCategoriesForm';
import { normalizeRequiredCategories, normalizeSubcategories } from '@/lib/taxonomy';

// Types
interface SubcategoriesOption {
	value: string;
	label: string;
}

interface SubcategoriesMap {
	[key: string]: SubcategoriesOption[];
}

interface SubcategoriesPageEntry {
	subcategoriesKey: string;
	component: any;
}

interface EditPayload {
	categories: string[];
	subcategories: string[];
	service_name: string;
	service_description: string;
	service_status: string;
	service_price: number;
	location: string;
	service_images: any[];
	[key: string]: any;
}

interface UnavailableSubcategoriesPageProps {
	subcategoriesKey: string;
}

interface AddServicePageProps {
	editPayload?: EditPayload | null;
	isEditMode?: boolean;
}

// Constants and utilities
const SUBCATEGORIES_PAGE_MAP: { [key: string]: boolean } = {
	home_services: true,
	personal_services: true,
	automotive: true,
	repair_maintenance: true,
	salon_spa: true,
	restaurant: true,
	repair_shop: true,
	print_shop: true,
	consulting: true,
	coaching: true,
	virtual_assistance: true,
	digital_marketing: true,
	it_support: true,
	legal: true,
	accounting: true,
	healthcare: true,
	architecture: true,
	web_development: true,
	app_development: true,
	graphic_design: true,
	content_writing: true,
	video_editing: true,
	seo_specialist: true,
	marketing: true,
	design: true,
	development: true,
	recruitment: true,
	event_management: true,
	business_consulting: true,
	financial_consulting: true,
	startup_consulting: true,
	it_infrastructure: true,
	cloud_services: true,
	logistics_services: true,
	bpo_services: true
};

const SUBCATEGORIES_LABEL_MAP: { [key: string]: string } = Object.values(subcategoriesOptions as SubcategoriesMap)
	.flat()
	.reduce((accumulator: { [key: string]: string }, option: SubcategoriesOption) => {
		accumulator[option.value] = option.label;
		return accumulator;
	}, {});

const SERVICE_PARENT_SUBCATEGORIES_MAP: SubcategoriesMap = {
	local_service: (subcategoriesOptions as SubcategoriesMap).local_service || [],
	in_shop_service: (subcategoriesOptions as SubcategoriesMap).in_shop_service || [],
	online_service: (subcategoriesOptions as SubcategoriesMap).online_service || [],
	professional_service: (subcategoriesOptions as SubcategoriesMap).professional_service || [],
	freelancer: (subcategoriesOptions as SubcategoriesMap).freelancer || [],
	agency: (subcategoriesOptions as SubcategoriesMap).agency || [],
	consulting_firm: (subcategoriesOptions as SubcategoriesMap).consulting_firm || [],
	enterprise_service: (subcategoriesOptions as SubcategoriesMap).enterprise_service || []
};

const toSnakeCase = (value: string = ''): string => {
	return value
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1_$2')
		.replace(/([a-z0-9])([A-Z])/g, '$1_$2')
		.replace(/[\s-]+/g, '_')
		.toLowerCase()
		.trim();
};

const normalizeSubcategoriesKey = (value: any): string => {
	if (typeof value !== 'string') return '';
	return toSnakeCase(value.replace(/^seller_subcategories:/i, '').replace(/^subcategories:/i, ''));
};

const normalizeRawSubcategoriesInput = (rawSubcategories: any): string[] => {
	if (Array.isArray(rawSubcategories)) {
		return rawSubcategories
			.flatMap((item: any) => {
				if (typeof item === 'string') return item.split(',');
				return [];
			})
			.map((item: string) => normalizeSubcategoriesKey(item))
			.filter(Boolean);
	}

	if (typeof rawSubcategories === 'string') {
		return rawSubcategories
			.split(',')
			.map((item: string) => normalizeSubcategoriesKey(item))
			.filter(Boolean);
	}

	return [];
};

const buildLabelAliasMap = (): { [key: string]: string } => {
	const aliasMap: { [key: string]: string } = {};
	Object.values(SERVICE_PARENT_SUBCATEGORIES_MAP)
		.flat()
		.forEach((option: SubcategoriesOption) => {
			aliasMap[normalizeSubcategoriesKey(option.value)] = option.value;
			aliasMap[normalizeSubcategoriesKey(option.label)] = option.value;
		});

	return aliasMap;
};

const LABEL_ALIAS_MAP = buildLabelAliasMap();

const expandServiceSubcategories = (normalizedValues: string[]): string[] => {
	const resolved: string[] = [];

	normalizedValues.forEach((value: string) => {
		const canonicalValue = LABEL_ALIAS_MAP[value] || value;

		if (SUBCATEGORIES_PAGE_MAP[canonicalValue]) {
			resolved.push(canonicalValue);
			return;
		}

		if (SERVICE_PARENT_SUBCATEGORIES_MAP[canonicalValue]) {
			SERVICE_PARENT_SUBCATEGORIES_MAP[canonicalValue].forEach((option: SubcategoriesOption) => {
				resolved.push(option.value);
			});
			return;
		}

		// Preserve custom or newly added service subcategories
		if (value && typeof value === 'string' && value.trim()) {
			resolved.push(value.trim());
		}
	});

	return [...new Set(resolved)];
};

const getSellerSubcategories = (currentUser: any): string[] => {
	const rawSubcategories = currentUser?.subcategories || [];
	const normalized = normalizeRawSubcategoriesInput(rawSubcategories);
	const expanded = expandServiceSubcategories(normalized);

	return [...new Set(expanded)];
};

const getSubcategoriesLabel = (value: string): string => SUBCATEGORIES_LABEL_MAP[value] || value;

const buildEditPayload = (service: any): EditPayload => {
	const attributes = service?.attributes && typeof service.attributes === 'object' ? service.attributes : {};

	return {
		categories: normalizeRequiredCategories(service?.categories, ['general_service']),
		subcategories: normalizeSubcategories(service?.subcategories),
		service_name: service?.service_name || '',
		service_description: service?.service_description || '',
		service_status: service?.service_status || 'active',
		service_price: Number(service?.service_price ?? 0),
		location: service?.location || '',
		service_images: Array.isArray(service?.service_images) ? service.service_images : [],
		...attributes
	};
};

const UnavailableSubcategoriesPage: React.FC<UnavailableSubcategoriesPageProps> = ({ subcategoriesKey }) => (
	<div className="p-8 bg-white rounded-lg border">
		<h1 className="text-2xl font-semibold text-gray-900">{getSubcategoriesLabel(subcategoriesKey)}</h1>
		<p className="mt-3 text-sm text-gray-600">We are working on this page.</p>
	</div>
);

const AddServicePage: React.FC = () => {
	const params = useParams();
	const rawRouteServiceId = params?.id;
	const routeServiceId = Array.isArray(rawRouteServiceId) ? rawRouteServiceId[0] : rawRouteServiceId;
	const { currentUser, token, loading: authLoading } = useAuth() as any;
	const [editService, setEditService] = useState<any>(null);
	const [loadingEditService, setLoadingEditService] = useState<boolean>(Boolean(routeServiceId));
	const isEditMode = Boolean(routeServiceId && editService);
	const editPayload = useMemo(() => (isEditMode ? buildEditPayload(editService) : null), [isEditMode, editService]);

	useEffect(() => {
		let active = true;

		if (!routeServiceId) {
			setEditService(null);
			setLoadingEditService(false);
			return () => {
				active = false;
			};
		}

		if (editService && String(editService.service_id || editService._id || '') === String(routeServiceId)) {
			setLoadingEditService(false);
			return () => {
				active = false;
			};
		}

		const navState = getNavigationState<EditServiceNavigationState<any>>(NAV_STATE_KEYS.EDIT_SERVICE);
		const navService = navState?.service;
		if (navService && String(navService.service_id || navService._id || '') === String(routeServiceId)) {
			setEditService(navService);
			clearNavigationState(NAV_STATE_KEYS.EDIT_SERVICE);
			setLoadingEditService(false);
			return () => {
				active = false;
			};
		}

		if (!token) {
			if (!authLoading) {
				setLoadingEditService(false);
			}
			return () => {
				active = false;
			};
		}

		const loadServiceForEdit = async () => {
			setLoadingEditService(true);
			try {
				const singleRes = await getSingleService({ token, service_id: routeServiceId });
				const singleService =
					(singleRes as any)?.service ||
					(singleRes as any)?.data?.service ||
					((singleRes as any)?.service_id || (singleRes as any)?._id ? singleRes : null);
				if (singleService) {
					if (active) setEditService(singleService);
					return;
				}
			} catch {
				// Fall back to listing query below.
			}

			try {
				const shop_id = currentUser?.shop_id;
				const listRes = await getServices({
					token,
					searchParams: shop_id ? { shop_id } : {}
				});
				if (!active) return;
				const list = Array.isArray((listRes as any)?.services) ? (listRes as any).services : [];
				const matched = list.find(
					(item: any) => String(item?.service_id || item?._id || '') === String(routeServiceId)
				);
				setEditService(matched || null);
			} catch {
				if (active) setEditService(null);
			} finally {
				if (active) setLoadingEditService(false);
			}
		};

		void loadServiceForEdit();

		return () => {
			active = false;
		};
	}, [routeServiceId, token, authLoading, currentUser?.shop_id, editService]);

	const sellerCategories = useMemo(() => normalizeRequiredCategories(currentUser?.categories, ['general_service']), [currentUser]);
	const sellerSubcategories = useMemo(() => getSellerSubcategories(currentUser), [currentUser]);

	const subcategoriesEntries = useMemo(() => {
		return sellerSubcategories.map((subcategoriesKey: string) => ({
			subcategoriesKey,
			component: SUBCATEGORIES_PAGE_MAP[subcategoriesKey]
		}));
	}, [sellerSubcategories]);

	const [activeSubcategoriesKey, setActiveSubcategoriesKey] = useState('');
	const formSectionRef = useRef<HTMLDivElement>(null);
	const [sidebarMaxHeight, setSidebarMaxHeight] = useState<number | null>(null);
	const hasManySubcategories = subcategoriesEntries.length > 2;

	useEffect(() => {
		if (!subcategoriesEntries.length) {
			setActiveSubcategoriesKey('');
			return;
		}

		if (!subcategoriesEntries.some((entry: SubcategoriesPageEntry) => entry.subcategoriesKey === activeSubcategoriesKey)) {
			setActiveSubcategoriesKey(subcategoriesEntries[0].subcategoriesKey);
		}
	}, [subcategoriesEntries, activeSubcategoriesKey]);

	useEffect(() => {
		if (!isEditMode || !editPayload?.subcategories?.length || !subcategoriesEntries.length) return;

		const normalizedEditSubcategories = normalizeSubcategoriesKey(editPayload.subcategories[0]);
		if (subcategoriesEntries.some((entry: SubcategoriesPageEntry) => entry.subcategoriesKey === normalizedEditSubcategories)) {
			setActiveSubcategoriesKey(normalizedEditSubcategories);
		}
	}, [isEditMode, editPayload, subcategoriesEntries]);

	useEffect(() => {
		if (typeof window === 'undefined') return undefined;

		(window as any).__submitSellerService = async (rawPayload: any) => {
			if (!token) {
				throw new Error('Authentication required');
			}

			const payloadWithShop = {
				...rawPayload,
				...(currentUser?.shop_id ? { shop_id: currentUser.shop_id } : {})
			};

			if (isEditMode && routeServiceId) {
				const normalizedPayload = mapDynamicPayloadToService(payloadWithShop);
				return updateService({
					token,
					service_id: routeServiceId,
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
	}, [token, isEditMode, routeServiceId, editPayload, currentUser?.shop_id]);

	useEffect(() => {
		if (typeof window === 'undefined') return;
		if (!isEditMode || !editPayload || !activeSubcategoriesKey) return;

		const editSubcategories = normalizeSubcategoriesKey(editPayload.subcategories?.[0] || '');
		if (!editSubcategories || editSubcategories !== activeSubcategoriesKey) return;

		const formData = {
			...editPayload,
			subcategories: [editSubcategories],
			categories: normalizeRequiredCategories(editPayload.categories, ['general_service'])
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
			const descriptionValue = (formData as any).service_description || (formData as any).description;
			if (editor && typeof descriptionValue === 'string') {
				editor.innerHTML = descriptionValue;
				editor.dispatchEvent(new Event('input', { bubbles: true }));
			}
		}, 0);

		return () => clearTimeout(timer);
	}, [isEditMode, editPayload, activeSubcategoriesKey]);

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
	}, [hasManySubcategories, activeSubcategoriesKey]);

	const activeConfig = useMemo(() => getServiceFormConfig(activeSubcategoriesKey), [activeSubcategoriesKey]);

	if (!sellerSubcategories.length) {
		return (
			<div className="p-8 bg-white rounded-lg border">
				<h1 className="text-2xl font-semibold text-gray-900">Add Service</h1>
				<p className="mt-3 text-sm text-gray-600">
					No seller subcategories found. Please complete your seller profile first.
				</p>
			</div>
		);
	}

	if (Boolean(routeServiceId) && loadingEditService) {
		return (
			<div className="p-8 bg-white rounded-lg border">
				<h1 className="text-2xl font-semibold text-gray-900">Edit Service</h1>
				<p className="mt-3 text-sm text-gray-600">Loading service details...</p>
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
				{subcategoriesEntries.length > 1 && (
					<div className="bg-white border rounded-lg p-8 flex gap-3">
						{subcategoriesEntries.map((entry: SubcategoriesPageEntry) => (
							<button
								key={entry.subcategoriesKey}
								type="button"
								onClick={() => setActiveSubcategoriesKey(entry.subcategoriesKey)}
								className={`px-4 py-2 rounded-md text-sm font-medium border ${
									activeSubcategoriesKey === entry.subcategoriesKey
										? 'bg-gray-900 text-white border-gray-900'
										: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
								}`}
							>
								{getSubcategoriesLabel(entry.subcategoriesKey)}
							</button>
						))}
					</div>
				)}

				{activeSubcategoriesKey ? (
					<DynamicServiceCategoriesForm
						categories={sellerCategories}
						subcategories={[activeSubcategoriesKey]}
						editPayload={editPayload}
						config={activeConfig}
					/>
				) : (
					<UnavailableSubcategoriesPage subcategoriesKey={activeSubcategoriesKey} />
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
					{subcategoriesEntries.map((entry: SubcategoriesPageEntry) => (
						<button
							key={entry.subcategoriesKey}
							type="button"
							onClick={() => setActiveSubcategoriesKey(entry.subcategoriesKey)}
							className={`shrink-0 md:shrink text-left px-3 py-2 rounded-md text-sm border ${
								activeSubcategoriesKey === entry.subcategoriesKey
									? 'bg-gray-900 text-white border-gray-900'
									: 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
							}`}
						>
							{getSubcategoriesLabel(entry.subcategoriesKey)}
						</button>
					))}
				</nav>
			</aside>

			<section ref={formSectionRef}>
				{activeSubcategoriesKey ? (
					<DynamicServiceCategoriesForm
						categories={sellerCategories}
						subcategories={[activeSubcategoriesKey]}
						editPayload={editPayload}
						config={activeConfig}
					/>
				) : (
					<UnavailableSubcategoriesPage subcategoriesKey={activeSubcategoriesKey} />
				)}
			</section>
		</div>
	);
};

export default AddServicePage;
