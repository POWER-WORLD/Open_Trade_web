"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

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
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Network Request Cancellation & Clean Unmount Abort
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let isMounted = true;
    setIsLoading(true);
    setError("");

    async function fetchAddresses() {
      try {
        const response = await buyerApi.getAddresses();
        if (!controller.signal.aborted && isMounted) {
          setAddresses(response?.data ?? null);
        }
      } catch (requestError: unknown) {
        if (!controller.signal.aborted && isMounted) {
          const message =
            requestError instanceof Error ? requestError.message : "Unable to load addresses.";
          setError(message);
        }
      } finally {
        if (!controller.signal.aborted && isMounted) {
          setIsLoading(false);
        }
      }
    }

    void fetchAddresses();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [refreshTrigger]);

  const addAddress = useCallback(
    async (input: AddressFormInput) => {
      setError("");
      setSuccess("");
      setIsSaving(true);

      try {
        await buyerApi.addAddress(input);
        setSuccess("Address added successfully.");
        setRefreshTrigger((prev) => prev + 1);
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Unable to add address.";
        setError(message);
        throw requestError;
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const updateAddress = useCallback(
    async (address_id: string, input: AddressFormInput) => {
      setError("");
      setSuccess("");
      setIsSaving(true);

      try {
        await buyerApi.updateAddress(address_id, input);
        setSuccess("Address updated successfully.");
        setRefreshTrigger((prev) => prev + 1);
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Unable to update address.";
        setError(message);
        throw requestError;
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const deleteAddress = useCallback(
    async (address_id: string) => {
      setError("");
      setSuccess("");
      setIsSaving(true);

      try {
        await buyerApi.deleteAddress(address_id);
        setSuccess("Address deleted successfully.");
        setRefreshTrigger((prev) => prev + 1);
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Unable to delete address.";
        setError(message);
        throw requestError;
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const setDefaultAddress = useCallback(
    async (address_id: string) => {
      setError("");
      setSuccess("");
      setIsSaving(true);

      try {
        await buyerApi.setDefaultAddress(address_id);
        setSuccess("Default address updated.");
        setRefreshTrigger((prev) => prev + 1);
      } catch (requestError) {
        const message =
          requestError instanceof Error ? requestError.message : "Unable to set default address.";
        setError(message);
        throw requestError;
      } finally {
        setIsSaving(false);
      }
    },
    [],
  );

  const addressItems = useMemo(() => addresses?.items ?? [], [addresses?.items]);

  return (
    <RequireAuth>
      <AccountPageShell
        title="Address Management"
        subtitle="Manage delivery locations with default address selection and realtime sync."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />
        <ResponseAlert message={success} variant="success" className="mb-4" />

        <AddressManager
          addresses={addressItems}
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
