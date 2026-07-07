"use client";

import { ReactNode } from "react";

interface BaseProps {
  label: string;
  hint?: string;
  disabled?: boolean;
}

export function NumberField({
  label,
  hint,
  value,
  onChange,
  step = "any",
  min,
  max,
  disabled,
}: BaseProps & {
  value: number;
  onChange: (v: number) => void;
  step?: number | "any";
  min?: number;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="field-label">
        {label}
        {hint ? <span className="ml-1 text-slate-400">({hint})</span> : null}
      </span>
      <input
        type="number"
        className="field-input"
        value={Number.isFinite(value) ? value : ""}
        step={step}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(e) => {
          const n = e.target.valueAsNumber;
          onChange(Number.isNaN(n) ? 0 : n);
        }}
      />
    </label>
  );
}

export function TextField({
  label,
  hint,
  value,
  onChange,
  disabled,
  placeholder,
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="field-label">
        {label}
        {hint ? <span className="ml-1 text-slate-400">({hint})</span> : null}
      </span>
      <input
        type="text"
        className="field-input"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function SelectField({
  label,
  hint,
  value,
  onChange,
  options,
  disabled,
}: BaseProps & {
  value: number | string;
  onChange: (v: string) => void;
  options: { value: number | string; label: string }[];
}) {
  return (
    <label className="block">
      <span className="field-label">
        {label}
        {hint ? <span className="ml-1 text-slate-400">({hint})</span> : null}
      </span>
      <select
        className="field-input"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FieldGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>;
}
