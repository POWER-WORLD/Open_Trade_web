"use client";

import { useEffect } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";

export default function ExecutorError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[ExecutorError]", error);
  }, [error]);

  return (
    <EmptyState
      title="Unable to load service view"
      description={error.message || "An unexpected error occurred while loading service execution."}
      action={<Button onClick={reset}>Try again</Button>}
    />
  );
}

