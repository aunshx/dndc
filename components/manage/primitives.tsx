"use client";

import { ReactNode, useState } from "react";

// Re-number a list's id field to 1..N after any add/remove so displayed and
// serialized ids stay contiguous. Counts in the .dnd are derived from array
// length regardless, so this is purely cosmetic — but it keeps ids sane.
export function reindex<T>(list: T[], idKey: keyof T): T[] {
  return list.map((item, i) => ({ ...item, [idKey]: i + 1 } as T));
}

// A container for a repeatable list of event rows: renders the rows, an empty
// state when there are none, and an "Add" button.
export function Repeatable({
  count,
  addLabel,
  onAdd,
  emptyLabel,
  children,
}: {
  count: number;
  addLabel: string;
  onAdd: () => void;
  emptyLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      {count === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-center text-xs text-slate-500">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-2">{children}</div>
      )}
      <button type="button" className="btn-ghost w-full" onClick={onAdd}>
        <PlusIcon />
        {addLabel}
      </button>
    </div>
  );
}

// One event row: a titled card with a remove button.
export function RowShell({
  title,
  onRemove,
  children,
}: {
  title: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-600">{title}</span>
        <button
          type="button"
          className="rounded-md p-1 text-slate-400 transition hover:bg-slate-200 hover:text-red-600"
          onClick={onRemove}
          aria-label={`Remove ${title}`}
          title={`Remove ${title}`}
        >
          <TrashIcon />
        </button>
      </div>
      {children}
    </div>
  );
}

// A lightweight inline disclosure for advanced fields within a row.
export function Disclosure({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-2 border-t border-slate-200 pt-2">
      <button
        type="button"
        className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-700"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <svg
          className={`h-3 w-3 transition-transform ${open ? "rotate-90" : ""}`}
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden
        >
          <path
            fillRule="evenodd"
            d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z"
            clipRule="evenodd"
          />
        </svg>
        {label}
      </button>
      {open ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}

// A boolean checkbox field styled to match the form controls.
export function CheckboxField({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500/30"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

function PlusIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M10 4a.75.75 0 01.75.75v4.5h4.5a.75.75 0 010 1.5h-4.5v4.5a.75.75 0 01-1.5 0v-4.5h-4.5a.75.75 0 010-1.5h4.5v-4.5A.75.75 0 0110 4z" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
        clipRule="evenodd"
      />
    </svg>
  );
}
