// lib/dndc/sweepAxes.ts
// Catalog of sweep-eligible parameters.
//
// An axis is a DIMENSION, not a parameter. Each axis offers a list of values,
// and each value writes one or more config paths at once:
//
//   scalar  axis: one path, user-supplied number list (soil pH, N rate, ...)
//   coupled axis: several paths that must move together, chosen from a fixed
//                  set of named levels (soil texture, ...)
//
// WHY COUPLED AXES EXIST
//   Soil texture controls five hydraulic fields (clay fraction, field capacity,
//   wilting point, porosity, conductivity). Sweeping those as five scalar axes
//   with three values each would give 3^5 = 243 files, of which only 3 are real
//   soils. The other 240 pair sand's clay fraction with clay's field capacity
//   and so on, which cannot physically exist. As ONE coupled axis with three
//   levels it produces exactly 3 files. The Cartesian product still applies
//   BETWEEN axes (texture x N rate = 3 x 3 = 9), which is correct, because
//   texture and fertilizer rate genuinely are independent.
//
// HOW TO ADD A NEW SCALAR AXIS
//   Confirm the field is an independent scalar (changing it must not require
//   recomputing any other field), then add a `kind: "scalar"` entry below with a
//   short filesystem-safe `key`, the config `path`, a `label`, `unit`, and a
//   sensible `defaultValues` list.
//
// HOW TO ADD A NEW COUPLED AXIS
//   Add a `kind: "coupled"` entry whose `levels` each carry a `sets` map of
//   path -> value. Build the levels FROM the existing preset table (as the
//   texture axis does below) rather than retyping the numbers, so the axis and
//   the base-scenario form can never disagree. Do not include a path that a
//   scalar axis already owns; generateSweep() rejects two axes writing the
//   same path.

import type { PathValue } from "./path";
import type { SweepAxis, SweepValue } from "./sweep";
import { SOIL_TEXTURE_PRESETS } from "./soilPresets";

export interface ScalarAxisDef {
  kind: "scalar";
  key: string;
  label: string;
  path: string;
  unit: string;
  help: string;
  defaultValues: PathValue[];
}

// One named setting of a coupled axis, e.g. the "Loam" soil texture.
export interface CoupledLevel {
  // Short, filesystem-safe; used in generated filenames.
  key: string;
  label: string;
  // Config path -> value. Every path is written together, as one unit.
  sets: Record<string, PathValue>;
}

export interface CoupledAxisDef {
  kind: "coupled";
  key: string;
  label: string;
  unit: string;
  help: string;
  levels: CoupledLevel[];
  // Levels selected when the axis is first added.
  defaultLevelKeys: string[];
}

export type SweepAxisDef = ScalarAxisDef | CoupledAxisDef;

// Filesystem-safe level key from a preset name, kept readable in filenames:
// "Loamy sand" -> "LoamySand", "Silty clay loam" -> "SiltyClayLoam".
function levelKey(name: string): string {
  return name
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join("");
}

// Soil texture as a coupled axis, built from the SAME table the base-scenario
// form uses (soilPresets.ts) so the two can never drift apart.
//
// NOTE ON DENSITY: SoilTexturePreset also carries a representative bulk
// density, and applySoilTexture() writes it, but `soil.density` is its own
// scalar axis ("dens") below, and two axes may not write the same path. Density
// is therefore deliberately EXCLUDED from these levels and stays independently
// sweepable, matching the note in soilPresets.ts. Sweeping texture alone leaves
// density at whatever the base scenario has.
const SOIL_TEXTURE_LEVELS: CoupledLevel[] = SOIL_TEXTURE_PRESETS.map((p) => ({
  key: levelKey(p.name),
  label: `${p.code} · ${p.name}`,
  sets: {
    "soil.texture": p.code,
    "soil.clayFraction": p.clayFraction,
    "soil.fieldCapacity": p.fieldCapacity,
    "soil.wiltingPoint": p.wiltingPoint,
    "soil.porosity": p.porosity,
    "soil.hydroConductivity": p.hydroConductivity,
  },
}));

