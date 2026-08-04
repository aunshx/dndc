"use client";

import {
  SWEEP_AXIS_DEFS,
  getAxisDef,
  axisPaths,
  type SweepAxisDef,
} from "@/lib/dndc/sweepAxes";
import type { SweepMode } from "@/lib/dndc/sweep";

export interface EditableAxis {
  id: number;
  axisKey: string;
  // Scalar axes only: the free-text value list. Unused by coupled axes.
  valuesText: string;
  // Coupled axes only: keys of the checked levels. Unused by scalar axes.
  levelKeys: string[];
}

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

// Initial selection when an axis is added or switched.
export function defaultsFor(
  def: SweepAxisDef,
): Pick<EditableAxis, "valuesText" | "levelKeys"> {
  return def.kind === "scalar"
    ? { valuesText: def.defaultValues.join(", "), levelKeys: [] }
    : { valuesText: "", levelKeys: [...def.defaultLevelKeys] };
}

// How many files this axis contributes as a factor.
export function selectionCount(
  axis: EditableAxis,
  def: SweepAxisDef | undefined,
): number {
  if (!def) return 0;
  return def.kind === "scalar"
    ? parseValues(axis.valuesText).length
    : def.levels.filter((l) => axis.levelKeys.includes(l.key)).length;
}

