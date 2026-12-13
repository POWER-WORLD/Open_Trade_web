import { useWorkforceSession } from "@/hooks/useWorkforceSession";

export function useDeliverySession() {
  return useWorkforceSession("delivery-agent");
}
