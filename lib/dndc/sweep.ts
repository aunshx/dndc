// lib/dndc/sweep.ts
// Parameter-sweep engine. Given a base ScenarioConfig and a set of axes, it
// expands them into runs, and for each run clones the base, applies every
// override, and serializes.
//
// TWO SEPARATE MECHANISMS KEEP THE RUN COUNT DOWN, and they compose.
//
//   1. An axis VALUE may write several config paths at once (see sweepAxes.ts).
//      That keeps physically coupled parameters, such as soil texture's five
//      hydraulic fields, from being crossed with each other: they travel as one
//      value on one axis, so three textures give three files, not 3^5 = 243.
//
//   2. SweepMode chooses how axes combine. "crossed" takes the Cartesian
//      product, which is right for a factorial design over independent factors.
//      "paired" zips them, so five axes with five values each give five runs
//      rather than 5^5 = 3125. Paired is the shape a Monte Carlo sample has.
//
// The base config is NEVER mutated: every run starts from a fresh
// structuredClone. Because serialize() derives all count blocks from array
// lengths, the generated files stay internally consistent regardless of how the
// axes reach into nested arrays.

import { serialize } from "./serialize";
import { getPath, setPath, type PathValue } from "./path";
import type { ScenarioConfig } from "./types";

// One setting of an axis: a filename fragment plus every path it writes.
// A scalar axis value writes one path; a coupled level writes several.
export interface SweepValue {
  // Filename fragment for this value, e.g. "1.3" or "Loam".
  fragment: string;
  sets: { path: string; value: PathValue }[];
}

export interface SweepAxis {
  // Human label for file naming and UI, e.g. "N", "tex".
  key: string;
  // Values to sweep across.
  values: SweepValue[];
}

// One axis's contribution to a combination.
export interface AxisSelection {
  key: string;
  fragment: string;
  sets: { path: string; value: PathValue }[];
}

export interface GeneratedFile {
  filename: string;
  // Empty when this file was skipped by SweepOptions.serializeLimit.
  content: string;
  // Which level of each axis produced this file, in axis order. One entry per
  // AXIS: the readable answer to "what varied here".
  selections: { key: string; fragment: string }[];
  // The concrete { path: value } overrides that produced this file, flattened
  // across axes. A coupled axis contributes several entries sharing one key.
  overrides: { key: string; path: string; value: PathValue }[];
}

export interface SweepResult {
  files: GeneratedFile[];
  batchList: string;
}

// How axes combine into runs.
//
//   "crossed": Cartesian product. Every combination of every axis's values.
//              K axes with V values each give V^K runs. Correct for a full
//              factorial design over genuinely independent factors, but the
//              cost is exponential in the number of axes.
//
//   "paired":  Zip. Run i takes the i-th value of EVERY axis, so all axes must
//              offer the same number of values and K axes with V values each
//              give V runs, not V^K. This is the shape a Monte Carlo or
//              Latin-hypercube sample has: each run is one joint draw across
//              all uncertain parameters, so adding a parameter costs no extra
//              runs and correlations between parameters are preserved.
export type SweepMode = "crossed" | "paired";

function select(axis: SweepAxis, value: SweepValue): AxisSelection {
  return { key: axis.key, fragment: value.fragment, sets: value.sets };
}

// Cartesian product of each axis's values, yielding one selection-set per
// combination. Exported so the check scripts can exercise it directly.
export function cartesian(axes: SweepAxis[]): AxisSelection[][] {
  let combos: AxisSelection[][] = [[]];
  for (const axis of axes) {
    const next: AxisSelection[][] = [];
    for (const combo of combos) {
      for (const value of axis.values) next.push([...combo, select(axis, value)]);
    }
    combos = next;
  }
  return combos;
}

// Zip of each axis's values: row i is the i-th value of every axis. Assumes the
// axes are equal length, which validateAxes() enforces for this mode.
export function paired(axes: SweepAxis[]): AxisSelection[][] {
  if (axes.length === 0) return [[]];
  const rows: AxisSelection[][] = [];
  for (let i = 0; i < axes[0].values.length; i++) {
    rows.push(axes.map((axis) => select(axis, axis.values[i])));
  }
  return rows;
}

