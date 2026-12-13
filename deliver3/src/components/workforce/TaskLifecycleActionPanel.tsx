"use client";

import { useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { WorkforceStatusAction } from "@/types/workforce";

interface TaskLifecycleActionPanelProps<TStatus extends string> {
  title: string;
  actions: Array<WorkforceStatusAction<TStatus>>;
  notesLabel?: string;
  notesPlaceholder?: string;
  internalNoteValue?: string;
  showInternalNote?: boolean;
  busy?: boolean;
  onAction: (
    status: TStatus,
    payload: { note?: string; notes?: string; internalNote?: string }
  ) => void;
}

export function TaskLifecycleActionPanel<TStatus extends string>({
  title,
  actions,
  notesLabel = "Operational Notes",
  notesPlaceholder = "Add status update note...",
  internalNoteValue = "",
  showInternalNote = false,
  busy = false,
  onAction,
}: TaskLifecycleActionPanelProps<TStatus>) {
  const [note, setNote] = useState("");
  const [internalNote, setInternalNote] = useState(internalNoteValue);

  return (
    <Card className="space-y-4 border border-slate-200 bg-white p-6 rounded-3xl shadow-sm">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        <span>{title}</span>
      </div>

      <div>
        <label className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
          {notesLabel}
        </label>
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="mt-1.5"
          placeholder={notesPlaceholder}
        />
      </div>

      {showInternalNote ? (
        <div>
          <label className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-600">
            Internal Executor Notes
          </label>
          <Input
            value={internalNote}
            onChange={(event) => setInternalNote(event.target.value)}
            className="mt-1.5"
            placeholder="Internal work note"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 pt-1">
        {actions.length === 0 ? (
          <p className="text-xs font-medium text-slate-500">
            No stage transitions available for this status.
          </p>
        ) : (
          actions.map((action) => (
            <Button
              key={action.status}
              size="sm"
              variant={
                action.tone === "outline" || action.tone === "danger"
                  ? "outline"
                  : action.tone === "secondary"
                    ? "secondary"
                    : "primary"
              }
              onClick={() =>
                onAction(action.status, {
                  note: note.trim() || undefined,
                  notes: note.trim() || undefined,
                  internalNote: showInternalNote ? internalNote.trim() || undefined : undefined,
                })
              }
              disabled={busy}
              className="rounded-xl px-4 py-2 text-xs font-bold"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              <span>{action.label}</span>
            </Button>
          ))
        )}
      </div>
    </Card>
  );
}
