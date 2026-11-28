import type { ReactNode } from "react";

import DeliveryShell from "@/components/layout/DeliveryShell";

export default function DeliveryLayout({ children }: { children: ReactNode }) {
  return <DeliveryShell>{children}</DeliveryShell>;
}
