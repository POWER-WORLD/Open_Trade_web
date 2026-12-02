"use client";

import { useMemo } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import type { UserRecord } from './types';

export interface UserRawJsonTabProps {
  userData: UserRecord | null;
  copiedField: string | null;
  onCopy: (text: string, fieldName: string) => void;
}

/**
 * Lazy-rendered raw JSON metadata inspector. Only formats JSON when mounted.
 */
export function UserRawJsonTab({ userData, copiedField, onCopy }: UserRawJsonTabProps) {
  const formattedJson = useMemo(() => JSON.stringify(userData, null, 2), [userData]);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-xs space-y-3">
      <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-zinc-900 flex items-center gap-2">
            <FileText className="h-4 w-4 text-zinc-600" />
            Raw Document Inspector
          </h3>
          <p className="text-xs text-zinc-400">Complete synchronized record from PostgreSQL and MongoDB clusters.</p>
        </div>
        <button
          type="button"
          onClick={() => onCopy(formattedJson, 'raw_json')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer"
        >
          {copiedField === 'raw_json' ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy JSON
            </>
          )}
        </button>
      </div>

      <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-4 font-mono text-xs text-zinc-200 max-h-[500px]">
        {formattedJson}
      </pre>
    </div>
  );
}

