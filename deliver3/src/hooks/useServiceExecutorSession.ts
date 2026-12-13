import { useWorkforceSession } from "@/hooks/useWorkforceSession";

export function useServiceExecutorSession() {
  return useWorkforceSession("service-executor");
}