export function SweepPanel({
  axes,
  onChange,
  mode,
  onModeChange,
  batchBasePath,
  onBatchBasePathChange,
  fileCount,
}: {
  axes: EditableAxis[];
  onChange: (axes: EditableAxis[]) => void;
  mode: SweepMode;
  onModeChange: (m: SweepMode) => void;
  batchBasePath: string;
  onBatchBasePathChange: (v: string) => void;
  fileCount: number;
}) {
  const usedKeys = new Set(axes.map((a) => a.axisKey));
  const available = SWEEP_AXIS_DEFS.filter((d) => !usedKeys.has(d.key));

  const addAxis = () => {
    if (available.length === 0) return;
    const def = available[0];
    const nextId = axes.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    onChange([
      ...axes,
      { id: nextId, axisKey: def.key, ...defaultsFor(def) },
    ]);
  };

  const removeAxis = (id: number) => onChange(axes.filter((a) => a.id !== id));

  const updateAxis = (id: number, patch: Partial<EditableAxis>) =>
    onChange(axes.map((a) => (a.id === id ? { ...a, ...patch } : a)));

  const overLimit = fileCount > 50;

  const perAxis = axes.map((a) => {
    const def = getAxisDef(a.axisKey);
    const n = selectionCount(a, def);
    const noun = def?.kind === "coupled" ? "level" : "value";
    return `${n} ${a.axisKey} ${noun}${n === 1 ? "" : "s"}`;
  });
  // Crossed multiplies ("3 tex levels x 3 N values"); paired advances together.
  const breakdown =
    mode === "paired"
      ? perAxis.join(", ") + ", advancing together"
      : perAxis.join(" × ");

  const hasCoupled = axes.some(
    (a) => getAxisDef(a.axisKey)?.kind === "coupled",
  );

  const scalarDefs = SWEEP_AXIS_DEFS.filter((d) => d.kind === "scalar");
  const coupledDefs = SWEEP_AXIS_DEFS.filter((d) => d.kind === "coupled");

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
          Each axis varies one dimension: either a single independent parameter,
          or a coupled bundle of parameters that move together.
        </p>
      </div>

      <div>
        <label className="field-label">How axes combine</label>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {(
            [
              {
                value: "crossed" as const,
                title: "Crossed",
                blurb: "Every combination. K axes with V values give V^K files.",
              },
              {
                value: "paired" as const,
                title: "Paired",
                blurb:
                  "Run i takes the i-th value of every axis. V files, however many axes.",
              },
            ]
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onModeChange(opt.value)}
              aria-pressed={mode === opt.value}
              className={`rounded-lg border p-2.5 text-left transition ${
                mode === opt.value
                  ? "border-emerald-400 bg-emerald-50/70 ring-1 ring-emerald-400"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div
                className={`text-xs font-semibold ${
                  mode === opt.value ? "text-emerald-800" : "text-slate-700"
                }`}
              >
                {opt.title}
              </div>
              <div className="mt-0.5 text-[11px] leading-snug text-slate-500">
                {opt.blurb}
              </div>
            </button>
          ))}
        </div>
        {mode === "paired" ? (
          <p className="mt-1.5 text-[11px] text-slate-500">
            Every axis must offer the same number of values. This is the shape a
            Monte Carlo sample has: each run is one joint draw across all
            parameters, so adding a parameter costs no extra runs.
          </p>
        ) : null}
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
            const count = selectionCount(axis, def);
            const visible = (d: SweepAxisDef) =>
              d.key === axis.axisKey || !usedKeys.has(d.key);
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
                          ...(nd
                            ? defaultsFor(nd)
                            : { valuesText: axis.valuesText }),
                        });
                      }}
                    >
                      <optgroup label="Coupled bundles">
                        {coupledDefs.filter(visible).map((d) => (
                          <option key={d.key} value={d.key}>
                            {d.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Independent parameters">
                        {scalarDefs.filter(visible).map((d) => (
                          <option key={d.key} value={d.key}>
                            {d.label}
                          </option>
                        ))}
                      </optgroup>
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
                  {def?.kind === "coupled" ? (
                    <>
                      <div className="flex items-center justify-between">
                        <label className="field-label">
                          Levels: each writes {axisPaths(def).length}{" "}
                          parameters together
                        </label>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="btn-ghost !px-2 !py-0.5 !text-[11px]"
                            onClick={() =>
                              updateAxis(axis.id, {
                                levelKeys: def.levels.map((l) => l.key),
                              })
                            }
                          >
                            All
                          </button>
                          <button
                            type="button"
                            className="btn-ghost !px-2 !py-0.5 !text-[11px]"
                            onClick={() =>
                              updateAxis(axis.id, { levelKeys: [] })
                            }
                          >
                            None
                          </button>
                        </div>
                      </div>
                      <div className="mt-1 max-h-40 space-y-0.5 overflow-y-auto rounded-md border border-slate-200 bg-white p-2">
                        {def.levels.map((level) => {
                          const checked = axis.levelKeys.includes(level.key);
                          return (
                            <label
                              key={level.key}
                              className="flex cursor-pointer items-center gap-2 rounded px-1 py-0.5 text-xs text-slate-700 hover:bg-slate-50"
                            >
                              <input
                                type="checkbox"
                                className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                checked={checked}
                                onChange={() =>
                                  updateAxis(axis.id, {
                                    levelKeys: checked
                                      ? axis.levelKeys.filter(
                                          (k) => k !== level.key,
                                        )
                                      : [...axis.levelKeys, level.key],
                                  })
                                }
                              />
                              {level.label}
                            </label>
                          );
                        })}
                      </div>
                      {axis.axisKey === "tex" ? (
                        <p className="mt-1.5 rounded-md border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-800">
                          ⚠ Only the Loam row is verified against the DNDC
                          guide. The other 11 textures are <code>TODO(lab)</code>{" "}
                          placeholders. Verify against <code>Lib_soil</code>{" "}
                          before trusting results.
                        </p>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <label className="field-label">
                        Values{def?.unit ? ` (${def.unit})` : ""}, comma or
                        space separated
                      </label>
                      <input
                        type="text"
                        className="field-input font-mono"
                        value={axis.valuesText}
                        onChange={(e) =>
                          updateAxis(axis.id, { valuesText: e.target.value })
                        }
                      />
                    </>
                  )}
                  <div className="mt-1 flex items-start justify-between gap-3 text-xs">
                    <span className="text-slate-500">{def?.help}</span>
                    <span
                      className={`shrink-0 ${count === 0 ? "text-red-600" : "text-slate-500"}`}
                    >
                      {count}{" "}
                      {def?.kind === "coupled" ? "level" : "value"}
                      {count === 1 ? "" : "s"}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
              {axes.length === 0 ? "Base scenario only" : breakdown}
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
        {mode === "paired" ? (
          <p className="mt-2 border-t border-emerald-200/70 pt-2 text-[11px] text-slate-600">
            Axes advance together, so the count is the value count of one axis,
            not the product. 5 parameters with 5 values each give{" "}
            <strong>5</strong> files, not 5<sup>5</sup> = 3,125.
          </p>
        ) : hasCoupled ? (
          <p className="mt-2 border-t border-emerald-200/70 pt-2 text-[11px] text-slate-600">
            A coupled axis counts once per <strong>level</strong>, not once per
            field. 3 soil textures each write 5 linked hydraulic fields and
            still produce 3 files, not 3<sup>5</sup> = 243, because those five
            fields are not free to vary independently.
          </p>
        ) : null}
        {overLimit ? (
          <p className="mt-2 text-xs text-amber-800">
            ⚠ That&apos;s more than 50 files. DNDC batch runs can be slow and
            the zip large. Consider trimming a value list.
          </p>
        ) : null}
      </div>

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
