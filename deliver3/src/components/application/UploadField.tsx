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
    <Card className="space-y-4 border border-slate-200 bg-white p-5 rounded-3xl shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-slate-900">{label}</p>
          <p className="mt-1 text-xs leading-5 font-medium text-slate-600">{description}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-2 text-slate-900">
          <Paperclip className="h-4 w-4" />
        </div>
      </div>

      <label className="group flex cursor-pointer flex-col gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-900 transition hover:border-slate-900 hover:bg-slate-100">
        <span className="font-bold text-slate-900">Choose file{multiple ? "s" : ""}</span>
        <span className="text-xs font-medium text-slate-500">Secure document upload</span>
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
            <span key={`${file.name}-${file.size}`} className="rounded-full border border-slate-900 bg-slate-900 px-3 py-1 text-xs font-bold text-white">
              {file.name}
            </span>
          ))}
        </div>
      ) : null}
    </Card>
  );
}