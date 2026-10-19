'use client';
import dynamic from 'next/dynamic';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { subcategoriesOptions } from '../sellerloginragistration/Sellertypes';
import { createServiceFromDynamicPayload, mapDynamicPayloadToService, updateService } from '@/services/serviceService';

import { getServiceFormConfig } from '@/config/modules/servicesmanagement/subcategoryFields';
import DynamicServiceCategoryForm from '@/components/forms/DynamicServiceCategoryForm';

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
	component: any;
}

interface EditPayload {
	service_category_id: string;
	service_subcategory_id: string;
	service_name: string;
	service_description: string;
	service_status: string;
	service_price: number;
	location: string;
	service_images: any[];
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
const SUBCATEGORY_PAGE_MAP: { [key: string]: boolean } = {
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
	const normalized = normalizeRawSubcategoryInput(rawSubcategories);
	const expanded = expandServiceSubcategories(normalized);

	return [...new Set(expanded)];
};

const getSubcategoryLabel = (value: string): string => SUBCATEGORY_LABEL_MAP[value] || value;

const buildEditPayload = (service: any): EditPayload => {
	const attributes = service?.attributes && typeof service.attributes === 'object' ? service.attributes : {};

	return {
		service_category_id: service?.service_category_id || '',
		service_subcategory_id: service?.service_subcategory_id || '',
		service_name: service?.service_name || '',
		service_description: service?.service_description || '',
		service_status: service?.service_status || 'active',
		service_price: Number(service?.service_price ?? 0),
		location: service?.location || '',
		service_images: Array.isArray(service?.service_images) ? service.service_images : [],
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
		if (!isEditMode || !editPayload?.service_subcategory_id || !subcategoryEntries.length) return;

		const normalizedEditSubcategory = normalizeSubcategory(editPayload.service_subcategory_id);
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
		if (!isEditMode || !editPayload || !activeSubcategory) return;

		const editSubcategory = normalizeSubcategory(editPayload.service_subcategory_id || '');
		if (!editSubcategory || editSubcategory !== activeSubcategory) return;

		const formData = {
			...editPayload,
			service_subcategory_id: editSubcategory,
			service_category_id: editPayload.service_category_id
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

	const activeConfig = useMemo(() => getServiceFormConfig(activeSubcategory), [activeSubcategory]);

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

				{activeSubcategory ? (
					<DynamicServiceCategoryForm
						service_category_id={currentUser?.service_category_id || currentUser?.category || ''}
						service_subcategory_id={activeSubcategory}
						editPayload={editPayload}
						config={activeConfig}
					/>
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
				{activeSubcategory ? (
					<DynamicServiceCategoryForm
						service_category_id={currentUser?.service_category_id || currentUser?.category || ''}
						service_subcategory_id={activeSubcategory}
						editPayload={editPayload}
						config={activeConfig}
					/>
				) : (
					<UnavailableSubcategoryPage subcategory={activeSubcategory} />
				)}
			</section>
		</div>
	);
};

export default dynamic(() => Promise.resolve(AddServicePage), { ssr: false });
