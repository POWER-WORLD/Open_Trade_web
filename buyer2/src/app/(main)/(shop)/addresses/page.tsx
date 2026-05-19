"use client";

import { useCallback, useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { AddressManager } from "@/components/account/AddressManager";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import type { BuyerAddress } from "@/types/account";

type AddressPayload = {
  items: BuyerAddress[];
  total_items: number;
};

type AddressFormInput = {
  full_name: string;
  address_line: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  is_default?: boolean;
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<AddressPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAddresses = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const response = await buyerApi.getAddresses();
      setAddresses(response?.data ?? null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to load addresses.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const addAddress = async (input: AddressFormInput) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.addAddress(input);
      setSuccess("Address added successfully.");
      await loadAddresses();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add address.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const updateAddress = async (addressId: string, input: AddressFormInput) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.updateAddress(addressId, input);
      setSuccess("Address updated successfully.");
      await loadAddresses();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to update address.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAddress = async (addressId: string) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.deleteAddress(addressId);
      setSuccess("Address deleted successfully.");
      await loadAddresses();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to delete address.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  const setDefaultAddress = async (addressId: string) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.setDefaultAddress(addressId);
      setSuccess("Default address updated.");
      await loadAddresses();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to set default address.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="Address Management"
        subtitle="Manage delivery locations with default address selection and realtime sync."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />
        <ResponseAlert message={success} variant="success" className="mb-4" />

        {isLoading ? (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm sm:p-6">
            Loading addresses...
          </article>
        ) : (
          <AddressManager
            addresses={addresses?.items ?? []}
            isBusy={isSaving}
            onAddAddress={addAddress}
            onUpdateAddress={updateAddress}
            onDeleteAddress={deleteAddress}
            onSetDefaultAddress={setDefaultAddress}
          />
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}
