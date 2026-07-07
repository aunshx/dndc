// lib/dndc/sweepAxes.ts
// Catalog of sweep-ELIGIBLE parameters. Only independent scalars with no
// downstream coupling belong here — texture and crop physiology are couplings
// and are deliberately excluded (see soilPresets.ts / cropPresets.ts).
//
// HOW TO ADD A NEW SWEEP AXIS
//   1. Confirm the field is an independent scalar (changing it does not require
//      recomputing any other field). If it is coupled, add a preset instead.
//   2. Add an entry below with a short `key` (used in filenames, keep it
//      filesystem-safe), the config `path` it writes to, a `label`, `unit`,
//      and a sensible `defaultValues` list.
//   3. That's it — the UI reads this catalog to populate the axis picker, and
//      sweep.ts validates the path against the base config at generation time.

export interface SweepAxisDef {
  key: string;
  label: string;
  path: string;
  unit: string;
  help: string;
  defaultValues: (number | string)[];
}

export const SWEEP_AXIS_DEFS: SweepAxisDef[] = [
  {
    key: "N",
    label: "Fertilizer N rate (NH4NO3, event 1)",
    path: "rotations[0].years[0].fertilizations[0].nh4no3",
    unit: "kg N/ha",
    help: "Ammonium-nitrate N applied on the first fertilization event.",
    defaultValues: [80, 120, 160],
  },
  {
    key: "Nurea",
    label: "Fertilizer N rate (Urea, event 1)",
    path: "rotations[0].years[0].fertilizations[0].urea",
    unit: "kg N/ha",
    help: "Urea-N applied on the first fertilization event.",
    defaultValues: [50, 100, 150],
  },
  {
    key: "dens",
    label: "Soil bulk density",
    path: "soil.density",
    unit: "g/cm3",
    help: "Soil bulk density. Independent of texture presets.",
    defaultValues: [1.3, 1.4, 1.5],
  },
  {
    key: "pH",
    label: "Soil pH",
    path: "soil.pH",
    unit: "",
    help: "Soil pH.",
    defaultValues: [5.5, 6.5, 7.5],
  },
  {
    key: "SOC",
    label: "Surface SOC",
    path: "soil.socAtSurface",
    unit: "kg C/kg",
    help: "Soil organic carbon at the surface (mass fraction).",
    defaultValues: [0.01, 0.015, 0.02],
  },
  {
    key: "resid",
    label: "Residue left in field",
    path: "rotations[0].years[0].crops[0].groundResidue",
    unit: "fraction 0-1",
    help: "Fraction of crop residue left in the field after harvest.",
    defaultValues: [0.3, 0.6, 0.9],
  },
  {
    key: "till",
    label: "Tillage method/depth",
    path: "rotations[0].years[0].tillages[0].method",
    unit: "code 1-5",
    help: "DNDC tillage method code (1 = shallow … 5 = deep/plowing).",
    defaultValues: [1, 3, 5],
  },
  {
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
