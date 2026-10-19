"use client";

import { useCallback, useEffect, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { AddressManager, type AddressFormInput } from "@/components/account/AddressManager";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import type { BuyerAddress } from "@/types/account";

type AddressPayload = {
  items: BuyerAddress[];
  total_items: number;
};

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<AddressPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAddresses = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError("");

    try {
      const response = await buyerApi.getAddresses();
      setAddresses(response?.data ?? null);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to load addresses.";
      setError(message);
    } finally {
      if (showLoading) setIsLoading(false);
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
      await loadAddresses(false);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to add address.";
      setError(message);
      throw requestError;
    } finally {
      setIsSaving(false);
    }
  };

  const updateAddress = async (address_id: string, input: AddressFormInput) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.updateAddress(address_id, input);
      setSuccess("Address updated successfully.");
      await loadAddresses(false);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to update address.";
      setError(message);
      throw requestError;
    } finally {
      setIsSaving(false);
    }
  };

  const deleteAddress = async (address_id: string) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.deleteAddress(address_id);
      setSuccess("Address deleted successfully.");
      await loadAddresses(false);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to delete address.";
      setError(message);
      throw requestError;
    } finally {
      setIsSaving(false);
    }
  };

  const setDefaultAddress = async (address_id: string) => {
    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      await buyerApi.setDefaultAddress(address_id);
      setSuccess("Default address updated.");
      await loadAddresses(false);
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to set default address.";
      setError(message);
      throw requestError;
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

        <AddressManager
          addresses={addresses?.items ?? []}
          isBusy={isSaving}
          isLoading={isLoading}
          onAddAddress={addAddress}
          onUpdateAddress={updateAddress}
          onDeleteAddress={deleteAddress}
          onSetDefaultAddress={setDefaultAddress}
        />
      </AccountPageShell>
    </RequireAuth>
  );
}
