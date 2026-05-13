import { Paperclip } from "lucide-react";

import { Card } from "@/components/ui/Card";

interface UploadFieldProps {
  label: string;
  description: string;
  accept: string;
  multiple?: boolean;
  files: File[];
  onChange: (files: File[]) => void;
}

export default function UploadField({ label, description, accept, multiple, files, onChange }: UploadFieldProps) {
  return (
    <Card className="space-y-4 border border-[color:var(--color-border)] bg-[color:var(--color-ops-900)]/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-100">{label}</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">{description}</p>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/70 p-2 text-[color:var(--color-brand)]">
          <Paperclip className="h-4 w-4" />
        </div>
      </div>

      <label className="group flex cursor-pointer flex-col gap-3 rounded-2xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-ops-950)]/40 px-4 py-4 text-sm text-slate-300 transition hover:border-[color:var(--color-brand)]/70 hover:bg-[color:var(--color-ops-950)]/60">
        <span className="font-medium text-slate-200">Choose file{multiple ? "s" : ""}</span>
        <span className="text-xs text-slate-500">Secure upload • max visibility for admins during review</span>
        <input
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(event) => onChange(Array.from(event.target.files ?? []))}
        />
      </label>

      {files.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {files.map((file) => (
            <span key={`${file.name}-${file.size}`} className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-ops-800)] px-3 py-1 text-xs text-slate-300">
              {file.name}
            </span>
          ))}
        </div>
      ) : null}
    </Card>
  );
}