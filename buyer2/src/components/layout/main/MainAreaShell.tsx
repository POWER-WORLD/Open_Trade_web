import { memo, type ReactNode } from "react";

export interface MainAreaShellProps {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}

export const MainAreaShell = memo(function MainAreaShell({
  children,
  className = "",
  ariaLabel = "Marketplace Main Content",
}: MainAreaShellProps) {
  return (
    <section aria-label={ariaLabel} className={`w-full ${className}`.trim()}>
      <div className="mx-auto grid w-full max-w-[1920px] grid-cols-1 gap-4 px-3 py-3 sm:px-4 sm:py-4 lg:grid-cols-12 lg:gap-5 lg:px-5 lg:py-5 xl:px-6 [&>*]:min-w-0">
        {children}
      </div>
    </section>
  );
});

MainAreaShell.displayName = "MainAreaShell";

export default MainAreaShell;
