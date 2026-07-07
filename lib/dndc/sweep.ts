// lib/dndc/sweep.ts
// Parameter-sweep engine. Given a base ScenarioConfig and a set of axes, it
// produces the Cartesian product of all axis values, and for each combination
// clones the base, applies every override by path, and serializes.
//
// The base config is NEVER mutated: every combination starts from a fresh
// structuredClone. Because serialize() derives all count blocks from array
// lengths, the generated files stay internally consistent regardless of how the
// axes reach into nested arrays.

import { serialize } from "./serialize";
import { getPath, setPath, type PathValue } from "./path";
import type { ScenarioConfig } from "./types";

export interface SweepAxis {
  // Human label for file naming and UI, e.g. "N", "dens".
  key: string;
  // Config path this axis writes to, e.g. "soil.density".
  path: string;
  // Values to sweep across.
  values: PathValue[];
}

export interface GeneratedFile {
  filename: string;
  content: string;
  // The concrete { path: value } overrides that produced this file.
  overrides: { key: string; path: string; value: PathValue }[];
}

export interface SweepResult {
  files: GeneratedFile[];
  batchList: string;
}

// Cartesian product of each axis's values, yielding one override-set per combo.
function cartesian(
  axes: SweepAxis[],
): { key: string; path: string; value: PathValue }[][] {
  let combos: { key: string; path: string; value: PathValue }[][] = [[]];
  for (const axis of axes) {
    const next: { key: string; path: string; value: PathValue }[][] = [];
    for (const combo of combos) {
      for (const value of axis.values) {
        next.push([...combo, { key: axis.key, path: axis.path, value }]);
      }
    }
    combos = next;
  }
  return combos;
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

// Build a filename like "strawberry_dens1.30_N120.dnd" from the base name and
// each axis's key + value. With no axes it is just "<base>.dnd".
export function buildFilename(
  baseName: string,
  overrides: { key: string; value: PathValue }[],
): string {
  const base = sanitizeBaseName(baseName);
  const parts = overrides.map(
    (o) => `${sanitizeFragment(o.key)}${sanitizeFragment(o.value)}`,
  );
  return [base, ...parts].join("_") + ".dnd";
}

export interface SweepOptions {
  baseName: string;
  // Windows path prefix written into the batch-list file. Must match where the
  // user unzips the files on their DNDC machine.
  batchBasePath?: string;
}

const DEFAULT_BATCH_BASE = "C:\\Database\\";

// Ensure the base path ends with a single trailing backslash.
function normalizeBatchBase(base: string): string {
  const trimmed = base.trim();
  if (trimmed === "") return DEFAULT_BATCH_BASE;
  return trimmed.endsWith("\\") ? trimmed : trimmed + "\\";
}

export function generateSweep(
  base: ScenarioConfig,
  axes: SweepAxis[],
  options: SweepOptions,
): SweepResult {
  // Validate every axis path against the base up front so a typo fails loudly
  // rather than producing silently-wrong files.
  for (const axis of axes) {
    if (getPath(base, axis.path) === undefined) {
      throw new Error(
        `Sweep axis "${axis.key}" targets path "${axis.path}", which does not exist in the base scenario.`,
      );
    }
    if (axis.values.length === 0) {
      throw new Error(`Sweep axis "${axis.key}" has no values.`);
    }
  }

  const combos = cartesian(axes);
  const files: GeneratedFile[] = [];
  const usedNames = new Set<string>();

  for (const overrides of combos) {
    const clone: ScenarioConfig = structuredClone(base);
    for (const o of overrides) setPath(clone, o.path, o.value);

    let filename = buildFilename(options.baseName, overrides);
    // Guard against collisions (e.g. two axes writing the same key/value shape).
    if (usedNames.has(filename)) {
      let n = 2;
      const stem = filename.replace(/\.dnd$/, "");
      while (usedNames.has(`${stem}_${n}.dnd`)) n++;
      filename = `${stem}_${n}.dnd`;
    }
    usedNames.add(filename);

    files.push({ filename, content: serialize(clone), overrides });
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

// Total number of files a set of axes will produce (product of value counts).
// With no axes the result is 1 (the base scenario alone). An axis with zero
// values collapses the product to 0.
export function countCombinations(axes: SweepAxis[]): number {
  return axes.reduce((acc, axis) => acc * axis.values.length, 1);
}
