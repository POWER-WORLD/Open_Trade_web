import type { ReactNode } from "react";

import { DefaultHeroBanner } from "@/features/home/components/DefaultHeroBanner";

type HeroBannerShellProps = {
  children?: ReactNode;
};

export function HeroBannerShell({ children }: HeroBannerShellProps) {
  if (children) {
    return <section>{children}</section>;
  }

  return <DefaultHeroBanner />;
}