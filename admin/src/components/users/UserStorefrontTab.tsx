"use client";

import { Plus, Store, X } from 'lucide-react';
import type { UpdateUserFieldFn, UserFormData } from './types';

export interface UserStorefrontTabProps {
  formData: UserFormData;
  onUpdateField: UpdateUserFieldFn;
  onAddCategories: () => void;
  onRemoveCategoriesValue: (value: string) => void;
  onAddSubcategories: () => void;
  onRemoveSubcategoriesValue: (value: string) => void;
}

/**
 * Seller storefront configuration and taxonomy editor tab.
 */
export function UserStorefrontTab({
  formData,
  onUpdateField,
  onAddCategories,
  onRemoveCategoriesValue,
  onAddSubcategories,
  onRemoveSubcategoriesValue,
}: UserStorefrontTabProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-5">
        <h3 className="text-sm sm:text-base font-bold text-zinc-900 border-b border-zinc-100 pb-3 flex items-center gap-2">
          <Store className="h-4 w-4 text-zinc-700" />
          Storefront Profile & Configuration
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Public Store Name
            </label>
            <input
              type="text"
              value={formData.shopName}
              onChange={(e) => onUpdateField('shopName', e.target.value)}
              className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10"
              placeholder="Store / Brand name"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Storefront Model (Shop Type)
            </label>
            <select
              value={formData.shopType}
              onChange={(e) => onUpdateField('shopType', e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
            >
              <option value="goods">Goods Seller (Physical Products)</option>
              <option value="services">Services Seller (Bookings & Consultations)</option>
              <option value="hybrid_seller">Hybrid Seller (Goods & Services)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Store Operating Status
            </label>
            <select
              value={formData.shopStatus}
              onChange={(e) => onUpdateField('shopStatus', e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900/10 cursor-pointer"
            >
              <option value="active">Active (Visible in Marketplace)</option>
              <option value="inactive">Inactive (Hidden)</option>
              <option value="draft">Draft (Onboarding)</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {/* Categories Tag Manager */}
        <div className="border-t border-zinc-100 pt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
              Registered Categories
            </label>
            <p className="text-xs text-zinc-400 mb-2">Categories this seller is approved to list products/services in.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {formData.categories.map((entry) => (
              <span
                key={entry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-2.5 py-1 text-xs font-medium"
              >
                <span>{entry}</span>
                <button
                  type="button"
                  onClick={() => onRemoveCategoriesValue(entry)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}

            {formData.categories.length === 0 && (
              <span className="text-xs text-zinc-400 italic">No categories assigned.</span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 max-w-sm">
            <input
              type="text"
              value={formData.pendingCategoriesInput}
              onChange={(e) => onUpdateField('pendingCategoriesInput', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onAddCategories();
                }
              }}
              placeholder="Add to categories (e.g. electronics)"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={onAddCategories}
              className="rounded-xl bg-zinc-100 border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Subcategories Tag Manager */}
        <div className="border-t border-zinc-100 pt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-600 mb-1">
              Subcategories
            </label>
            <p className="text-xs text-zinc-400 mb-2">Subcategories and product classification tags.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {formData.subcategories.map((entry) => (
              <span
                key={entry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-800 px-2.5 py-1 text-xs font-medium"
              >
                <span>{entry}</span>
                <button
                  type="button"
                  onClick={() => onRemoveSubcategoriesValue(entry)}
                  className="text-zinc-400 hover:text-zinc-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}

            {formData.subcategories.length === 0 && (
              <span className="text-xs text-zinc-400 italic">No subcategories assigned.</span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 max-w-sm">
            <input
              type="text"
              value={formData.pendingSubcategoriesInput}
              onChange={(e) => onUpdateField('pendingSubcategoriesInput', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onAddSubcategories();
                }
              }}
              placeholder="Add to subcategories (e.g. handmade)"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={onAddSubcategories}
              className="rounded-xl bg-zinc-100 border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

