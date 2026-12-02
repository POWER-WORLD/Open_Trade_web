"use client";

import { Plus, Store, X } from 'lucide-react';
import type { UpdateUserFieldFn, UserFormData } from './types';

export interface UserStorefrontTabProps {
  formData: UserFormData;
  onUpdateField: UpdateUserFieldFn;
  onAddCategory: () => void;
  onRemoveCategory: (cat: string) => void;
  onAddSubcategory: () => void;
  onRemoveSubcategory: (subcat: string) => void;
}

/**
 * Seller storefront configuration and category/subcategory taxonomy editor tab.
 */
export function UserStorefrontTab({
  formData,
  onUpdateField,
  onAddCategory,
  onRemoveCategory,
  onAddSubcategory,
  onRemoveSubcategory,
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
            {formData.seller_space_categories.map((cat) => (
              <span
                key={cat}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 text-white px-2.5 py-1 text-xs font-medium"
              >
                <span>{cat}</span>
                <button
                  type="button"
                  onClick={() => onRemoveCategory(cat)}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}

            {formData.seller_space_categories.length === 0 && (
              <span className="text-xs text-zinc-400 italic">No categories assigned.</span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 max-w-sm">
            <input
              type="text"
              value={formData.newCategoryInput}
              onChange={(e) => onUpdateField('newCategoryInput', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onAddCategory();
                }
              }}
              placeholder="Add category (e.g. electronics)"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={onAddCategory}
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
              Specialized Subcategories
            </label>
            <p className="text-xs text-zinc-400 mb-2">Specializations and product classification tags.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {formData.seller_space_subcategories.map((subcat) => (
              <span
                key={subcat}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-800 px-2.5 py-1 text-xs font-medium"
              >
                <span>{subcat}</span>
                <button
                  type="button"
                  onClick={() => onRemoveSubcategory(subcat)}
                  className="text-zinc-400 hover:text-zinc-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}

            {formData.seller_space_subcategories.length === 0 && (
              <span className="text-xs text-zinc-400 italic">No subcategories assigned.</span>
            )}
          </div>

          <div className="flex items-center gap-2 pt-2 max-w-sm">
            <input
              type="text"
              value={formData.newSubcategoryInput}
              onChange={(e) => onUpdateField('newSubcategoryInput', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onAddSubcategory();
                }
              }}
              placeholder="Add specialty (e.g. handmade)"
              className="flex-1 rounded-xl border border-zinc-200 px-3 py-1.5 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={onAddSubcategory}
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

