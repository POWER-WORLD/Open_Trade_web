import { ShieldCheck } from "lucide-react";
import { APP_NAME } from "@/constants/brand";

export default function AuthFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-slate-200/80 bg-white/60 py-6 text-xs text-slate-500 backdrop-blur-xs">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-center sm:flex-row sm:px-6 sm:text-left lg:px-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span className="font-medium text-slate-600">
            Encrypted Workforce Gateway • Strictly Authorized Personnel
          </span>
        </div>

        <div className="flex items-center gap-6 text-[11px] font-medium text-slate-500">
          <span>&copy; {currentYear} {APP_NAME}. All rights reserved.</span>
          <span className="hidden sm:inline text-slate-300">|</span>
          <span className="hidden sm:inline">Dispatch Operations & Fleet Management</span>
        </div>
      </div>
    </footer>
  );
}
