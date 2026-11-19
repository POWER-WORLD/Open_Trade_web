"use client";

import { memo, useCallback, useMemo, useState } from "react";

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
  onUpdateAddress?: (address_id: string, input: AddressFormInput) => Promise<void>;
  onDeleteAddress?: (address_id: string) => Promise<void>;
  onSetDefaultAddress?: (address_id: string) => Promise<void>;
};

export const EMPTY_ADDRESS_FORM: AddressFormInput = {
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

export function validateAddressFormInput(form: AddressFormInput): {
  isValid: boolean;
  errors: Record<string, string>;
  errorMessage?: string;
} {
  const errors: Record<string, string> = {};

  if (!form.address_recipient_name.trim() || form.address_recipient_name.trim().length < 2) {
    errors.address_recipient_name = "Recipient name must be at least 2 characters.";
  }

  const rawPhone = form.address_phone_number.trim().replace(/[\s\-()]/g, "");
  const formattedPhone = rawPhone.startsWith("+")
    ? rawPhone
    : rawPhone.length === 10
      ? `+91${rawPhone}`
      : `+${rawPhone}`;
  if (!/^\+?[1-9]\d{9,14}$/.test(formattedPhone)) {
    errors.address_phone_number = "Enter a valid international phone (e.g. +919876543210 or 10-digit mobile).";
  }

  if (!form.address_line_1.trim() || form.address_line_1.trim().length < 5) {
    errors.address_line_1 = "Address line 1 must be at least 5 characters.";
  }

  if (!form.address_city.trim() || form.address_city.trim().length < 2) {
    errors.address_city = "City is required.";
  }

  if (!form.address_state.trim() || form.address_state.trim().length < 2) {
    errors.address_state = "State is required.";
  }

  if (!form.address_pin_code.trim() || form.address_pin_code.trim().length < 3) {
    errors.address_pin_code = "PIN / Postal code is required.";
  }

  if (!form.address_country.trim() || form.address_country.trim().length < 2) {
    errors.address_country = "Country is required.";
  }

  const errorKeys = Object.keys(errors);
  return {
    isValid: errorKeys.length === 0,
    errors,
    errorMessage: errorKeys.length > 0 ? errors[errorKeys[0]] : undefined,
  };
}

const EMPTY_FORM = EMPTY_ADDRESS_FORM;

export const AddressManager = memo(function AddressManager({
  addresses,
  isBusy = false,
  isLoading = false,
  onAddAddress,
  onUpdateAddress,
  onDeleteAddress,
  onSetDefaultAddress,
}: AddressManagerProps) {
  const [form, setForm] = useState<AddressFormInput>(EMPTY_FORM);
  const [editing_address_id, set_editing_address_id] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const sortedAddresses = useMemo(
    () => [...addresses].sort((a, b) => Number(b.address_is_default) - Number(a.address_is_default)),
    [addresses],
  );

  const handleChange = useCallback((field: keyof AddressFormInput, value: string | boolean) => {
    setForm((prev) => ({
      ...prev,
      [field]: value,
    }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const validateForm = useCallback((): boolean => {
    const { isValid, errors } = validateAddressFormInput(form);
    setFieldErrors(errors);
    return isValid;
  }, [form]);

  const handleSubmit = useCallback(async () => {
    if (!validateForm()) {
      return;
    }

    const rawPhone = form.address_phone_number.trim().replace(/[\s\-()]/g, "");
    const cleanedPhone = rawPhone.startsWith("+") ? rawPhone : (rawPhone.length === 10 ? `+91${rawPhone}` : `+${rawPhone}`);

    const cleanedPayload: AddressFormInput = {
      ...form,
      address_recipient_name: form.address_recipient_name.trim(),
      address_phone_number: cleanedPhone,
      address_line_1: form.address_line_1.trim(),
      address_line_2: form.address_line_2?.trim() || undefined,
      address_city: form.address_city.trim(),
      address_state: form.address_state.trim(),
      address_pin_code: form.address_pin_code.trim(),
      address_country: form.address_country.trim(),
    };

    try {
      if (editing_address_id) {
        if (onUpdateAddress) {
          await onUpdateAddress(editing_address_id, cleanedPayload);
        }
      } else {
        if (onAddAddress) {
          await onAddAddress(cleanedPayload);
        }
      }

      setForm(EMPTY_FORM);
      set_editing_address_id(null);
      setFieldErrors({});
    } catch {
      // Keep form inputs intact on failure so user does not lose progress
    }
  }, [editing_address_id, form, onAddAddress, onUpdateAddress, validateForm]);

  const startEdit = useCallback((address: BuyerAddress) => {
    set_editing_address_id(address.address_id);
    setFieldErrors({});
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
  }, []);

  const cancelEdit = useCallback(() => {
    set_editing_address_id(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }, []);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-4 border-b border-slate-200 pb-3">
          <h2 className="text-lg font-bold text-slate-900">Saved Addresses</h2>
          <p className="text-sm text-slate-600">Select a default address for faster checkout.</p>
        </div>

        {isLoading ? (
          <div className="h-44 sm:h-52 w-full rounded-xl border border-slate-200/60 bg-slate-100/80 animate-pulse" />
        ) : sortedAddresses.length === 0 ? (
          <p className="text-sm text-slate-600">No addresses yet. Add your first address using the form.</p>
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
          {editing_address_id ? "Edit Address" : "Add Address"}
        </h3>

        <div className="mt-4 space-y-3">
          <InputField
            label="Recipient Name"
            placeholder="Full Name"
            value={form.address_recipient_name}
            onChange={(value) => handleChange("address_recipient_name", value)}
            error={fieldErrors.address_recipient_name}
            disabled={isLoading || isBusy}
          />
          <InputField
            label="Phone Number"
            placeholder="+919876543210"
            value={form.address_phone_number}
            onChange={(value) => handleChange("address_phone_number", value)}
            error={fieldErrors.address_phone_number}
            disabled={isLoading || isBusy}
          />
          <InputField
            label="Address Line 1"
            placeholder="House / Street / Area"
            value={form.address_line_1}
            onChange={(value) => handleChange("address_line_1", value)}
            error={fieldErrors.address_line_1}
            disabled={isLoading || isBusy}
          />
          <InputField
            label="Address Line 2 (Optional)"
            placeholder="Apartment, suite, unit, etc."
            value={form.address_line_2 || ""}
            onChange={(value) => handleChange("address_line_2", value)}
            disabled={isLoading || isBusy}
          />

          <div className="grid grid-cols-2 gap-2">
            <InputField
              label="City"
              placeholder="City"
              value={form.address_city}
              onChange={(value) => handleChange("address_city", value)}
              error={fieldErrors.address_city}
              disabled={isLoading || isBusy}
            />
            <InputField
              label="State"
              placeholder="State"
              value={form.address_state}
              onChange={(value) => handleChange("address_state", value)}
              error={fieldErrors.address_state}
              disabled={isLoading || isBusy}
            />
            <InputField
              label="Pin Code"
              placeholder="PIN Code"
              value={form.address_pin_code}
              onChange={(value) => handleChange("address_pin_code", value)}
              error={fieldErrors.address_pin_code}
              disabled={isLoading || isBusy}
            />
            <InputField
              label="Country"
              placeholder="Country"
              value={form.address_country}
              onChange={(value) => handleChange("address_country", value)}
              error={fieldErrors.address_country}
              disabled={isLoading || isBusy}
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.address_is_default)}
              onChange={(event) => handleChange("address_is_default", event.target.checked)}
              disabled={isLoading || isBusy}
              className="rounded text-primary focus:ring-primary"
            />
            Set as default address
          </label>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              disabled={isLoading || isBusy}
              onClick={() => void handleSubmit()}
              className="flex-1 rounded-lg bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-105 active:scale-98 disabled:cursor-not-allowed disabled:opacity-60 shadow-xs"
            >
              {isBusy ? "Saving..." : editing_address_id ? "Update Address" : "Add Address"}
            </button>
            {editing_address_id ? (
              <button
                type="button"
                disabled={isLoading || isBusy}
                onClick={cancelEdit}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>
      </article>
    </div>
  );
});

AddressManager.displayName = "AddressManager";

type AddressInputFieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
};

const InputField = memo(function InputField({ label, value, placeholder, onChange, error, disabled = false }: AddressInputFieldProps) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-700">{label}</span>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 outline-none transition disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed ${
          error
            ? "border-rose-400 bg-rose-50/20 focus:border-rose-500 focus:ring-2 focus:ring-rose-200"
            : "border-slate-300 bg-white focus:border-primary focus:ring-2 focus:ring-primary/25"
        }`}
      />
      {error && <span className="mt-1 block text-xs text-rose-600 font-medium">{error}</span>}
    </label>
  );
});

InputField.displayName = "InputField";