export const SWEEP_AXIS_DEFS: SweepAxisDef[] = [
  {
    kind: "coupled",
    key: "tex",
    label: "Soil texture (coupled)",
    unit: "",
    help: "Writes texture code, clay fraction, field capacity, wilting point, porosity and conductivity together, so every generated soil is physically consistent.",
    levels: SOIL_TEXTURE_LEVELS,
    // Coarse / medium / fine: a 3-point spread across the texture range.
    defaultLevelKeys: ["Sand", "Loam", "Clay"],
  },
  {
    kind: "scalar",
    key: "N",
    label: "Fertilizer N rate (NH4NO3, event 1)",
    path: "rotations[0].years[0].fertilizations[0].nh4no3",
    unit: "kg N/ha",
    help: "Ammonium-nitrate N applied on the first fertilization event.",
    defaultValues: [80, 120, 160],
  },
  {
    kind: "scalar",
    key: "Nurea",
    label: "Fertilizer N rate (Urea, event 1)",
    path: "rotations[0].years[0].fertilizations[0].urea",
    unit: "kg N/ha",
    help: "Urea-N applied on the first fertilization event.",
    defaultValues: [50, 100, 150],
  },
  {
    kind: "scalar",
    key: "dens",
    label: "Soil bulk density",
    path: "soil.density",
    unit: "g/cm3",
    help: "Soil bulk density. Independent of the texture axis, so the two can be swept together.",
    defaultValues: [1.3, 1.4, 1.5],
  },
  {
    kind: "scalar",
    key: "pH",
    label: "Soil pH",
    path: "soil.pH",
    unit: "",
    help: "Soil pH.",
    defaultValues: [5.5, 6.5, 7.5],
  },
  {
    kind: "scalar",
    key: "SOC",
    label: "Surface SOC",
    path: "soil.socAtSurface",
    unit: "kg C/kg",
    help: "Soil organic carbon at the surface (mass fraction).",
    defaultValues: [0.01, 0.015, 0.02],
  },
  {
    kind: "scalar",
    key: "resid",
    label: "Residue left in field",
    path: "rotations[0].years[0].crops[0].groundResidue",
    unit: "fraction 0-1",
    help: "Fraction of crop residue left in the field after harvest.",
    defaultValues: [0.3, 0.6, 0.9],
  },
  {
    kind: "scalar",
    key: "till",
    label: "Tillage method/depth",
    path: "rotations[0].years[0].tillages[0].method",
    unit: "code 1-5",
    help: "DNDC tillage method code (1 = shallow … 5 = deep/plowing).",
    defaultValues: [1, 3, 5],
  },
  {
    kind: "scalar",
    key: "irr",
    label: "Irrigation index",
    path: "rotations[0].years[0].irrigationIndex",
    unit: "fraction 0-1",
    help: "Irrigation index (0 = none … 1 = full water demand met).",
    defaultValues: [0.25, 0.5, 0.75],
  },
];

export function getAxisDef(key: string): SweepAxisDef | undefined {
  return SWEEP_AXIS_DEFS.find((a) => a.key === key);
}

export function getLevel(
  def: CoupledAxisDef,
  levelKey: string,
): CoupledLevel | undefined {
  return def.levels.find((l) => l.key === levelKey);
}

// Every config path an axis can write. Used by the UI to explain a coupled axis
// and by callers that need to reason about overlap.
export function axisPaths(def: SweepAxisDef): string[] {
  if (def.kind === "scalar") return [def.path];
  const seen = new Set<string>();
  for (const level of def.levels)
    for (const path of Object.keys(level.sets)) seen.add(path);
  return [...seen];
}

// Turn a catalog def plus a user selection into an engine-ready axis.
// Returns null when nothing is selected, so the caller can drop the axis.
export function toSweepAxis(
  def: SweepAxisDef,
  selection: { values?: PathValue[]; levelKeys?: string[] },
): SweepAxis | null {
  let values: SweepValue[];

  if (def.kind === "scalar") {
    values = (selection.values ?? []).map((value) => ({
      fragment: String(value),
      sets: [{ path: def.path, value }],
    }));
  } else {
    values = (selection.levelKeys ?? [])
      .map((key) => getLevel(def, key))
      .filter((l): l is CoupledLevel => l !== undefined)
      .map((level) => ({
        fragment: level.key,
        sets: Object.entries(level.sets).map(([path, value]) => ({
          path,
          value,
        })),
      }));
  }

  if (values.length === 0) return null;
  return { key: def.key, values };
}
