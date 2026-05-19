import type { ReactNode } from "react";

type CardWrapperProps = {
  children: ReactNode;
  className?: string;
};

export function CardWrapper({ children, className = "" }: CardWrapperProps) {
  return <div className={className}>{children}</div>;
}
