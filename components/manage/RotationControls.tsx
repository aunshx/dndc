"use client";

// Simple-first rotation control. By default it shows one "Simulate N years"
// number and (when N > 1) year tabs — one crop per year, no jargon. The
// DNDC-specific power features (multiple crops in a year, and a repeating
// rotation whose cycle length differs from the run length) live behind an
// "Advanced" toggle.

import { NumberField } from "../Field";

function Tabs({
  items,
  activeIdx,
  onSelect,
  onRemove,
  canRemove,
  addLabel,
  onAdd,
  showAdd,
}: {
  items: string[];
  activeIdx: number;
  onSelect: (i: number) => void;
  onRemove: (i: number) => void;
  canRemove: boolean;
  addLabel: string;
  onAdd: () => void;
  showAdd: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {items.map((label, i) => {
        const active = i === activeIdx;
        return (
          <span
            key={i}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              active
                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            <button type="button" onClick={() => onSelect(i)}>
              {label}
            </button>
            {active && canRemove ? (
              <button
                type="button"
                onClick={() => onRemove(i)}
                className="text-emerald-500 hover:text-red-600"
                aria-label={`Remove ${label}`}
                title={`Remove ${label}`}
              >
                <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
                </svg>
              </button>
            ) : null}
          </span>
        );
      })}
      {showAdd ? (
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-500 hover:border-emerald-300 hover:text-emerald-700"
        >
          <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
            <path d="M10 4a.75.75 0 01.75.75v4.5h4.5a.75.75 0 010 1.5h-4.5v4.5a.75.75 0 01-1.5 0v-4.5h-4.5a.75.75 0 010-1.5h4.5v-4.5A.75.75 0 0110 4z" />
          </svg>
          {addLabel}
        </button>
      ) : null}
    </div>
  );
}

export function RotationControls({
  advanced,
  onToggleAdvanced,
  simulatedYears,
  onSetYearsSimple,
  onSetSimulatedYears,
  yearCount,
  yearIdx,
  onSelectYear,
  onAddYear,
  onRemoveYear,
  cropLabels,
  cropIdx,
  onSelectCrop,
  onAddCrop,
  onRemoveCrop,
}: {
  advanced: boolean;
  onToggleAdvanced: () => void;
  simulatedYears: number;
  onSetYearsSimple: (n: number) => void;
  onSetSimulatedYears: (n: number) => void;
  yearCount: number;
  yearIdx: number;
  onSelectYear: (i: number) => void;
  onAddYear: () => void;
  onRemoveYear: (i: number) => void;
  cropLabels: string[];
  cropIdx: number;
  onSelectCrop: (i: number) => void;
  onAddCrop: () => void;
  onRemoveCrop: (i: number) => void;
}) {
  const repeats = advanced && simulatedYears > yearCount && yearCount > 0;
  return (
    <div className="card space-y-3 p-3.5">
      <div className="text-sm font-semibold text-slate-800">Years &amp; crop</div>

      <div className="max-w-[12rem]">
        {advanced ? (
          <NumberField
            label="Simulate years (run length)"
            value={simulatedYears}
            step={1}
            min={1}
            onChange={onSetSimulatedYears}
          />
        ) : (
          <NumberField
            label="Simulate how many years?"
            value={simulatedYears}
            step={1}
            min={1}
            onChange={onSetYearsSimple}
          />
        )}
      </div>

      {yearCount > 1 || advanced ? (
        <div>
          <div className="field-label">
            {advanced ? "Rotation year to edit" : "Pick a year to set what grows"}
          </div>
          <Tabs
            items={Array.from({ length: yearCount }, (_, i) => `Year ${i + 1}`)}
            activeIdx={yearIdx}
            onSelect={onSelectYear}
            onRemove={onRemoveYear}
            canRemove={advanced && yearCount > 1}
            addLabel="Add year"
            onAdd={onAddYear}
            showAdd={advanced}
          />
        </div>
      ) : null}

      {advanced ? (
        <div>
          <div className="field-label">
            Crops in year {yearIdx + 1}
            {cropLabels.length === 0 ? " (fallow — no crop)" : ""}
          </div>
          <Tabs
            items={cropLabels}
            activeIdx={cropIdx}
            onSelect={onSelectCrop}
            onRemove={onRemoveCrop}
            canRemove={cropLabels.length > 0}
            addLabel="Add crop"
            onAdd={onAddCrop}
            showAdd
          />
          {repeats ? (
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              This {yearCount}-year rotation repeats to fill {simulatedYears}{" "}
              simulated years.
            </p>
          ) : null}
        </div>
      ) : null}

      <button
        type="button"
        onClick={onToggleAdvanced}
        className="text-xs font-medium text-emerald-700 hover:text-emerald-800"
      >
        {advanced
          ? "‹ Hide advanced options"
          : "Advanced: multiple crops per year, repeating rotation ›"}
      </button>
    </div>
  );
}
