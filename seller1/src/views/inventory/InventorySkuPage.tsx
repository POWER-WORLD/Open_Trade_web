'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Search, PencilLine, Save } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
	NAV_STATE_KEYS,
	clearNavigationState,
	getNavigationState,
	type InventoryHighlightNavigationState
} from '@/lib/navigation-state';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { getSkuRows, upsertSkuByProductId } from '@/services/skuManagementService';
import { PageHeader } from '@/components/common/PageHeader';

type Status = 'active' | 'inactive';

type InventorySkuRow = {
	product_id: string;
	product_name?: string;
	sku_code?: string;
	barcode?: string;
	hsn_code?: string;
	gtin?: string;
	internal_reference?: string;
	status?: Status | string;
};

type InventorySkuFormState = {
	sku_code: string;
	barcode: string;
	hsn_code: string;
	gtin: string;
	internal_reference: string;
	status: Status | string;
};

type LoadRowsOverrides = Partial<{
	status: string;
	search: string;
}>;

const DEFAULT_FORM_STATE: InventorySkuFormState = {
	sku_code: '',
	barcode: '',
	hsn_code: '',
	gtin: '',
	internal_reference: '',
	status: 'active'
};

const InventorySkuPageContent = () => {
	const searchParams = useSearchParams();
	const { token } = useAuth();

	const [loading, setLoading] = useState(false);
	const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
	const [rows, setRows] = useState<InventorySkuRow[]>([]);
	const [statusFilter, setStatusFilter] = useState<string>('');
	const [searchText, setSearchText] = useState<string>('');
	const [editingProductId, setEditingProductId] = useState<string>('');
	const [formState, setFormState] = useState<InventorySkuFormState>(DEFAULT_FORM_STATE);
	const [saving, setSaving] = useState(false);
	const [preselectHandled, setPreselectHandled] = useState(false);
	const [navHighlightState, setNavHighlightState] = useState<InventoryHighlightNavigationState | null>(null);
	const [navStateResolved, setNavStateResolved] = useState(false);

	useEffect(() => {
		const stored = getNavigationState<InventoryHighlightNavigationState>(NAV_STATE_KEYS.INVENTORY_HIGHLIGHT);
		if (stored) {
			setNavHighlightState(stored);
			clearNavigationState(NAV_STATE_KEYS.INVENTORY_HIGHLIGHT);
		}
		setNavStateResolved(true);
	}, []);

	const routeProductIds = useMemo(() => {
		return [searchParams.get('product_id'), searchParams.get('alt_product_id')]
			.map((item) => String(item || '').trim())
			.filter(Boolean);
	}, [searchParams]);

	const preselectedProductName = navHighlightState?.highlight_product_name || '';

	const preselectedProductIds = useMemo(() => {
		if (!navHighlightState) {
			return [...new Set(routeProductIds)];
		}

		const stateIds = Array.isArray(navHighlightState.highlight_product_ids)
			? navHighlightState.highlight_product_ids
			: [];

		const mergedIds = [
			...stateIds,
			navHighlightState.highlight_product_id,
			navHighlightState.highlight_product_alt_id,
			...routeProductIds
		]
			.map((item) => String(item || '').trim())
			.filter(Boolean);

		return [...new Set(mergedIds)];
	}, [navHighlightState, routeProductIds]);

	const preselectedProductId = preselectedProductIds[0] || '';

	const activeRow = useMemo(
		() => rows.find((item) => item.product_id === editingProductId) || null,
		[rows, editingProductId]
	);

	const loadRows = async (overrides: LoadRowsOverrides = {}) => {
		if (!token) return;

		setLoading(true);
		try {
			const response = await getSkuRows({
				token,
				searchParams: {
					status: overrides.status ?? statusFilter,
					search: overrides.search ?? searchText
				}
			});

			setRows(Array.isArray((response as any)?.rows) ? (response as any).rows : []);
		} catch (error: any) {
			toast.error(error?.message || 'Failed to load SKU rows');
		} finally {
			setLoading(false);
			setHasLoadedOnce(true);
		}
	};

	useEffect(() => {
		if (!navStateResolved) return;
		const preselectSearch = preselectedProductId || preselectedProductName;
		if (preselectSearch) {
			setSearchText(preselectSearch);
			loadRows({ search: preselectSearch, status: statusFilter });
			return;
		}

		loadRows();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [token, statusFilter, preselectedProductId, preselectedProductName, navStateResolved]);

	const onSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		loadRows();
	};

	const onStartEdit = (row: InventorySkuRow) => {
		setEditingProductId(row.product_id);
		setFormState({
			sku_code: row?.sku_code || `SKU-${row?.product_id || ''}`,
			barcode: row?.barcode || '',
			hsn_code: row?.hsn_code || '',
			gtin: row?.gtin || '',
			internal_reference: row?.internal_reference || '',
			status: row?.status || 'active'
		});
	};

	useEffect(() => {
		setPreselectHandled(false);
	}, [preselectedProductIds.join('|')]);

	useEffect(() => {
		if (!preselectedProductId || preselectHandled || !hasLoadedOnce || loading) return;

		const matchedRow = rows.find((item) => preselectedProductIds.includes(item.product_id));

		if (matchedRow) {
			onStartEdit(matchedRow);
			setPreselectHandled(true);
			return;
		}

		setPreselectHandled(true);
		toast.error('Selected product was not found in SKU list');
	}, [preselectedProductId, preselectedProductIds, preselectHandled, hasLoadedOnce, loading, rows]);

	const onCancelEdit = () => {
		setEditingProductId('');
		setFormState(DEFAULT_FORM_STATE);
	};

	const onFieldChange = <K extends keyof InventorySkuFormState>(key: K, value: InventorySkuFormState[K]) => {
		setFormState((prev) => ({
			...prev,
			[key]: value
		}));
	};

	const onSave = async () => {
		if (!token || !editingProductId) return;

		setSaving(true);
		try {
			await upsertSkuByProductId({
				token,
				product_id: editingProductId,
				payload: {
					sku_code: String(formState.sku_code || '').trim(),
					barcode: String(formState.barcode || '').trim(),
					hsn_code: String(formState.hsn_code || '').trim(),
					gtin: String(formState.gtin || '').trim(),
					internal_reference: String(formState.internal_reference || '').trim(),
					status: formState.status === 'inactive' ? 'inactive' : 'active'
				}
			});

			toast.success('SKU details updated');
			await loadRows();
			onCancelEdit();
		} catch (error: any) {
			toast.error(error?.message || 'Failed to update SKU');
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="space-y-6 p-4 md:p-6">
			<PageHeader
				title="SKU Management"
				subtitle="Manage product SKU and barcode identifiers from one place."
				variant="gradient"
				onRefresh={() => loadRows()}
				isRefreshing={loading}
				actions={
					<Button asChild variant="outline" size="sm" className="rounded-xl">
						<Link href="/seller/inventory">Price &amp; Stock</Link>
					</Button>
				}
			/>

			<Card>
				<CardContent className="p-4 md:p-6">

					<form onSubmit={onSearchSubmit} className="mt-4 grid grid-cols-1 md:grid-cols-[1fr_220px_auto] gap-3">
						<div className="relative">
							<Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
							<input
								type="text"
								aria-label="Search SKU by product, ID, SKU, or barcode"
								value={searchText}
								onChange={(event: React.ChangeEvent<HTMLInputElement>) => setSearchText(event.target.value)}
								placeholder="Search by product, product id, sku, barcode"
								className="w-full rounded-lg border border-gray-300 py-2.5 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
							/>
						</div>
						<select
							aria-label="Filter SKUs by status"
							value={statusFilter}
							onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(event.target.value)}
							className="w-full rounded-lg border border-gray-300 py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
						>
							<option value="">All Status</option>
							<option value="active">Active</option>
							<option value="inactive">Inactive</option>
						</select>
						<Button type="submit">Apply</Button>
					</form>
				</CardContent>
			</Card>

			<Card>
				<CardContent className="p-0">
					{loading ? (
						<div className="py-16 flex items-center justify-center">
							<LoadingSpinner size="lg" />
						</div>
					) : rows.length === 0 ? (
						<div className="py-12 text-center text-sm text-gray-500">No products found for this shop.</div>
					) : (
						<div className="overflow-x-auto">
							<table className="min-w-full text-sm">
								<thead className="bg-gray-50 border-b">
									<tr>
										<th className="text-left p-3 font-semibold text-gray-700">Product</th>
										<th className="text-left p-3 font-semibold text-gray-700">SKU Code</th>
										<th className="text-left p-3 font-semibold text-gray-700">Barcode</th>
										<th className="text-left p-3 font-semibold text-gray-700">HSN</th>
										<th className="text-left p-3 font-semibold text-gray-700">Status</th>
										<th className="text-right p-3 font-semibold text-gray-700">Action</th>
									</tr>
								</thead>
								<tbody>
									{rows.map((row) => (
										<tr key={row.product_id} className="border-b last:border-0">
											<td className="p-3">
												<p className="font-medium text-gray-900">{row.product_name || '-'}</p>
												<p className="text-xs text-gray-500 mt-0.5">{row.product_id}</p>
											</td>
											<td className="p-3 font-medium">{row.sku_code || '-'}</td>
											<td className="p-3">{row.barcode || '-'}</td>
											<td className="p-3">{row.hsn_code || '-'}</td>
											<td className="p-3">
												<span className="inline-flex px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
													{row.status || 'active'}
												</span>
											</td>
											<td className="p-3 text-right">
												<Button type="button" variant="outline" size="sm" onClick={() => onStartEdit(row)}>
													<PencilLine className="w-4 h-4 mr-1" />
													Edit
												</Button>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					)}
				</CardContent>
			</Card>

			{activeRow && (
				<Card>
					<CardContent className="p-4 md:p-6 space-y-4">
						<div className="flex items-start justify-between gap-3">
							<div>
								<h2 className="text-lg font-semibold text-gray-900">Edit SKU: {activeRow.product_name}</h2>
								<p className="text-xs text-gray-500 mt-0.5">{activeRow.product_id}</p>
							</div>
							<Button type="button" variant="outline" onClick={onCancelEdit}>
								Cancel
							</Button>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-3 gap-3">
							<label className="text-sm text-gray-700">
								SKU Code
								<input
									type="text"
									value={formState.sku_code}
									onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
										onFieldChange('sku_code', event.target.value)
									}
									className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
								/>
							</label>
							<label className="text-sm text-gray-700">
								Barcode
								<input
									type="text"
									value={formState.barcode}
									onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
										onFieldChange('barcode', event.target.value)
									}
									className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
								/>
							</label>
							<label className="text-sm text-gray-700">
								HSN Code
								<input
									type="text"
									value={formState.hsn_code}
									onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
										onFieldChange('hsn_code', event.target.value)
									}
									className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
								/>
							</label>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
							<label className="text-sm text-gray-700">
								GTIN
								<input
									type="text"
									value={formState.gtin}
									onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
										onFieldChange('gtin', event.target.value)
									}
									className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
								/>
							</label>
							<label className="text-sm text-gray-700">
								Internal Reference
								<input
									type="text"
									value={formState.internal_reference}
									onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
										onFieldChange('internal_reference', event.target.value)
									}
									className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
								/>
							</label>
						</div>

						<label className="text-sm text-gray-700 block max-w-xs">
							Status
							<select
								value={formState.status}
								onChange={(event: React.ChangeEvent<HTMLSelectElement>) =>
									onFieldChange('status', event.target.value)
								}
								className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2"
							>
								<option value="active">Active</option>
								<option value="inactive">Inactive</option>
							</select>
						</label>

						<div className="flex justify-end">
							<Button type="button" onClick={onSave} disabled={saving}>
								{saving ? <LoadingSpinner size="sm" className="mr-2 text-white" /> : <Save className="w-4 h-4 mr-2" />}
								Save SKU
							</Button>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
};

const InventorySkuPage = () => (
	<Suspense
		fallback={
			<div className="py-16 flex items-center justify-center">
				<LoadingSpinner size="lg" />
			</div>
		}
	>
		<InventorySkuPageContent />
	</Suspense>
);

export default InventorySkuPage;