export function expand(
  axes: SweepAxis[],
  mode: SweepMode = "crossed",
): AxisSelection[][] {
  return mode === "paired" ? paired(axes) : cartesian(axes);
}

// Make a value safe for a filename fragment: "1.30" -> "1.30", "0.5" -> "0.5",
// backslashes/spaces/etc. become underscores.
export function sanitizeFragment(value: PathValue): string {
  return String(value)
    .trim()
    .replace(/[^A-Za-z0-9.+-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

export function sanitizeBaseName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned.length > 0 ? cleaned : "scenario";
}

// Build a filename like "strawberry_texLoam_N120.dnd" from the base name and
// each axis's key + chosen fragment. With no axes it is just "<base>.dnd".
//
// One fragment per AXIS, never one per path. A coupled texture level appears
// as "texLoam", not as five separate value fragments.
export function buildFilename(
  baseName: string,
  selections: { key: string; fragment: string }[],
): string {
  const base = sanitizeBaseName(baseName);
  const parts = selections.map(
    (s) => `${sanitizeFragment(s.key)}${sanitizeFragment(s.fragment)}`,
  );
  return [base, ...parts].join("_") + ".dnd";
}

export interface SweepOptions {
  baseName: string;
  // Windows path prefix written into the batch-list file. Must match where the
  // user unzips the files on their DNDC machine.
  batchBasePath?: string;
  // Serialize only the first N combinations, leaving the rest with an empty
  // `content`. Filenames and the batch list are still complete, so a preview
  // stays accurate and cheap.
  //
  // Only for previews. The download path MUST call generateSweep without this,
  // or the zip would contain empty .dnd files.
  serializeLimit?: number;
  // How axes combine. Defaults to "crossed" (the historical behaviour).
  mode?: SweepMode;
}

const DEFAULT_BATCH_BASE = "C:\\Database\\";

// Ensure the base path ends with a single trailing backslash.
function normalizeBatchBase(base: string): string {
  const trimmed = base.trim();
  if (trimmed === "") return DEFAULT_BATCH_BASE;
  return trimmed.endsWith("\\") ? trimmed : trimmed + "\\";
}

// Validate axes against the base config. Everything here fails loudly rather
// than producing silently-wrong files, and runs before any file is generated.
function validateAxes(
  base: ScenarioConfig,
  axes: SweepAxis[],
  mode: SweepMode,
): void {
  // Paired mode reads the i-th value of every axis, so ragged axes would
  // silently drop the tail of the longer ones.
  if (mode === "paired" && axes.length > 1) {
    const counts = axes.map((a) => a.values.length);
    if (new Set(counts).size > 1) {
      throw new Error(
        `Paired mode needs the same number of values on every axis, ` +
          `but got ${axes.map((a, i) => `"${a.key}" ${counts[i]}`).join(", ")}. ` +
          `Each run takes the i-th value of every axis.`,
      );
    }
  }

  // Which axis owns each path. Two axes writing one path would make the result
  // depend on axis order, so it is rejected outright.
  const owner = new Map<string, string>();

  for (const axis of axes) {
    if (axis.values.length === 0) {
      throw new Error(`Sweep axis "${axis.key}" has no values.`);
    }

    for (const value of axis.values) {
      if (value.sets.length === 0) {
        throw new Error(
          `Sweep axis "${axis.key}" value "${value.fragment}" writes no parameters.`,
        );
      }

      for (const { path } of value.sets) {
        if (getPath(base, path) === undefined) {
          throw new Error(
            `Sweep axis "${axis.key}" targets path "${path}", which does not exist in the base scenario.`,
          );
        }

        const existing = owner.get(path);
        if (existing !== undefined && existing !== axis.key) {
          throw new Error(
            `Sweep axes "${existing}" and "${axis.key}" both write "${path}". Remove one of them.`,
          );
        }
        owner.set(path, axis.key);
      }
    }
  }
}

export function generateSweep(
  base: ScenarioConfig,
  axes: SweepAxis[],
  options: SweepOptions,
): SweepResult {
  const mode = options.mode ?? "crossed";
  validateAxes(base, axes, mode);

  const combos = expand(axes, mode);
  const files: GeneratedFile[] = [];
  const usedNames = new Set<string>();

  const limit = options.serializeLimit ?? Infinity;

  for (const selections of combos) {
    const overrides: { key: string; path: string; value: PathValue }[] = [];
    for (const sel of selections)
      for (const { path, value } of sel.sets)
        overrides.push({ key: sel.key, path, value });

    let filename = buildFilename(options.baseName, selections);
    // Guard against collisions (e.g. two axes writing the same key/value shape).
    if (usedNames.has(filename)) {
      let n = 2;
      const stem = filename.replace(/\.dnd$/, "");
      while (usedNames.has(`${stem}_${n}.dnd`)) n++;
      filename = `${stem}_${n}.dnd`;
    }
    usedNames.add(filename);

    let content = "";
    if (files.length < limit) {
      const clone: ScenarioConfig = structuredClone(base);
      for (const o of overrides) setPath(clone, o.path, o.value);
      content = serialize(clone);
    }

    files.push({
      filename,
      content,
      selections: selections.map((s) => ({ key: s.key, fragment: s.fragment })),
      overrides,
    });
  }

  const batchList = buildBatchList(
    files.map((f) => f.filename),
    normalizeBatchBase(options.batchBasePath ?? DEFAULT_BATCH_BASE),
  );

  return { files, batchList };
}

// DNDC batch-list file: first line is the file count, then one absolute Windows
// path per line.
export function buildBatchList(filenames: string[], basePath: string): string {
  const lines = [String(filenames.length)];
  for (const name of filenames) lines.push(basePath + name);
  return lines.join("\r\n") + "\r\n";
}

// Total number of files a set of axes will produce. With no axes the result is
// 1 (the base scenario alone).
//
// Crossed: the product of the value counts. An axis with zero values collapses
// it to 0. Note this counts VALUES, not paths: a coupled axis with 3 levels
// contributes a factor of 3 no matter how many parameters each level writes.
//
// Paired: the value count of a single axis, because every axis advances
// together. Adding another axis does not change the run count at all.
export function countCombinations(
  axes: SweepAxis[],
  mode: SweepMode = "crossed",
): number {
  if (axes.length === 0) return 1;
  if (mode === "paired") return Math.min(...axes.map((a) => a.values.length));
  return axes.reduce((acc, axis) => acc * axis.values.length, 1);
}

// CSV mapping every generated file back to the parameter values that produced
// it: one row per run, one column per axis and per config path.
//
// Without this a Monte Carlo ensemble is unanalysable. DNDC writes its outputs
// per input file, and you need the inputs alongside them to fit a response
// surface, rank sensitivities, or plot an output distribution against a driver.
export function buildManifest(files: GeneratedFile[]): string {
  const axisKeys: string[] = [];
  const paths: string[] = [];
  for (const f of files) {
    for (const s of f.selections)
      if (!axisKeys.includes(s.key)) axisKeys.push(s.key);
    for (const o of f.overrides)
      if (!paths.includes(o.path)) paths.push(o.path);
  }

  const cell = (v: PathValue) => {
    const s = String(v);
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const rows = [["run", "filename", ...axisKeys, ...paths].map(cell).join(",")];
  files.forEach((f, i) => {
    const byAxis = new Map(f.selections.map((s) => [s.key, s.fragment]));
    const byPath = new Map(f.overrides.map((o) => [o.path, o.value]));
    rows.push(
      [
        String(i + 1),
        f.filename,
        ...axisKeys.map((k) => byAxis.get(k) ?? ""),
        ...paths.map((p) => byPath.get(p) ?? ""),
      ]
        .map(cell)
        .join(","),
    );
  });
  return rows.join("\r\n") + "\r\n";
}
