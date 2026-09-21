"use client";

import { useMemo, useState } from "react";

import type { BuyerAddress } from "@/types/account";

export type AddressFormInput = {
  address_recipient_name: string;
  address_phone_number: string;
  address_line_1: string;
  address_line_2?: string;
  address_city: string;
  address_state: string;
  address_country: string;
  address_pin_code: string;
  address_is_default?: boolean;
};

type AddressManagerProps = {
  addresses: BuyerAddress[];
  isBusy?: boolean;
  isLoading?: boolean;
  onAddAddress?: (input: AddressFormInput) => Promise<void>;
  onUpdateAddress?: (addressId: string, input: AddressFormInput) => Promise<void>;
  onDeleteAddress?: (addressId: string) => Promise<void>;
  onSetDefaultAddress?: (addressId: string) => Promise<void>;
};

const EMPTY_FORM: AddressFormInput = {
  address_recipient_name: "",
  address_phone_number: "",
  address_line_1: "",
  address_line_2: "",
  address_city: "",
  address_state: "",
  address_country: "India",
  address_pin_code: "",
  address_is_default: false,
};

export function AddressManager({
  addresses,
  isBusy = false,
  isLoading = false,
  onAddAddress,
  onUpdateAddress,
  onDeleteAddress,
  onSetDefaultAddress,
}: AddressManagerProps) {
  const [form, setForm] = useState<AddressFormInput>(EMPTY_FORM);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);

  const sortedAddresses = useMemo(
    () => [...addresses].sort((a, b) => Number(b.address_is_default) - Number(a.address_is_default)),
    [addresses],
  );

  const handleChange = (field: keyof AddressFormInput, value: string | boolean) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async () => {
    if (editingAddressId) {
      if (onUpdateAddress) {
        await onUpdateAddress(editingAddressId, form);
      }
    } else {
      if (onAddAddress) {
        await onAddAddress(form);
      }
    }

    setForm(EMPTY_FORM);
    setEditingAddressId(null);
  };

  const startEdit = (address: BuyerAddress) => {
    setEditingAddressId(address.address_id);
    setForm({
      address_recipient_name: address.address_recipient_name,
      address_phone_number: address.address_phone_number,
      address_line_1: address.address_line_1,
      address_line_2: address.address_line_2 || "",
      address_city: address.address_city,
      address_state: address.address_state,
      address_country: address.address_country || "India",
      address_pin_code: address.address_pin_code,
      address_is_default: address.address_is_default,
    });
  };

  const cancelEdit = () => {
    setEditingAddressId(null);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Saved Addresses</h2>
          <p className="text-sm text-slate-600">Select a default address for faster checkout.</p>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <article key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-2 flex-1 max-w-md">
                    <div className="h-4 w-1/3 rounded bg-slate-200 animate-pulse" />
                    <div className="h-3 w-1/4 rounded bg-slate-200 animate-pulse" />
                    <div className="h-4 w-3/4 rounded bg-slate-200 animate-pulse" />
                  </div>
                  <div className="flex gap-2">
                    <div className="h-8 w-16 rounded bg-slate-200 animate-pulse" />
                    <div className="h-8 w-12 rounded bg-slate-200 animate-pulse" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : sortedAddresses.length === 0 ? (
          <p className="text-sm text-slate-600">No addresses yet. Add your first address.</p>
        ) : (
          <div className="space-y-3">
            {sortedAddresses.map((address) => (
              <article key={address.address_id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {address.address_recipient_name}
                      {address.address_is_default ? (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                          Default
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-slate-600">{address.address_phone_number}</p>
                    <p className="mt-1 text-sm text-slate-700">
                      {address.address_line_1}{address.address_line_2 ? `, ${address.address_line_2}` : ""}, {address.address_city}, {address.address_state} {address.address_pin_code}, {address.address_country}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!address.address_is_default ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onSetDefaultAddress && void onSetDefaultAddress(address.address_id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        Set Default
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEdit(address)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onDeleteAddress && void onDeleteAddress(address.address_id)}
                      className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </article>

      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="text-lg font-bold text-slate-900">
          {editingAddressId ? "Edit Address" : "Add Address"}
        </h3>

        <div className="mt-4 space-y-3">
          <InputField
            label="Recipient Name"
            value={form.address_recipient_name}
            onChange={(value) => handleChange("address_recipient_name", value)}
            disabled={isLoading || isBusy}
          />
          <InputField
            label="Phone Number"
            value={form.address_phone_number}
            onChange={(value) => handleChange("address_phone_number", value)}
            disabled={isLoading || isBusy}
          />
          <InputField
            label="Address Line 1"
            value={form.address_line_1}
            onChange={(value) => handleChange("address_line_1", value)}
            disabled={isLoading || isBusy}
          />
          <InputField
            label="Address Line 2 (Optional)"
            value={form.address_line_2 || ""}
            onChange={(value) => handleChange("address_line_2", value)}
            disabled={isLoading || isBusy}
          />

          <div className="grid grid-cols-2 gap-2">
            <InputField
              label="City"
              value={form.address_city}
              onChange={(value) => handleChange("address_city", value)}
              disabled={isLoading || isBusy}
            />
            <InputField
              label="State"
              value={form.address_state}
              onChange={(value) => handleChange("address_state", value)}
              disabled={isLoading || isBusy}
            />
            <InputField
              label="Pin Code"
              value={form.address_pin_code}
              onChange={(value) => handleChange("address_pin_code", value)}
              disabled={isLoading || isBusy}
            />
            <InputField
              label="Country"
              value={form.address_country}
              onChange={(value) => handleChange("address_country", value)}
              disabled={isLoading || isBusy}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.address_is_default)}
              onChange={(event) => handleChange("address_is_default", event.target.checked)}
              disabled={isLoading || isBusy}
            />
            Set as default address
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={isLoading || isBusy}
              onClick={() => void handleSubmit()}
              className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {editingAddressId ? "Update" : "Add"}
            </button>
            {editingAddressId ? (
              <button
                type="button"
                disabled={isLoading || isBusy}
                onClick={cancelEdit}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>
      </article>
    </div>
  );
}

type InputFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

function InputField({ label, value, onChange, disabled = false }: InputFieldProps) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
      />
    </label>
  );
}
