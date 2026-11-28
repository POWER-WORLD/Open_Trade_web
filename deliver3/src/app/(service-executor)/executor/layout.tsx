import type { ReactNode } from "react";

import ExecutorShell from "@/components/layout/ExecutorShell";

export default function ExecutorLayout({ children }: { children: ReactNode }) {
  return <ExecutorShell>{children}</ExecutorShell>;
}
