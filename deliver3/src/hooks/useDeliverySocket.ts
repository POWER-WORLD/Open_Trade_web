import { useEffect } from "react";

export function useDeliverySocket(enabled: boolean) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Socket.io client wiring will be added here once the gateway is ready.
    // This placeholder keeps the ops platform ready for realtime updates.
  }, [enabled]);
}
