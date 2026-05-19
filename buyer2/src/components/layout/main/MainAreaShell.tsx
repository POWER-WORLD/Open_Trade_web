import type { ReactNode } from "react";

type MainAreaShellProps = {
  children: ReactNode;
};

export function MainAreaShell({ children }: MainAreaShellProps) {
  return (
    <section>
      <div className="mx-auto grid w-full max-w-[1920px] grid-cols-1 gap-3 px-3 py-3 sm:px-4 lg:grid-cols-12 lg:gap-3.5 lg:px-5 lg:py-4 xl:px-6 [&>*]:min-w-0">
        {children}
      </div>
    </section>
  );
}

