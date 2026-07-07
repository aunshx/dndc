"use client";

import { SWEEP_AXIS_DEFS, getAxisDef } from "@/lib/dndc/sweepAxes";

// One row in the sweep editor: which axis, and the raw comma/space-separated
// value list the user typed.
export interface EditableAxis {
  id: number;
  axisKey: string;
  valuesText: string;
}

// Parse a value list like "80, 120, 160" or "1.3 1.4 1.5" into numbers/strings.
// Tillage codes stay numeric; everything here is numeric in practice.
export function parseValues(text: string): (number | string)[] {
  return text
    .split(/[,\s]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .map((t) => {
      const n = Number(t);
      return Number.isNaN(n) ? t : n;
    });
}

export function SweepPanel({
  axes,
  onChange,
  batchBasePath,
  onBatchBasePathChange,
  fileCount,
}: {
  axes: EditableAxis[];
  onChange: (axes: EditableAxis[]) => void;
  batchBasePath: string;
  onBatchBasePathChange: (v: string) => void;
  fileCount: number;
}) {
  // Axis keys already in use, so each can only be added once.
  const usedKeys = new Set(axes.map((a) => a.axisKey));
  const available = SWEEP_AXIS_DEFS.filter((d) => !usedKeys.has(d.key));

  const addAxis = () => {
    if (available.length === 0) return;
    const def = available[0];
    const nextId = axes.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    onChange([
      ...axes,
      { id: nextId, axisKey: def.key, valuesText: def.defaultValues.join(", ") },
    ]);
  };

  const removeAxis = (id: number) =>
    onChange(axes.filter((a) => a.id !== id));

  const updateAxis = (id: number, patch: Partial<EditableAxis>) =>
    onChange(axes.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const overLimit = fileCount > 50;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Sweep axes</h3>
          <button
            type="button"
            className="btn-ghost"
            onClick={addAxis}
            disabled={available.length === 0}
          >
            + Add axis
          </button>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Each axis varies one independent parameter. Multiple axes generate the
          Cartesian product of their values.
        </p>
      </div>

      {axes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">
          No axes yet. The zip will contain a single base <code>.dnd</code>{" "}
          file. Add an axis to sweep.
        </div>
      ) : (
        <div className="space-y-3">
          {axes.map((axis) => {
            const def = getAxisDef(axis.axisKey);
            const count = parseValues(axis.valuesText).length;
            // Options: this axis's current key plus any not-yet-used keys.
            const options = SWEEP_AXIS_DEFS.filter(
              (d) => d.key === axis.axisKey || !usedKeys.has(d.key),
            );
            return (
              <div
                key={axis.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-3"
              >
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <label className="field-label">Parameter</label>
                    <select
                      className="field-input"
                      value={axis.axisKey}
                      onChange={(e) => {
                        const nd = getAxisDef(e.target.value);
                        updateAxis(axis.id, {
                          axisKey: e.target.value,
                          valuesText: nd
                            ? nd.defaultValues.join(", ")
                            : axis.valuesText,
                        });
                      }}
                    >
                      {options.map((d) => (
                        <option key={d.key} value={d.key}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="mt-6 rounded-md p-2 text-slate-400 hover:bg-slate-200 hover:text-red-600"
                    onClick={() => removeAxis(axis.id)}
                    aria-label="Remove axis"
                    title="Remove axis"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      aria-hidden
                    >
                      <path
                        fillRule="evenodd"
                        d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>

                <div className="mt-2">
                  <label className="field-label">
                    Values{def?.unit ? ` (${def.unit})` : ""}, comma or space
                    separated
                  </label>
                  <input
                    type="text"
                    className="field-input font-mono"
                    value={axis.valuesText}
                    onChange={(e) =>
                      updateAxis(axis.id, { valuesText: e.target.value })
                    }
                  />
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{def?.help}</span>
                    <span
                      className={
                        count === 0 ? "text-red-600" : "text-slate-500"
                      }
                    >
                      {count} value{count === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* File count + warning */}
      <div
        className={`rounded-xl border p-3.5 ${
          overLimit
            ? "border-amber-300 bg-amber-50"
            : "border-emerald-200 bg-emerald-50/60"
        }`}
      >
        <div className="flex items-center justify-between">
          <div>
            <div
              className={`text-xs font-medium ${
                overLimit ? "text-amber-700" : "text-emerald-700"
              }`}
            >
              Files to generate
            </div>
            <div className="text-[11px] text-slate-500">
              {axes.length === 0
                ? "Base scenario only"
                : `${axes.length} axis${axes.length === 1 ? "" : "es"}, Cartesian product`}
            </div>
          </div>
          <span
            className={`font-mono text-2xl font-bold tabular-nums ${
              overLimit ? "text-amber-700" : "text-emerald-700"
            }`}
          >
            {fileCount}
          </span>
        </div>
        {overLimit ? (
          <p className="mt-2 text-xs text-amber-800">
            ⚠ That&apos;s more than 50 files. DNDC batch runs can be slow and
            the zip large. Consider trimming a value list.
          </p>
        ) : null}
      </div>

      {/* Batch base path */}
      <div>
        <label className="field-label">
          Batch-list base path (Windows, where you will unzip)
        </label>
        <input
          type="text"
          className="field-input font-mono"
          value={batchBasePath}
          onChange={(e) => onBatchBasePathChange(e.target.value)}
        />
        <p className="mt-1 text-xs text-slate-500">
          Written as the prefix before each filename in the batch-list file.
          This <strong>must</strong> match the folder where you unzip the files
          on your DNDC machine, or DNDC will not find them.
        </p>
      </div>
    </div>
  );
}
