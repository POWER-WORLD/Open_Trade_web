"use client";

import { useEffect } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export default function DeliveryError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[DeliveryError]", error);
  }, [error]);

  return (
    <EmptyState
      title="Unable to load delivery view"
      description={error.message || "An unexpected error occurred while loading delivery operations."}
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}

